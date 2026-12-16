'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, EmptyState } from '@/components/ui/card';
import { Input } from '@/components/ui/form';
import { FormMessage } from '@/components/ui/form-status';
import type { Currency } from '@/domain/money';
import { quoteTotals } from '@/domain/quotes';
import { useAction } from '@/hooks/use-form-action';
import { formatHours, formatMoney } from '@/lib/format';
import { saveQuoteItems } from '@/server/actions/quotes';

type Item = { id: string; description: string; quantity: number; unit: string | null; unit_price: number };
type Row = { key: string; description: string; quantity: string; unit: string; unit_price: string };

const toRow = (i: Item): Row => ({
  key: i.id,
  description: i.description,
  quantity: String(i.quantity),
  unit: i.unit ?? '',
  unit_price: String(i.unit_price),
});

let nextKey = 0;
const emptyRow = (): Row => ({ key: `new-${nextKey++}`, description: '', quantity: '1', unit: '', unit_price: '' });

// S-010 lines. Totals are derived on the fly (DR-015); a discount is a line with a negative price.
export function QuoteItems({
  quoteId,
  items,
  currency,
  vatRate,
  editable,
}: {
  quoteId: string;
  items: Item[];
  currency: Currency;
  vatRate: number;
  editable: boolean;
}) {
  const [rows, setRows] = useState<Row[]>(() => items.map(toRow));
  const { pending, state, run } = useAction();
  const totals = quoteTotals(
    rows.map((r) => ({ quantity: Number(r.quantity) || 0, unit_price: Number(r.unit_price) || 0 })),
    vatRate,
  );
  const update = (key: string, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  return (
    <Card>
      <CardTitle>Líneas</CardTitle>
      {rows.length === 0 && <EmptyState>Sin líneas todavía.</EmptyState>}
      {editable ? (
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.key} className="grid gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-[1fr_6rem_7rem_9rem_auto]">
              <Input aria-label="Descripción" value={r.description} onChange={(e) => update(r.key, { description: e.target.value })} placeholder="Descripción" />
              <Input aria-label="Cantidad" type="number" inputMode="decimal" min="0.01" step="0.01" value={r.quantity} onChange={(e) => update(r.key, { quantity: e.target.value })} />
              <Input aria-label="Unidad" value={r.unit} onChange={(e) => update(r.key, { unit: e.target.value })} placeholder="campana, m², visita" />
              <Input aria-label="Precio unitario (sin IVA)" type="number" inputMode="decimal" step="0.01" value={r.unit_price} onChange={(e) => update(r.key, { unit_price: e.target.value })} placeholder="Precio" />
              <Button type="button" variant="ghost" onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}>
                Quitar
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        rows.length > 0 && (
          <table className="w-full text-sm">
            <thead className="text-left text-slate-600">
              <tr>
                <th className="py-2 pr-3">Descripción</th>
                <th className="py-2 pr-3 text-right">Cantidad</th>
                <th className="py-2 pr-3 text-right">Precio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.key}>
                  <td className="py-2 pr-3">{r.description}</td>
                  <td className="py-2 pr-3 text-right">
                    {formatHours(Number(r.quantity))} {r.unit}
                  </td>
                  <td className="py-2 pr-3 text-right">{formatMoney(Number(r.unit_price), currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      )}

      <section aria-label="Totales" className="mt-4 ml-auto max-w-xs space-y-1 text-sm">
        <p className="flex justify-between gap-4">
          <span>Subtotal</span>
          <span className="tabular-nums">{formatMoney(totals.subtotal, currency)}</span>
        </p>
        <p className="flex justify-between gap-4">
          <span>IVA ({formatHours(vatRate)} %)</span>
          <span className="tabular-nums">{formatMoney(totals.vat, currency)}</span>
        </p>
        <p className="flex justify-between gap-4 font-semibold">
          <span>Total</span>
          <span className="tabular-nums">{formatMoney(totals.total, currency)}</span>
        </p>
      </section>

      {editable && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button type="button" variant="secondary" onClick={() => setRows((rs) => [...rs, emptyRow()])}>
            Agregar línea
          </Button>
          <Button
            type="button"
            disabled={pending}
            onClick={() =>
              run(() =>
                saveQuoteItems(
                  quoteId,
                  rows.map((r) => ({ description: r.description.trim(), quantity: r.quantity, unit: r.unit.trim() || null, unit_price: r.unit_price })),
                ),
              )
            }
          >
            Guardar líneas
          </Button>
          <FormMessage state={state} />
        </div>
      )}
    </Card>
  );
}
