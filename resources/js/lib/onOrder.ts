import { storefront } from './storefront';
import { money } from '../state';
import type { Product } from '../types';

export const ON_ORDER_LABEL = 'A pedido · 2 a 3 días';

/** No units in the store, but it can be brought from the supplier. */
export const isOnOrder = (product: Product) => Boolean(product.onOrder) && product.stock < 1;

/** A zero stored price means the supplier did not provide a public price. */
export const isPricePending = (product: Product) => isOnOrder(product) && Number(product.price) === 0;

export const productPriceLabel = (product: Product) =>
  isPricePending(product) ? 'Consultar precio' : money(Number(product.price));

export const onOrderLabel = (product: Product) =>
  isPricePending(product) ? 'A pedido · plazo por confirmar' : ON_ORDER_LABEL;

export const onOrderHref = (product: Product) =>
  `${storefront.company.whatsappHref}?text=${encodeURIComponent(
    `Hola, quisiera ${isPricePending(product) ? 'cotizar' : 'pedir'} ${product.name} (SKU ${product.sku}).`,
  )}`;
