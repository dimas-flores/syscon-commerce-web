import { Link } from 'react-router-dom';
import ficonLogo from '../../../images/brands/ficon-logo.png';
import ficonLogoClear from '../../../images/brands/ficon-logo-clear.png';
import { productSpecifications } from '../../lib/catalog';
import { money } from '../../state';
import type { Product } from '../../types';

/**
 * Official Ficon logo (from ficon.pe). `clear` is the version for dark blue backgrounds, like the
 * SYSCON footer logo: no drop shadow, and its dark-blue part turned white so it does not sink.
 */
export function FiconWordmark({ clear = false }: { clear?: boolean }) {
  return (
    <span className="ficon-wordmark is-logo">
      <img src={clear ? ficonLogoClear : ficonLogo} alt="Ficon" width={190} height={55} />
    </span>
  );
}

/** «Ideal para …» published for the plan; null when it is missing. */
const audienceOf = (plan: Product) =>
  productSpecifications(plan.specifications).find((entry) => /ideal para/i.test(entry.label ?? ''))
    ?.value ?? null;

/**
 * Home block of Ficon, the partner that brings fibre optic internet: the partner, its promise and
 * one link on top, and every published plan (who it is for and its monthly price) below, each
 * opening its page. Ficon does not publish speeds, so none are shown.
 */
export function FiconBanner({ fromPrice, plans }: { fromPrice: number | null; plans: Product[] }) {
  const sorted = [...plans].sort((a, b) => Number(a.price) - Number(b.price)).slice(0, 5);
  return (
    <section className="ficon-strip" aria-labelledby="home-ficon">
      <div className="ficon-strip-copy">
        <FiconWordmark clear />
        <div>
          <span className="ficon-strip-tag">Empresa aliada</span>
          <h2 id="home-ficon">Internet de fibra óptica para tu casa y tu empresa</h2>
          <p>
            Instalación gratuita y soporte 24/7
            {fromPrice !== null && (
              <>
                , con planes desde <strong>{money(fromPrice)} al mes</strong>
              </>
            )}
            .
          </p>
        </div>
        <Link className="ficon-banner-cta" to="/ficon">
          Ver planes y cobertura
        </Link>
      </div>
      {sorted.length > 0 && (
        <ul
          className="ficon-strip-plans"
          style={{ '--plans': sorted.length } as React.CSSProperties}
        >
          {sorted.map((plan) => (
            <li key={plan.id}>
              <Link to={`/producto/${plan.id}`}>
                <strong>{plan.name.replace(/^Internet\s+/i, '')}</strong>
                {audienceOf(plan) && <small>{audienceOf(plan)}</small>}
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
