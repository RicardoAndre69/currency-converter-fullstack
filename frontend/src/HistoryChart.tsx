import { useEffect, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "./api";

interface HistoryPoint {
  date: string;
  rate: number;
}

interface HistoryResponse {
  history: HistoryPoint[];
}

// Props = os "parâmetros" que o componente pai (App) passa pra cá
interface Props {
  base: string;
  target: string;
}

const PERIODS = [
  { label: "7D", days: 7 },
  { label: "1M", days: 30 },
  { label: "6M", days: 182 },
  { label: "1A", days: 365 },
  { label: "5A", days: 1825 },
];

function HistoryChart({ base, target }: Props) {
  const [days, setDays] = useState<number>(30);
  const [points, setPoints] = useState<HistoryPoint[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Diferente da Fase 1: aqui o array NÃO é vazio.
  // O efeito roda de novo sempre que base, target ou days mudar.
  useEffect(() => {
    if (base === target) {
      setPoints([]);
      setError(null);
      return;
    }

    // Evita "race condition": se o usuário clicar 1A e logo depois 5A,
    // a resposta do 1A pode chegar DEPOIS e sobrescrever o gráfico errado.
    let ignore = false;

    const loadHistory = async () => {
      setLoading(true);
      setError(null);
      try {
        // URLSearchParams monta "base=USD&target=BRL&days=30" com segurança
        const params = new URLSearchParams({ base, target, days: String(days) });
        const res = await api(`/history?${params}`);

        if (!res.ok) {
          // O FastAPI manda a mensagem de erro no campo "detail"
          const body = await res.json().catch(() => null);
          throw new Error(body?.detail ?? `HTTP ${res.status}`);
        }

        const data: HistoryResponse = await res.json();
        if (!ignore) setPoints(data.history);
      } catch (err) {
        if (!ignore) {
          setPoints([]);
          setError(err instanceof Error ? err.message : "Erro desconhecido");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadHistory();

    // Função de "cleanup": o React chama ANTES de rodar o efeito de novo
    return () => {
      ignore = true;
    };
  }, [base, target, days]);

  // Variação no período, igual ao Google ("+2,35%")
  const change =
    points.length >= 2
      ? ((points[points.length - 1].rate - points[0].rate) / points[0].rate) * 100
      : null;

  return (
    <div className="history">
      <h2>
        Histórico {base}/{target}
      </h2>

      <div className="periods">
        {PERIODS.map((p) => (
          <button
            key={p.label}
            type="button"
            className={p.days === days ? "active" : ""}
            onClick={() => setDays(p.days)}
          >
            {p.label}
          </button>
        ))}
      </div>

      {loading && <p>Carregando...</p>}
      {error && <p className="error">{error}</p>}

      {!loading && !error && points.length > 0 && (
        <>
          {change !== null && (
            <p className={change >= 0 ? "up" : "down"}>
              {change >= 0 ? "▲ +" : "▼ "}
              {change.toFixed(2)}% no período
            </p>
          )}

          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={points}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" minTickGap={40} fontSize={12} />
              <YAxis domain={["auto", "auto"]} width={60} fontSize={12} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="rate"
                stroke="#16a34a"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </>
      )}
    </div>
  );
}

export default HistoryChart;