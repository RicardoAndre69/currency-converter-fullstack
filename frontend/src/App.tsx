import { useEffect, useState } from "react";
import { api } from "./api";
import HistoryChart from "./HistoryChart";
import { formatMoney, formatRate } from "./format";

interface ConversionResponse {
  converted?: number;
  rate?: number;
  error?: string;
}

interface Currency {
  code: string;
  name: string;
}

interface CurrenciesResponse {
  currencies: Currency[];
}


interface Quote {
  base: string;
  target: string;
  rate: number;
  converted: number;
}

function App() {
  const [base, setBase] = useState<string>("USD");
  const [target, setTarget] = useState<string>("BRL");
  // string em vez de number: permite o campo ficar vazio enquanto o usuário digita
  const [amount, setAmount] = useState<string>("1000");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [currencies, setCurrencies] = useState<Currency[]>([]);

  // Carrega a lista de moedas uma única vez
  useEffect(() => {
    const loadCurrencies = async () => {
      try {
        const res = await api("/currencies");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: CurrenciesResponse = await res.json();
        setCurrencies(data.currencies);
      } catch (err) {
        console.error(err);
        setError("Could not load currencies");
      }
    };
    loadCurrencies();
  }, []);

  // Conversão automática com "debounce":
  // espera o usuário parar de digitar por 400ms antes de chamar a API.
  useEffect(() => {
    const value = Number(amount);
    if (!amount || Number.isNaN(value) || value <= 0) {
      setQuote(null);
      return;
    }

    let ignore = false;

    const timer = setTimeout(async () => {
      try {
        const res = await api("/convert", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ base, target, amount: value }),
        });
        const data: ConversionResponse = await res.json();
        if (ignore) return;

        if (data.converted !== undefined && data.rate !== undefined) {
          setQuote({ base, target, rate: data.rate, converted: data.converted });
          setError(null);
        } else {
          setQuote(null);
          setError(data.error ?? "Unknown error");
        }
      } catch {
        if (!ignore) setError("Could not connect to the API");
      }
    }, 400);

    // Se amount/base/target mudar antes dos 400ms, cancela o timer anterior
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [amount, base, target]);

  const swap = () => {
    setBase(target);
    setTarget(base);
  };

  const currencyOptions = currencies.map((c) => (
    <option key={c.code} value={c.code}>
      {c.code} — {c.name}
    </option>
  ));

  // Só mostra o resultado se ele for do par selecionado agora
  const current =
    quote && quote.base === base && quote.target === target ? quote : null;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">FX</span>
          <div>
            <strong>Currency Converter</strong>
            <span className="brand-sub">Exchange rates & history</span>
          </div>
        </div>
      </header>

      <main className="layout">
        <section className="card converter">
          <h2 className="card-title">Convert</h2>

          <label className="field-label" htmlFor="amount">
            Amount
          </label>
          <div className="field">
            <input
              id="amount"
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <select
              aria-label="From currency"
              value={base}
              onChange={(e) => setBase(e.target.value)}
            >
              {currencyOptions}
            </select>
          </div>

          <div className="swap-row">
            <button
              type="button"
              className="swap"
              onClick={swap}
              aria-label="Swap currencies"
              title="Swap currencies"
            >
              ⇅
            </button>
          </div>

          <label className="field-label" htmlFor="converted">
            Converted
          </label>
          <div className="field">
            <input
              id="converted"
              readOnly
              value={current ? formatMoney(current.converted) : ""}
              placeholder="—"
            />
            <select
              aria-label="To currency"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            >
              {currencyOptions}
            </select>
          </div>

          {error ? (
            <p className="message error">{error}</p>
          ) : (
            <p className="rate">
              {current ? (
                <>
                  1 {base} = <strong>{formatRate(current.rate)}</strong> {target}
                </>
              ) : (
                " "
              )}
            </p>
          )}
        </section>

        <section className="card chart-card">
          <HistoryChart base={base} target={target} />
        </section>
      </main>

      <footer className="footer">
        Live rates: ExchangeRate-API · History: European Central Bank (via
        Frankfurter) · For informational purposes only
      </footer>
    </div>
  );
}

export default App;
