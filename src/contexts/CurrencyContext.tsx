import { createContext, useContext, useState, ReactNode } from "react";

export interface Currency {
  code: string;
  label: string;
  symbol: string;
}

export const currencies: Currency[] = [
  { code: "USD", label: "USD ($)", symbol: "$" },
  { code: "EUR", label: "EUR (€)", symbol: "€" },
  { code: "GBP", label: "GBP (£)", symbol: "£" },
  { code: "PKR", label: "PKR (Rs)", symbol: "Rs" },
  { code: "CAD", label: "CAD (C$)", symbol: "C$" },
  { code: "AUD", label: "AUD (A$)", symbol: "A$" },
  { code: "IDR", label: "IDR (Rp)", symbol: "Rp" },
  { code: "JPY", label: "JPY (¥)", symbol: "¥" },
  { code: "KRW", label: "KRW (₩)", symbol: "₩" },
  { code: "CNY", label: "CNY (¥)", symbol: "¥" },
  { code: "TWD", label: "TWD (NT$)", symbol: "NT$" },
  { code: "THB", label: "THB (฿)", symbol: "฿" },
  { code: "MYR", label: "MYR (RM)", symbol: "RM" },
  { code: "SGD", label: "SGD (S$)", symbol: "S$" },
  { code: "PHP", label: "PHP (₱)", symbol: "₱" },
  { code: "VND", label: "VND (₫)", symbol: "₫" },
  { code: "HKD", label: "HKD (HK$)", symbol: "HK$" },
  { code: "INR", label: "INR (₹)", symbol: "₹" },
];

// Approximate exchange rates relative to USD
const exchangeRatesToUSD: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  PKR: 278.5,
  CAD: 1.36,
  AUD: 1.53,
  IDR: 15750,
  JPY: 149.5,
  KRW: 1320,
  CNY: 7.24,
  TWD: 31.5,
  THB: 35.2,
  MYR: 4.72,
  SGD: 1.34,
  PHP: 56.2,
  VND: 24500,
  HKD: 7.82,
  INR: 83.4,
};

export function convertCurrency(amount: number, from: string, to: string): number {
  if (from === to) return amount;
  const inUSD = amount / (exchangeRatesToUSD[from] || 1);
  return inUSD * (exchangeRatesToUSD[to] || 1);
}

export function formatCurrency(amount: number, currencyCode: string): string {
  const cur = currencies.find((c) => c.code === currencyCode);
  const symbol = cur?.symbol || "$";
  // For currencies with large values (JPY, KRW, IDR, VND), no decimals
  const noDecimals = ["JPY", "KRW", "IDR", "VND"];
  const formatted = noDecimals.includes(currencyCode)
    ? Math.round(amount).toLocaleString()
    : amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${symbol}${formatted}`;
}

interface CurrencyContextType {
  currency: string;
  setCurrency: (c: string) => void;
  getCurrencyInfo: () => Currency;
  format: (amount: number, fromCurrency?: string) => string;
  convert: (amount: number, fromCurrency: string) => number;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrency] = useState(() => {
    return localStorage.getItem("moneta-currency") || "USD";
  });

  const handleSetCurrency = (c: string) => {
    setCurrency(c);
    localStorage.setItem("moneta-currency", c);
  };

  const getCurrencyInfo = () => currencies.find((cur) => cur.code === currency) || currencies[0];

  const format = (amount: number, fromCurrency?: string) => {
    const converted = fromCurrency ? convertCurrency(amount, fromCurrency, currency) : amount;
    return formatCurrency(converted, currency);
  };

  const convert = (amount: number, fromCurrency: string) => {
    return convertCurrency(amount, fromCurrency, currency);
  };

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency: handleSetCurrency, getCurrencyInfo, format, convert }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error("useCurrency must be used within CurrencyProvider");
  return ctx;
}
