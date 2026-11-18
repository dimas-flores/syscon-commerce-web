import { Link } from 'react-router-dom';
import { money } from '../../state';

/** Name shown until the partner sends its logo. */
export function FiconWordmark() {
  return (
    <span className="ficon-wordmark" aria-label="Ficon">
      <i aria-hidden="true" />
      FICON
    </span>
  );
}

/**
 * Home strip of Ficon, the partner that brings fibre optic internet: the benefit, the lowest
 * monthly price published in the catalog and one link. It used to be a 426 px banner with an
 * animated fibre drawing; a strip says the same without competing with the products.
 */
export function FiconBanner({ fromPrice }: { fromPrice: number | null }) {
  return (
    <section className="ficon-strip" aria-labelledby="home-ficon">
      <FiconWordmark />
      <div className="ficon-strip-copy">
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
      </div>
      <Link className="ficon-banner-cta" to="/ficon">
        Ver planes
      </Link>
    </section>
  );
}
