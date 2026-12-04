import os
import uvicorn
from datetime import date, timedelta
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from babel.numbers import get_currency_name
from pydantic import BaseModel
import requests


app = FastAPI()
FRANKFURTER_URL = "https://api.frankfurter.dev/v1"
origins = ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins, 
    allow_credentials=True,
    allow_methods=["*"], 
    allow_headers=["*"],  
)

class ConversionRequest(BaseModel):
    base: str
    target: str
    amount: float

def get_exchange_rate(base_currency: str, target_currency: str):
    url = f"https://api.exchangerate-api.com/v4/latest/{base_currency.upper()}"
    try:
        response = requests.get(url)
        response.raise_for_status()  
        data = response.json()
        if target_currency.upper() in data["rates"]:
            return data["rates"][target_currency.upper()]
        else:
            return None
    except requests.exceptions.RequestException as e:
        print(f"Error fetching exchange rates: {e}")
        return None

def get_currencies():
    url = "https://api.exchangerate-api.com/v4/latest/USD"
    try:
        response = requests.get(url, timeout=10)
        response.raise_for_status()
        data = response.json()
        return sorted(data["rates"].keys())
    except requests.exceptions.RequestException as e:
        print(f"Error fetching currencies: {e}")
        return None

def get_history(base: str, target: str, start: date, end: date):
    # Frankfurter aceita um intervalo inteiro em UM request: /2024-01-01..2024-12-31
    url = f"{FRANKFURTER_URL}/{start.isoformat()}..{end.isoformat()}"
    params = {"base": base, "symbols": target}

    response = requests.get(url, params=params, timeout=10)

    # 404 = moeda não existe na Frankfurter / 422 = par inválido
    if response.status_code in (404, 422):
        return None
    response.raise_for_status()

    data = response.json()
    # Frankfurter: {"rates": {"2024-01-02": {"BRL": 4.88}, ...}}
    # Nosso formato: [{"date": "2024-01-02", "rate": 4.88}, ...]
    return [
        {"date": day, "rate": rates[target]}
        for day, rates in sorted(data["rates"].items())
    ]

@app.get("/")
def root():
    return {"message": "Currency Converter API is running!"}

@app.get("/currencies")
def currencies():
    codes = get_currencies()
    if codes is None:
        raise HTTPException(status_code=502, detail="Could not fetch currencies")

    return {
        "currencies": [
            {"code": code, "name": get_currency_name(code, locale="en")}
            for code in codes
        ]
    }

@app.get("/history")
def history(
    base: str,
    target: str,
    days: int = Query(30, ge=1, le=3650),  # padrão 30; mínimo 1; máximo ~10 anos
):
    base, target = base.upper(), target.upper()

    if base == target:
        raise HTTPException(status_code=400, detail="Base and target currencies must be different")

    end = date.today()
    start = end - timedelta(days=days)

    try:
        points = get_history(base, target, start, end)
    except requests.exceptions.RequestException as e:
        print(f"Error fetching history: {e}")
        raise HTTPException(status_code=502, detail="Could not fetch exchange rate history")

    if points is None:
        raise HTTPException(
            status_code=404,
            detail=f"History not available for {base}/{target}",
        )

    return {"base": base, "target": target, "history": points}

@app.post("/convert")
def convert(req: ConversionRequest):
    rate = get_exchange_rate(req.base, req.target)
    if rate:
        # Arredondar o valor convertido para 2 casas decimais
        converted_amount = round(req.amount * rate, 2)
        return {"converted": converted_amount, "rate": rate}
    else:
        return {"error": "Currency not found or API error"}
