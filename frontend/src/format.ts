// Funções de formatação usadas em mais de um componente.
// Intl.NumberFormat / Intl.DateTimeFormat formatam no padrão americano (1,234.56).

const LOCALE = "en-US";

const moneyFormatter = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatMoney = (value: number) => moneyFormatter.format(value);

// Cotações pequenas (ex.: 1 JPY = 0.0064 USD) precisam de mais casas decimais
export const formatRate = (value: number) =>
  new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: value >= 1 ? 4 : 6,
    maximumFractionDigits: value >= 1 ? 4 : 6,
  }).format(value);

export const formatPercent = (value: number) =>
  `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;

// A API manda datas como "2024-01-02" (sem horário). Criamos a data em UTC
// e formatamos também em UTC: assim o fuso do usuário (ex.: UTC-3 no Brasil)
// não faz a data "voltar" um dia.
const toUtcDate = (iso: string) => new Date(`${iso}T00:00:00Z`);

const fullDate = new Intl.DateTimeFormat(LOCALE, {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
const dayMonth = new Intl.DateTimeFormat(LOCALE, {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const monthYear = new Intl.DateTimeFormat(LOCALE, {
  month: "short",
  year: "2-digit",
  timeZone: "UTC",
});

// "2024-01-02" -> "Jan 2, 2024"
export const formatDate = (iso: string) => fullDate.format(toUtcDate(iso));

// Eixo do gráfico: "Jan 2" para períodos curtos, "Jan 24" para longos
export const formatShortDate = (iso: string, days: number) =>
  (days <= 31 ? dayMonth : monthYear).format(toUtcDate(iso));
