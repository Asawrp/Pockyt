import { useRef, useCallback } from "react";
import { cn } from "@/lib/utils";
import { currencies } from "@/contexts/CurrencyContext";

// Returns the symbol for a given currency code
function getSymbol(code: string): string {
  const c = currencies.find((c) => c.code === code);
  if (!c) return code;
  // Extract the symbol portion before the space, e.g. "Rp" from "Rp - Indonesian Rupiah"
  return c.symbol;
}

// Currencies that use 0 decimal places
const ZERO_DECIMAL = new Set(["IDR", "JPY", "KRW", "VND", "CLP", "HUF", "ISK", "TWD"]);

interface CurrencyInputProps {
  value: string;                    // raw string value (e.g. "1000000")
  onChange: (raw: string) => void;  // fires with raw digit string
  currencyCode?: string;            // determines prefix symbol
  placeholder?: string;
  className?: string;
  id?: string;
}

/**
 * An input that:
 * - Prefixes the wallet/account currency symbol
 * - Formats with commas live as the user types: 1000 → 1,000 → 10,000…
 * - Strips commas before emitting to onChange so it stays a clean numeric string
 */
export function CurrencyInput({
  value,
  onChange,
  currencyCode = "USD",
  placeholder = "0",
  className,
  id,
}: CurrencyInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const symbol = getSymbol(currencyCode);
  const isZeroDecimal = ZERO_DECIMAL.has(currencyCode);

  // Format a raw digit string with commas (and up to 2 decimals for non-zero-decimal currencies)
  const formatDisplay = useCallback(
    (raw: string): string => {
      if (!raw) return "";
      if (isZeroDecimal) {
        // Integer only
        const digits = raw.replace(/\D/g, "");
        if (!digits) return "";
        return parseInt(digits, 10).toLocaleString("en-US");
      } else {
        // Allow one decimal point
        const parts = raw.replace(/[^0-9.]/g, "").split(".");
        const intPart = parseInt(parts[0] || "0", 10).toLocaleString("en-US");
        if (parts.length > 1) {
          return `${intPart}.${parts[1].slice(0, 2)}`;
        }
        return intPart;
      }
    },
    [isZeroDecimal]
  );

  const displayValue = formatDisplay(value);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    // Strip everything except digits and dots
    const stripped = isZeroDecimal
      ? raw.replace(/\D/g, "")
      : raw.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1"); // only one dot
    onChange(stripped);
  };

  return (
    <div className={cn("relative flex items-center", className)}>
      <span className="absolute left-3 text-sm text-muted-foreground select-none pointer-events-none font-medium">
        {symbol}
      </span>
      <input
        ref={inputRef}
        id={id}
        type="text"
        inputMode="decimal"
        value={displayValue}
        onChange={handleChange}
        placeholder={placeholder}
        className={cn(
          "flex h-10 w-full rounded-md border border-input bg-background text-sm ring-offset-background",
          "placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2",
          "focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
          "pl-10 pr-3 py-2"
        )}
      />
    </div>
  );
}

/** Parse the raw digit string to a number (safe for use in calculations) */
export function parseRawAmount(raw: string): number {
  const n = parseFloat(raw.replace(/,/g, ""));
  return isNaN(n) ? 0 : n;
}
