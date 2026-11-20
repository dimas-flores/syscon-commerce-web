import { Link } from 'react-router-dom';
import { ProductImage } from '../ProductImage';
import { isServicePlan, planPriceSuffix } from '../../lib/servicePlans';
import { money } from '../../state';
import type { Product } from '../../types';

/**
 * Home-page showcase card: it only promotes the product (picture, name, price). The whole
 * card opens the product page, which is where "Comprar ahora" and "Agregar al carrito" live.
 */
export function PromoCard({ product }: { product: Product }) {
  const available = product.stock > 0;
  const price = Number(product.price);
  const plan = isServicePlan(product);
  return (
    <Link
      to={`/producto/${product.id}`}
      className={`promo-card${available ? '' : ' is-out'}`}
      aria-label={`${product.name}, ${money(price)}${available ? '' : ', no disponible'}. Ver producto`}
    >
      <span className="promo-card-media">
        <ProductImage product={product} />
        {!available && <span className="promo-card-badge">No disponible</span>}
      </span>
      <span className="promo-card-body">
        <span className="promo-card-title">{product.name}</span>
        <span className="promo-card-price" aria-hidden="true">
          {money(price)}
          {plan && planPriceSuffix(product) && (
            <span className="promo-card-suffix">{planPriceSuffix(product)}</span>
          )}
        </span>
      </span>
    </Link>
  );
}
