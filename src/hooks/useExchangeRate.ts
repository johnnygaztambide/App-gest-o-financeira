import { useQuery } from '@tanstack/react-query';

export interface ExchangeRate {
  code: string;       // ex: "USD"
  name: string;       // ex: "Dólar Americano"
  bid: number;        // taxa de compra (BRL por 1 unidade)
  ask: number;        // taxa de venda
  pctChange: number;  // variação %
  high: number;
  low: number;
  timestamp: number;
}

const CURRENCY_NAMES: Record<string, string> = {
  USD: 'Dólar Americano',
  EUR: 'Euro',
  GBP: 'Libra Esterlina',
  ARS: 'Peso Argentino',
  CLP: 'Peso Chileno',
  UYU: 'Peso Uruguaio',
  PYG: 'Guarani Paraguaio',
  MXN: 'Peso Mexicano',
  CAD: 'Dólar Canadense',
  AUD: 'Dólar Australiano',
  JPY: 'Iene Japonês',
  CHF: 'Franco Suíço',
  CNY: 'Yuan Chinês',
  BTC: 'Bitcoin',
};

const PAIRS = 'USD-BRL,EUR-BRL,GBP-BRL,ARS-BRL,CLP-BRL,UYU-BRL,MXN-BRL,CAD-BRL,AUD-BRL,JPY-BRL,CHF-BRL,CNY-BRL';

export function useExchangeRate(enabled = true) {
  return useQuery({
    queryKey: ['exchange-rates'],
    queryFn: async (): Promise<ExchangeRate[]> => {
      const res = await fetch(
        `https://economia.awesomeapi.com.br/json/last/${PAIRS}`,
        { signal: AbortSignal.timeout(8000) }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      return Object.values(data).map((item: any) => ({
        code: item.code,
        name: CURRENCY_NAMES[item.code] ?? item.name,
        bid: parseFloat(item.bid),
        ask: parseFloat(item.ask),
        pctChange: parseFloat(item.pctChange),
        high: parseFloat(item.high),
        low: parseFloat(item.low),
        timestamp: parseInt(item.timestamp) * 1000,
      }));
    },
    enabled,
    staleTime: 5 * 60 * 1000,   // 5 min — taxa não muda tão rápido
    gcTime: 10 * 60 * 1000,
    retry: 2,
  });
}

/** Converte valor de moeda estrangeira para BRL */
export function convertToBRL(amount: number, rate: ExchangeRate): number {
  return Math.round(amount * rate.bid * 100) / 100;
}

/** Converte BRL para moeda estrangeira */
export function convertFromBRL(brl: number, rate: ExchangeRate): number {
  return Math.round((brl / rate.bid) * 100) / 100;
}
