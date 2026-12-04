import { useEffect, useState } from "react";
import { api } from "./api";
import HistoryChart from "./HistoryChart";

interface ConversionResponse {
  converted?: number;
  error?: string;
}

interface Currency {
  code: string;
  name: string;
}

interface CurrenciesResponse {
  currencies: Currency[];
}

function App() {
  const [base, setBase] = useState<string>("USD");
  const [target, setTarget] = useState<string>("BRL");
  const [amount, setAmount] = useState<number>(1);
  const [result, setResult] = useState<string | number>("");
  const [currencies, setCurrencies] = useState<Currency[]>([]);

  useEffect(() => {
    const loadCurrencies = async () => {
      try {
        const res = await api("/currencies");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: CurrenciesResponse = await res.json();
        setCurrencies(data.currencies);
      } catch (err) {
        console.error(err);
        setResult("Could not load currencies");
      }
    };
    loadCurrencies();
  }, []);

  const convert = async () => {
    try {
      const res = await api("/convert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ base, target, amount }),
      });
      const data: ConversionResponse = await res.json();
      setResult(data.converted ?? data.error ?? "Unknown error");
    } catch (err) {
      setResult("API error");
    }
  };

  const swap = () => {
    setBase(target);
    setTarget(base);
  };

  return (
    <div className="container">
      <h1>Currency Converter</h1>

      <label>Base currency:</label>
      <select value={base} onChange={(e) => setBase(e.target.value)}>
        {currencies.map((c) => (
          <option key={c.code} value={c.code}>
            {c.code} – {c.name}
          </option>
        ))}
      </select>

      <button type="button" onClick={swap}>⇄</button>

      <label>Target currency:</label>
      <select value={target} onChange={(e) => setTarget(e.target.value)}>
        {currencies.map((c) => (
          <option key={c.code} value={c.code}>
            {c.code} – {c.name}
          </option>
        ))}
      </select>

      <label>Amount:</label>
      <input
        type="number"
        value={amount}
        onChange={(e) => setAmount(parseFloat(e.target.value))}
        placeholder="Amount"
      />
      <button onClick={convert}>Convert</button>
      <p>Result: {result}</p>
      <HistoryChart base={base} target={target} />
    </div>
  );
}

export default App;