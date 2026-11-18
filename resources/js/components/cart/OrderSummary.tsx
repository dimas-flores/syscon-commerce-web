import type { ReactNode } from 'react';
import { cartTotal, cartUnits } from '../../lib/cart';
import { money } from '../../state';
import type { CartLine } from '../../types';

/** Label / value rows of the Figma summaries (cart, checkout, confirmation, product specs). */
export function InfoRows({
  rows,
}: {
  rows: { label: ReactNode; value: ReactNode; tone?: 'success' | 'total' }[];
}) {
  return (
    <dl className="info-rows">
      {rows.map((row, index) => (
        <div key={index} className={row.tone ? `is-${row.tone}` : undefined}>
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Totals shared by the cart and the checkout; the backend confirms the final amount.
 * `shipping`: omitted in the cart, null when no confirmed cost is available, otherwise the cost.
 */
export function OrderSummary({
  lines,
  totalLabel = 'Total',
  shipping,
  note = 'Precio y disponibilidad se confirman al crear tu pedido.',
  children,
}: {
  lines: CartLine[];
  totalLabel?: string;
  shipping?: number | null;
  note?: string;
  children?: ReactNode;
}) {
  const units = cartUnits(lines);
  const subtotal = cartTotal(lines);
  const total = subtotal + (shipping ?? 0);
  const shippingLabel =
    shipping === undefined
      ? 'Gratis con retiro en tienda'
      : shipping === null
        ? 'Por confirmar'
        : shipping === 0
          ? 'Gratis'
          : money(shipping);
  return (
    <div className="order-summary">
      <InfoRows
        rows={[
          {
            label: `Subtotal (${units} ${units === 1 ? 'unidad' : 'unidades'})`,
            value: money(subtotal),
          },
          { label: 'Entrega', value: shippingLabel },
          {
            // In the cart no delivery is chosen yet: the total says which one it assumes.
            label: shipping === undefined ? 'Total con retiro en tienda' : totalLabel,
            value: shipping === null ? 'Por confirmar' : money(total),
            tone: 'total',
          },
        ]}
      />
      <p className="order-summary-note">{note}</p>
      {children}
    </div>
  );
}
