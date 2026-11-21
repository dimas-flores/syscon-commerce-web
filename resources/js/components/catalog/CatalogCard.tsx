import { isOnOrder, onOrderLabel, productPriceLabel } from '../../lib/onOrder';
import { useQuote } from '../../lib/quote';
import { useState } from 'react';
import { EyeIcon } from '../icons';
import { ProductQuickView } from './ProductQuickView';
import { publicBrand, productHighlights } from '../../lib/productPresentation';
import { Link, useLocation } from 'react-router-dom';
import cartIcon from '../../../images/catalog/cart.svg';
import { useShop } from '../../state';
import { useConfirmAdd } from '../cart/AddToCartDialog';
import type { Product } from '../../types';
import { ProductImage } from '../ProductImage';
import { cableLength } from '../../lib/catalog';
import { isServicePlan, planInquiryUrl, planPriceSuffix } from '../../lib/servicePlans';
import '../../../css/products.css';

/** Product card of Figma "Client / Productos" (3-column catalog grid). */
export function CatalogCard({ product }: { product: Product }) {
  const add = useConfirmAdd();
  const quote = useQuote();
  const listed = quote.lines.some((line) => line.id === product.id);
  const [quickView, setQuickView] = useState(false);
  const { cart } = useShop();
  const inCart = cart.find((line) => line.product.id === product.id)?.quantity ?? 0;
  const url = `/producto/${product.id}`;
  const location = useLocation();
  const returnState = { from: location.pathname + location.search };
  const onOrder = isOnOrder(product);
  const out = product.stock < 1 && !onOrder;
  const origin = publicBrand(product) || product.category;
  const highlights = productHighlights(product);
  const length = cableLength(product);
  const secondary = product.imageUrls?.find((image) => image !== product.imageUrl);
  return (
    <article className={`catalog-card${out ? ' is-out' : ''}`}>
      <Link
        to={url}
        state={returnState}
        className="catalog-card-media"
        tabIndex={-1}
        aria-hidden="true"
      >
        <ProductImage product={product} />
        {secondary && (
          <img
            className="catalog-secondary-photo"
            src={secondary}
            alt=""
            loading="lazy"
            onError={(event) => {
              event.currentTarget.hidden = true;
            }}
          />
        )}
        {length && <span className="product-length-label">{length}</span>}
        {/* Bottom-left of the photo: the card does not grow and it clears the length label (top)
            and the quick-view eye. The photo link is aria-hidden, so the price repeats it below. */}
        {inCart > 0 && (
          <span className="catalog-card-incart">
            <span aria-hidden="true">✓</span> {inCart} en tu carrito
          </span>
        )}
      </Link>
      <button
        type="button"
        className="catalog-quick-trigger"
        onClick={() => setQuickView(true)}
        aria-label={`Vista rápida de ${product.name}`}
        title="Vista rápida"
      >
        <EyeIcon size={19} />
      </button>
      {quickView && <ProductQuickView product={product} onClose={() => setQuickView(false)} />}
      <div className="catalog-card-meta">
        <span className="catalog-card-origin" title={origin ?? undefined}>
          {origin}
        </span>
        <span
          className={`catalog-card-chip${isServicePlan(product) ? '' : out ? ' is-out' : ' is-in'}`}
        >
          {isServicePlan(product)
            ? 'Según cobertura'
            : onOrder
              ? onOrderLabel(product)
              : out
                ? 'No disponible'
                : 'Disponible'}
        </span>
      </div>
      <Link className="catalog-card-title" to={url} state={returnState} title={product.name}>
        {product.name}
      </Link>
      {!isServicePlan(product) && <span className="catalog-card-sku">SKU {product.sku}</span>}
      {highlights.length > 0 && (
        <ul className="catalog-card-highlights">
          {highlights.map((text) => (
            <li key={text} title={text}>
              {text}
            </li>
          ))}
        </ul>
      )}
      <div className="catalog-card-foot">
        <strong
          className={`catalog-card-price${productPriceLabel(product).length > 11 ? ' is-long' : ''}`}
        >
          {productPriceLabel(product)}
          {planPriceSuffix(product) && <small>{planPriceSuffix(product)}</small>}
        </strong>
        {isServicePlan(product) && (
          <Link className="catalog-card-plan-note" to={planInquiryUrl(product)}>
            Velocidad y cobertura: consúltalas con nosotros
          </Link>
        )}
        {inCart > 0 && <span className="visually-hidden">Tienes {inCart} en tu carrito.</span>}
        <div className="catalog-card-actions">
          <Link className="catalog-card-view" to={url}>
            Ver detalle
          </Link>
          {isServicePlan(product) ? (
            <Link className="catalog-card-add" to={planInquiryUrl(product)}>
              Consultar
            </Link>
          ) : onOrder ? (
            // Several on-order products travel in one message from the list page.
            listed ? (
              <Link className="catalog-card-add" to="/cotizacion">
                ✓ En cotización
              </Link>
            ) : (
              <button type="button" className="catalog-card-add" onClick={() => quote.add(product)}>
                {Number(product.price) === 0 ? 'Cotizar' : 'Pedir'}
                <span className="visually-hidden"> {product.name}: agregar a tu cotización</span>
              </button>
            )
          ) : (
            <button
              type="button"
              className="catalog-card-add"
              onClick={() => add(product)}
              disabled={out}
              aria-label={
                out ? `${product.name}: no disponible` : `Agregar ${product.name} al carrito`
              }
            >
              {!out && <img src={cartIcon} alt="" />} {out ? 'No disponible' : 'Agregar'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
