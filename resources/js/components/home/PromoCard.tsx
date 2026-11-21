import { Link } from 'react-router-dom';
import { ProductImage } from '../ProductImage';
import { isServicePlan, planPriceSuffix } from '../../lib/servicePlans';
import { isOnOrder, onOrderLabel, productPriceLabel } from '../../lib/onOrder';
import type { Product } from '../../types';

/**
 * Home-page showcase card: it only promotes the product (picture, name, price). The whole
 * card opens the product page, which is where "Comprar ahora" and "Agregar al carrito" live.
 */
export function PromoCard({ product }: { product: Product }) {
  const onOrder = isOnOrder(product);
  const available = product.stock > 0 || onOrder;
  const plan = isServicePlan(product);
  return (
    <Link
      to={`/producto/${product.id}`}
      className={`promo-card${available ? '' : ' is-out'}`}
      aria-label={`${product.name}, ${productPriceLabel(product)}${onOrder ? `, ${onOrderLabel(product)}` : available ? '' : ', no disponible'}. Ver producto`}
    >
      <span className="promo-card-media">
        <ProductImage product={product} />
        {!available && <span className="promo-card-badge">No disponible</span>}
        {onOrder && <span className="promo-card-badge is-on-order">{onOrderLabel(product)}</span>}
      </span>
      <span className="promo-card-body">
        <span className="promo-card-title">{product.name}</span>
        {!plan && <span className="promo-card-sku">SKU {product.sku}</span>}
        <span className="promo-card-price" aria-hidden="true">
          {productPriceLabel(product)}
          {plan && planPriceSuffix(product) && (
            <span className="promo-card-suffix">{planPriceSuffix(product)}</span>
          )}
        </span>
      </span>
    </Link>
  );
}
