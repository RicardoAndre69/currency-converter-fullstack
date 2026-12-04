# Currency Converter

Full-stack web app for converting between **160+ currencies** in real time and exploring **up to 5 years of exchange rate history** in an interactive chart.

---

## Features

- **Live conversion** between 160+ currencies, updating as you type (debounced requests)
- **Exchange rate shown with every conversion**, e.g. `1 USD = 5.6200 BRL`
- **Historical chart** with 7D / 1M / 6M / 1Y / 5Y periods, opening, low, high and % change
- **Currency names in Portuguese** generated from ISO 4217 data (Babel)
- **Proper HTTP error semantics**: 400 for invalid input, 404 for unsupported pairs, 502 when an upstream provider fails
- **Responsive layout**: two columns on desktop, stacked on mobile

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, TypeScript, Vite, Recharts |
| Backend | Python 3.11, FastAPI, Uvicorn, Requests, Babel |
| Infra | Docker, Docker Compose, Render (API), Vercel (web) |

## Architecture

```mermaid
flowchart LR
    U[Browser] -->|React SPA| V[Vercel]
    U -->|REST / JSON| A[FastAPI on Render]
    A -->|latest rates| E[ExchangeRate-API]
    A -->|historical rates| F[Frankfurter / European Central Bank]
```

The frontend never calls third-party APIs directly. The backend acts as a gateway and **adapts each provider's response into its own format**, so a data source can be swapped without touching the frontend.

## API

Interactive documentation (Swagger) is available at `/docs`.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/currencies` | All supported currencies with their names |
| `POST` | `/convert` | Converts an amount. Body: `{"base": "USD", "target": "BRL", "amount": 100}` |
| `GET` | `/history?base=USD&target=BRL&days=30` | Daily rates for the period (`days`: 1–3650) |

Example response from `/history`:

```json
{
  "base": "USD",
  "target": "BRL",
  "history": [
    { "date": "2026-12-03", "rate": 5.6228 },
    { "date": "2026-12-04", "rate": 5.7035 }
  ]
}
```

## Technical Decisions

- **Two data providers.** ExchangeRate-API covers 160+ currencies but has no history; Frankfurter (European Central Bank data) returns a whole date range in a single request but covers ~30 major currencies. Each is used for what it does best.
- **Debounced conversion.** The frontend waits 400 ms after the last keystroke before calling the API, avoiding one request per typed digit.
- **Race-condition handling.** `useEffect` cleanup functions discard responses from outdated requests (e.g. clicking 1Y and then 5Y quickly).
- **Timezone-safe dates.** API dates (`YYYY-MM-DD`) are formatted as strings instead of `new Date()`, which would shift them to the previous day in UTC-3.
- **Line endings.** `.gitattributes` forces LF on shell scripts so the Docker image works when the repo is cloned on Windows.

## Running Locally

### With Docker Compose

```bash
docker compose up --build
```

- Frontend: http://localhost:5173
- Backend: http://localhost:8000 (docs at http://localhost:8000/docs)

### Without Docker

**Backend**

```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # Linux / macOS
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

**Frontend**

```bash
cd frontend
npm install
echo VITE_API_URL=http://localhost:8000 > .env
npm run dev
```

### Environment Variables

| Variable | Where | Description |
|---|---|---|
| `VITE_API_URL` | frontend | Backend base URL. Read at **build time** by Vite. |
| `PORT` | backend | Port Uvicorn listens on (defaults to `10000`, as expected by Render). |

## Project Structure

```
currency-converter-fullstack/
├── backend/
│   ├── main.py              # FastAPI app and endpoints
│   ├── requirements.txt
│   ├── start.sh             # Container entrypoint
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── App.tsx          # Converter
│   │   ├── HistoryChart.tsx # Historical chart
│   │   ├── api.ts           # Fetch wrapper
│   │   ├── format.ts        # Number and date formatting (pt-BR)
│   │   └── style.css
│   └── Dockerfile
└── docker-compose.yml
```
## Author

**Ricardo André** 

Exchange rates are for informational purposes only.
