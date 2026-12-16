// Client quotes (S-010). Pure: no I/O.

export interface QuoteLine {
  quantity: number;
  unit_price: number;
}

export interface QuoteTotals {
  subtotal: number;
  vat: number;
  total: number;
}

/** Integer number of cents (or hundredths of a unit), exact for values stored as numeric(_, 2). */
const hundredths = (value: number) => Math.round(value * 100);

/**
 * DR-015: subtotal = Σ quantity × unit_price (discount lines are negative), IVA = subtotal ×
 * vat_rate / 100, total = subtotal + IVA. Computed in integers so cents never drift; IVA is rounded
 * to cents, half away from zero.
 */
export function quoteTotals(items: readonly QuoteLine[], vatRate: number): QuoteTotals {
  // quantity (2 decimals) × price (2 decimals) = ten-thousandths, exact as integers.
  const subtotal10k = items.reduce((sum, i) => sum + hundredths(i.quantity) * hundredths(i.unit_price), 0);
  const subtotalCents = roundHalfAway(subtotal10k / 100);
  const vatCents = roundHalfAway((subtotalCents * hundredths(vatRate)) / 10000);
  return {
    subtotal: subtotalCents / 100,
    vat: vatCents / 100,
    total: (subtotalCents + vatCents) / 100,
  };
}

function roundHalfAway(value: number): number {
  return Math.sign(value) * Math.round(Math.abs(value)) || 0;
}

/** DR-016 with the format of Q4.5: CT-{AA}-{NN}, the sequence restarting every year. */
export function formatQuoteNumber(year: number, sequence: number): string {
  return `CT-${String(year % 100).padStart(2, '0')}-${String(sequence).padStart(2, '0')}`;
}

export const QUOTE_STATUSES = ['borrador', 'enviada', 'aceptada', 'rechazada', 'reemplazada'] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];
