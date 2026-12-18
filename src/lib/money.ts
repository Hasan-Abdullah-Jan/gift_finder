/**
 * Gift ideas carry *typical* price ranges in USD. These rough rates only translate
 * those estimates into the user's currency — they are never shown as live prices.
 */
export const CURRENCIES: Record<string, { rate: number; locale: string; step: number }> = {
  PKR: { rate: 280, locale: 'en-PK', step: 500 },
  USD: { rate: 1, locale: 'en-US', step: 5 },
  GBP: { rate: 0.79, locale: 'en-GB', step: 5 },
  EUR: { rate: 0.92, locale: 'en-IE', step: 5 },
  AED: { rate: 3.67, locale: 'en-AE', step: 20 },
  SAR: { rate: 3.75, locale: 'en-SA', step: 20 },
  INR: { rate: 84, locale: 'en-IN', step: 250 },
  CAD: { rate: 1.37, locale: 'en-CA', step: 5 },
  AUD: { rate: 1.52, locale: 'en-AU', step: 5 },
};

const info = (c: string) => CURRENCIES[c] ?? CURRENCIES.USD;

export const fromUsd = (usd: number, c: string) => usd * info(c).rate;
export const toUsd = (amount: number, c: string) => amount / info(c).rate;

/** Round to a friendly figure (e.g. Rs 4,500 instead of Rs 4,480). */
export const friendly = (n: number, c: string) => {
  const step = info(c).step;
  return Math.max(step, Math.round(n / step) * step);
};

export function money(n: number, c: string) {
  try {
    return new Intl.NumberFormat(info(c).locale, { style: 'currency', currency: c, maximumFractionDigits: 0 }).format(n);
  } catch {
    return `${c} ${Math.round(n).toLocaleString()}`;
  }
}

export const range = (usd: [number, number], c: string) =>
  `${money(friendly(fromUsd(usd[0], c), c), c)} – ${money(friendly(fromUsd(usd[1], c), c), c)}`;
