import { storefront } from './storefront';
import type { Product } from '../types';

export const ON_ORDER_LABEL = 'A pedido · 2 a 3 días';

/** No units in the store, but it can be brought from the supplier. */
export const isOnOrder = (product: Product) => Boolean(product.onOrder) && product.stock < 1;

export const onOrderHref = (product: Product) =>
  `${storefront.company.whatsappHref}?text=${encodeURIComponent(
    `Hola, quisiera pedir ${product.name} (SKU ${product.sku}).`,
  )}`;
