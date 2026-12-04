import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "./api";
import { formatDate, formatPercent, formatRate, formatShortDate } from "./format";

interface HistoryPoint {
  date: string;
  rate: number;
}

interface HistoryResponse {
  history: HistoryPoint[];
}

interface Props {
  base: string;
  target: string;
}

const PERIODS = [
  { label: "7D", days: 7 },
  { label: "1M", days: 30 },
  { label: "6M", days: 182 },
  { label: "1Y", days: 365 },
  { label: "5Y", days: 1825 },
];

function HistoryChart({ base, target }: Props) {
  const [days, setDays] = useState<number>(30);
  const [points, setPoints] = useState<HistoryPoint[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (base === target) {
      setPoints([]);
      setError("Choose two different currencies to see the history");
      return;
    }

    let ignore = false;

    const loadHistory = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ base, target, days: String(days) });
        const res = await api(`/history?${params}`);

        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new Error(body?.detail ?? `HTTP ${res.status}`);
        }

        const data: HistoryResponse = await res.json();
        if (!ignore) setPoints(data.history);
      } catch (err) {
        if (!ignore) {
          setPoints([]);
          setError(err instanceof Error ? err.message : "Unknown error");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadHistory();

    return () => {
      ignore = true;
    };
  }, [base, target, days]);

  const rates = points.map((p) => p.rate);
  const first = rates[0];
  const last = rates[rates.length - 1];
  const change = rates.length >= 2 ? ((last - first) / first) * 100 : null;
  const trend = change === null ? "" : change >= 0 ? "up" : "down";

  return (
    <div className="history">
      <div className="history-header">
        <div>
          <span className="pair">
            {base}/{target}
          </span>
          <div className="quote">
            <span className="quote-value">
              {last !== undefined ? formatRate(last) : "—"}
            </span>
            {change !== null && (
              <span className={`badge ${trend}`}>
                {change >= 0 ? "▲" : "▼"} {formatPercent(change)}
              </span>
            )}
          </div>
        </div>

        <div className="periods" role="tablist" aria-label="Period">
          {PERIODS.map((p) => (
            <button
              key={p.label}
              type="button"
              role="tab"
              aria-selected={p.days === days}
              className={p.days === days ? "active" : ""}
              onClick={() => setDays(p.days)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Enquanto carrega, mantém o gráfico anterior esmaecido em vez de piscar */}
      <div className={`chart-area ${loading ? "loading" : ""}`}>
        {error ? (
          <p className="message error">{error}</p>
        ) : points.length === 0 ? (
          <p className="message">Loading...</p>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={points} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#15803d" stopOpacity={0.18} />
                  <stop offset="100%" stopColor="#15803d" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#eef2f6" vertical={false} />
              <XAxis
                dataKey="date"
                tickFormatter={(d: string) => formatShortDate(d, days)}
                minTickGap={40}
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#64748b", fontSize: 12 }}
              />
              <YAxis
                orientation="right"
                domain={["auto", "auto"]}
                tickFormatter={(v: number) => formatRate(v)}
                width={72}
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#64748b", fontSize: 12 }}
              />
              <Tooltip
                formatter={(value) => [formatRate(Number(value)), `${base}/${target}`]}
                labelFormatter={(label) => formatDate(String(label))}
                contentStyle={{
                  borderRadius: 8,
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 4px 12px rgba(15, 23, 42, 0.08)",
                  fontSize: 13,
                }}
              />
              <Area
                type="monotone"
                dataKey="rate"
                stroke="#15803d"
                strokeWidth={2}
                fill="url(#areaFill)"
                dot={false}
                activeDot={{ r: 4 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {points.length > 0 && !error && (
        <dl className="stats">
          <div>
            <dt>Open</dt>
            <dd>{formatRate(first)}</dd>
          </div>
          <div>
            <dt>Low</dt>
            <dd>{formatRate(Math.min(...rates))}</dd>
          </div>
          <div>
            <dt>High</dt>
            <dd>{formatRate(Math.max(...rates))}</dd>
          </div>
          <div>
            <dt>Change</dt>
            <dd className={trend}>{change !== null ? formatPercent(change) : "—"}</dd>
          </div>
        </dl>
      )}
    </div>
  );
}

export default HistoryChart;
