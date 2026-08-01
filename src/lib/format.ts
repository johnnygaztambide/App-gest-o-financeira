// Currency formatting utility that respects user profile settings
const currencyLocaleMap: Record<string, string> = {
  BRL: 'pt-BR',
  USD: 'en-US',
  EUR: 'de-DE',
  GBP: 'en-GB',
  JPY: 'ja-JP',
  ARS: 'es-AR',
  CLP: 'es-CL',
  COP: 'es-CO',
  MXN: 'es-MX',
  PEN: 'es-PE',
  UYU: 'es-UY',
};

export const formatCurrency = (value: number, currency: string = 'BRL'): string => {
  const locale = currencyLocaleMap[currency] || 'pt-BR';
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(value);
};

export const formatCompact = (value: number, currency: string = 'BRL'): string => {
  const symbol = currency === 'BRL' ? 'R$' : currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency;
  if (Math.abs(value) >= 1000) return `${symbol} ${(value / 1000).toFixed(1)}k`;
  return `${symbol} ${value.toFixed(0)}`;
};

export const formatDate = (dateStr: string, format: string = 'DD/MM/YYYY'): string => {
  const d = new Date(dateStr + 'T00:00:00');
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  const SHORT_MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  
  if (format === 'MM/DD/YYYY') return `${month}/${day}/${year}`;
  if (format === 'DD MMM') return `${day} ${SHORT_MONTHS[d.getMonth()]}`;
  return `${day}/${month}/${year}`;
};

export const SUPPORTED_CURRENCIES = [
  { code: 'BRL', label: 'Real Brasileiro (R$)' },
  { code: 'USD', label: 'Dólar Americano ($)' },
  { code: 'EUR', label: 'Euro (€)' },
  { code: 'GBP', label: 'Libra Esterlina (£)' },
  { code: 'ARS', label: 'Peso Argentino' },
  { code: 'CLP', label: 'Peso Chileno' },
  { code: 'COP', label: 'Peso Colombiano' },
  { code: 'MXN', label: 'Peso Mexicano' },
  { code: 'JPY', label: 'Iene Japonês (¥)' },
];
