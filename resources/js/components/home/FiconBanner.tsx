import { Link } from 'react-router-dom';
import { productSpecifications } from '../../lib/catalog';
import { money } from '../../state';
import type { Product } from '../../types';

/** Name shown until the partner sends its logo. */
export function FiconWordmark() {
  return (
    <span className="ficon-wordmark" aria-label="Ficon">
      <i aria-hidden="true" />
      FICON
    </span>
  );
}

/** Speed published in the plan's specifications, e.g. «200 Mbps»; null when it is missing. */
const speedOf = (plan: Product) =>
  productSpecifications(plan.specifications).find((entry) => /velocidad/i.test(entry.label ?? ''))
    ?.value ?? null;

/**
 * Home block of Ficon, the partner that brings fibre optic internet: the benefit and link on the
 * left, and the published plans (speed and monthly price) on the right, each opening its page.
 * Mid-sized on purpose: the old 426 px banner was decoration, a bare strip looked loose.
 */
export function FiconBanner({ fromPrice, plans }: { fromPrice: number | null; plans: Product[] }) {
  const sorted = [...plans].sort((a, b) => Number(a.price) - Number(b.price)).slice(0, 3);
  return (
    <section className="ficon-strip" aria-labelledby="home-ficon">
      <div className="ficon-strip-copy">
        <FiconWordmark />
        <h2 id="home-ficon">Internet de fibra óptica para tu casa y tu empresa</h2>
        <p>
          Con Ficon, nuestra empresa aliada
          {fromPrice !== null && (
            <>
              : planes desde <strong>{money(fromPrice)} al mes</strong>
            </>
          )}
          .
        </p>
        <Link className="ficon-banner-cta" to="/ficon">
          Ver planes y cobertura
        </Link>
      </div>
      {sorted.length > 0 && (
        <ul className="ficon-strip-plans">
          {sorted.map((plan) => (
            <li key={plan.id}>
              <Link to={`/producto/${plan.id}`}>
                {/* «Hogar» / «Empresa»: the speed is already the big line below. */}
                <small>
                  {plan.name
                    .replace(/^Internet\s+/i, '')
                    .replace(speedOf(plan) ?? '', '')
                    .trim() || 'Plan'}
                </small>
                <strong>{speedOf(plan) ?? plan.name}</strong>
                <span>
                  {money(Number(plan.price))} <em>/mes</em>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
