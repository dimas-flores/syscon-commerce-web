import { isOnOrder, isPricePending, onOrderHref, onOrderLabel, productPriceLabel } from '../lib/onOrder';
import { company } from '../components/layout/Header';
import { publicBrand, publicProductCode } from '../lib/productPresentation';
import { setPageMeta } from '../lib/pageMeta';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../services/api';
import { money, useShop } from '../state';
import { useConfirmAdd } from '../components/cart/AddToCartDialog';
import { ProductPhotoViewer } from '../components/product/ProductPhotoViewer';
import { PageSection } from '../components/layout/PageHero';
import { QuantityStepper } from '../components/shared/QuantityStepper';
import { DeliveryPreview } from '../components/product/DeliveryPreview';
import { ProductComparison } from '../components/product/ProductComparison';
import { CartIcon, HeadsetIcon, ReceiptIcon, ShieldIcon, TruckIcon } from '../components/icons';
import {
  lengthVariants,
  relatedProducts,
  productSpecifications,
  productInquiryUrl,
} from '../lib/catalog';
import { isServicePlan, planInquiryUrl } from '../lib/servicePlans';
import { useData, Loading, Empty, ProductCard } from '../ui';
import '../../css/storefront.css';
import { ShoppingBackLink } from '../components/shared/ShoppingBackLink';
import { useQuote } from '../lib/quote';
import '../../css/quote.css';

const perks = [
  { icon: <ReceiptIcon size={18} />, text: 'Boleta o factura electrónica con tu compra' },
];

/** What a Ficon internet plan includes, instead of the delivery details of a product. */
const planPerks = [
  { icon: <ShieldIcon size={18} />, text: 'Servicio de Ficon, nuestra empresa aliada' },
  { icon: <TruckIcon size={18} />, text: 'Instalación coordinada en tu domicilio u oficina' },
  { icon: <HeadsetIcon size={18} />, text: 'Te ayudamos a revisar la cobertura en tu zona' },
];

export function ProductPage() {
  const { id = '' } = useParams();
  const location = useLocation();
  const requestedBack = (location.state as { from?: unknown } | null)?.from;
  const backTo =
    typeof requestedBack === 'string' &&
    /^\/(?:catalogo|carrito|cuenta\/(?:productos|carrito))(?:\?|$)/.test(requestedBack)
      ? requestedBack
      : '/catalogo';
  const { data, loading, error, reload } = useData(() => api.product(id), [id]);
  const catalog = useData(api.products);
  const { cart, add } = useShop();
  const navigate = useNavigate();
  const confirmAdd = useConfirmAdd();
  const [quantity, setQuantity] = useState(1);
  const buyRef = useRef<HTMLDivElement>(null);
  const [showQuickBuy, setShowQuickBuy] = useState(false);
  const quote = useQuote();
  const [quoted, setQuoted] = useState(false);

  useEffect(() => {
    setQuantity(1);
    setQuoted(false);
  }, [id]);

  useEffect(() => {
    if (data?.active) setPageMeta(data.name, { path: `/producto/${data.id}` });
    else if (!loading) setPageMeta('Producto no encontrado', { noindex: true });
  }, [data, loading]);

  const related = useMemo(
    () => (data && catalog.data ? relatedProducts(data, catalog.data) : []),
    [data, catalog.data],
  );

  const lengths = useMemo(
    () => (data && catalog.data ? lengthVariants(data, catalog.data) : []),
    [data, catalog.data],
  );
  const metersLabel = (meters: number) =>
    `${meters.toLocaleString('es-PE')} ${meters === 1 ? 'metro' : 'metros'}`;
  // Cable sold by length: each unit is one presentation (e.g. 305 m), not one metre.
  const currentMeters = lengths.find(({ product }) => product.id === data?.id)?.meters;

  useEffect(() => {
    const target = buyRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setShowQuickBuy(!entry.isIntersecting), {
      threshold: 0.15,
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [data?.id]);
  // The quick-buy bar steps aside at the footer so it never covers the legal links
  // (Libro de Reclamaciones) or the contact details.
  const [footerInView, setFooterInView] = useState(false);
  useEffect(() => {
    const footer = document.querySelector('footer');
    if (!footer || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setFooterInView(entry.isIntersecting));
    observer.observe(footer);
    return () => observer.disconnect();
  }, [data?.id]);

  if (loading)
    return (
      <div className="container page">
        <Loading page />
      </div>
    );
  // A broken or old link is a missing product, not a connection error: no server jargon, no retry.
  const notFound = !data || !data.active || /not be found|no encontrad|no existe/i.test(error);
  if (error || !data || !data.active)
    return (
      <div className="container page">
        <Empty
          title={
            notFound ? 'Este producto ya no está disponible' : 'No pudimos mostrar este producto'
          }
          text={
            notFound
              ? 'Puede que el enlace esté incompleto o que el producto ya no se publique. Busca uno parecido en el catálogo.'
              : 'Hubo un problema de conexión. Revisa tu internet y vuelve a intentarlo.'
          }
          action={
            <div className="empty-actions">
              {!notFound && (
                <button type="button" className="button button-secondary" onClick={reload}>
                  Reintentar
                </button>
              )}
              <Link className="button button-primary" to="/catalogo">
                Ir al catálogo
              </Link>
            </div>
          }
        />
      </div>
    );

  const inCart = cart.find((line) => line.product.id === data.id)?.quantity ?? 0;
  const remaining = Math.max(0, data.stock - inCart);
  const units = Math.min(quantity, Math.max(1, remaining));
  // The bulk-loaded catalogue carries only a placeholder sentence, already said next to the price.
  const description = data.description
    ?.trim()
    .replace(/^Precio referencial, por confirmar\..*$/i, '');
  const specifications = productSpecifications(data.specifications);
  const plan = isServicePlan(data);
  // Licences and keys are delivered digitally (their «Entrega» spec says so): shop pickup and
  // home delivery do not apply. Term and activation are not published yet, so they are asked.
  const digitalDelivery = specifications.find(
    (entry) => /^entrega$/i.test(entry.label ?? '') && /digital/i.test(entry.value ?? ''),
  )?.value;
  const inquiryUrl = plan ? planInquiryUrl(data) : productInquiryUrl(data);
  const addToCart = () => {
    confirmAdd(data, units);
    setQuantity(1);
  };
  const addToQuoteList = () => {
    quote.add(data, remaining > 0 ? units : 1);
    setQuoted(true);
  };
  // Straight to payment with the chosen quantity; checkout asks to sign in first if needed.
  const buyNow = () => {
    add(data, units);
    setQuantity(1);
    navigate('/checkout');
  };

  return (
    <div className="product-view">
      <section className="product-hero">
        <div className="container">
          {backTo.includes('carrito') && (
            <div className="shopping-navigation">
              <ShoppingBackLink to={backTo}>Volver al carrito</ShoppingBackLink>
            </div>
          )}
          <nav className="breadcrumb" aria-label="Ruta de navegación">
            <Link to="/">Inicio</Link> <span aria-hidden="true">/</span>{' '}
            <Link to="/catalogo">Productos</Link>
            {data.category && (
              <>
                {' '}
                <span aria-hidden="true">/</span>{' '}
                <Link to={`/catalogo?categoria=${encodeURIComponent(data.category)}`}>
                  {data.category}
                </Link>
              </>
            )}{' '}
            <span aria-hidden="true">/</span>{' '}
            <span aria-current="page" className="breadcrumb-current" title={data.name}>
              {data.name}
            </span>
          </nav>
          <div className="product-detail">
            <header className="product-detail-heading">
              <p className="product-detail-eyebrow">{data.category}</p>
              <h1>{data.name}</h1>
              <p className="product-detail-sub">
                {/* The code is listed once, in the table below. */}
                {publicBrand(data)}
              </p>
              <a className="product-info-link" href="#product-information">
                Ver características
              </a>
            </header>
            <ProductPhotoViewer key={data.id} product={data} />
            <div className="product-detail-info">
              <div className="product-price-row">
                <p className="product-detail-price">
                  {productPriceLabel(data)}
                  {plan && <small> /mes</small>}
                </p>
                {!plan && (
                  <p
                    className={`product-detail-stock${data.stock < 1 && !isOnOrder(data) ? ' out' : ''}`}
                  >
                    <i aria-hidden="true" />{' '}
                    {isOnOrder(data)
                      ? onOrderLabel(data)
                      : data.stock < 1
                        ? 'No disponible'
                        : 'Disponible'}
                  </p>
                )}
              </div>
              <p className="product-price-note">
                {plan
                  ? 'Precio mensual. El servicio lo brinda Ficon, empresa aliada.'
                  : isPricePending(data)
                    ? 'Consulta el precio y la disponibilidad con un asesor antes de comprar.'
                    : isOnOrder(data)
                      ? 'Precio por unidad, IGV incluido.'
                    : currentMeters
                      ? `Precio por presentación de ${metersLabel(currentMeters)}, IGV incluido. La entrega se elige al finalizar la compra.`
                      : 'Precio por unidad, IGV incluido. La entrega se elige al finalizar la compra.'}
              </p>
              {lengths.length > 0 && (
                <fieldset className="product-lengths">
                  <legend>
                    Presentación del cable: <strong>{metersLabel(currentMeters ?? 0)}</strong>
                  </legend>
                  <div className="product-lengths-options">
                    {lengths.map(({ product, meters }) => (
                      <Link
                        key={product.id}
                        to={`/producto/${product.id}`}
                        replace
                        className={`product-length${product.id === data.id ? ' is-current' : ''}${
                          product.stock < 1 ? ' is-out' : ''
                        }`}
                        aria-current={product.id === data.id ? 'true' : undefined}
                        aria-label={`${metersLabel(meters)}, ${productPriceLabel(product)}${
                          product.stock < 1 ? ', no disponible' : ''
                        }`}
                      >
                        <strong>{meters.toLocaleString('es-PE')} m</strong>
                        <small>{productPriceLabel(product)}</small>
                      </Link>
                    ))}
                  </div>
                  <Link className="product-lengths-other" to={inquiryUrl}>
                    ¿Necesitas otra medida? Cotízala con un asesor
                  </Link>
                </fieldset>
              )}
              {!plan && (isOnOrder(data) || remaining > 0) && (
                <div className="product-buybar">
                  <strong>{productPriceLabel(data)}</strong>
                  {isOnOrder(data) ? (
                    <a
                      className="button button-primary"
                      href={onOrderHref(data)}
                      target="_blank"
                      rel="noopener"
                    >
                      {isPricePending(data) ? 'Cotizar por WhatsApp' : 'Pedir por WhatsApp'}
                    </a>
                  ) : (
                    <button type="button" className="button button-primary" onClick={addToCart}>
                      Agregar al carrito
                    </button>
                  )}
                </div>
              )}
              <div className="product-buy" ref={buyRef}>
                {plan ? (
                  <Link className="flow-button" to={inquiryUrl}>
                    Consultar cobertura
                  </Link>
                ) : isOnOrder(data) ? (
                  <>
                    <p className="notice">
                      {isPricePending(data)
                        ? 'Consulta precio, disponibilidad y plazo con un asesor antes de pagar.'
                        : 'Lo pedimos para ti: llega en 2 a 3 días. El precio es referencial y te lo confirmamos antes de pagar.'}
                    </p>
                    <a
                      className="flow-button"
                      href={onOrderHref(data)}
                      target="_blank"
                      rel="noopener"
                    >
                      {isPricePending(data) ? 'Cotizar por WhatsApp' : 'Pedir por WhatsApp'}
                    </a>
                  </>
                ) : remaining > 0 ? (
                  <>
                    {/* Order: quantity, then "Comprar ahora" and "Agregar al carrito" below it. */}
                    <div className="product-qty">
                      <span className="product-qty-label" aria-hidden="true">
                        Cantidad
                      </span>
                      <QuantityStepper
                        label={
                          currentMeters
                            ? `Cantidad (cada una de ${currentMeters.toLocaleString('es-PE')} m)`
                            : 'Cantidad'
                        }
                        value={units}
                        max={remaining}
                        onChange={setQuantity}
                      />
                    </div>
                    {currentMeters && (
                      <p className="product-length-unit">
                        Cada unidad es una presentación de {metersLabel(currentMeters)}.
                      </p>
                    )}
                    <div className="product-buy-actions">
                      <button type="button" className="flow-button" onClick={buyNow}>
                        Comprar ahora
                      </button>
                      <button
                        type="button"
                        className="flow-button is-soft accent-action"
                        onClick={addToCart}
                      >
                        <CartIcon /> Agregar al carrito
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="notice">
                      {data.stock < 1
                        ? 'Este producto no está disponible por ahora.'
                        : 'Alcanzaste la cantidad máxima disponible para este producto.'}
                    </p>
                    {/* Sold out: the way forward is a similar product in stock or asking for it. */}
                    {data.stock < 1 && (
                      <p className="product-soldout-next">
                        {related.some((item) => item.stock > 0) && (
                          <>
                            <a href="#product-related">Ver alternativas disponibles</a> ·{' '}
                          </>
                        )}
                        <Link to={inquiryUrl}>Consultar cuándo vuelve</Link>
                      </p>
                    )}
                    {inCart > 0 && (
                      <Link className="flow-button" to="/checkout">
                        Ir a pagar
                      </Link>
                    )}
                  </>
                )}
              </div>
              {inCart > 0 && (
                <p className="product-in-cart">
                  Tienes {inCart} {inCart === 1 ? 'unidad' : 'unidades'} en tu carrito.
                </p>
              )}
              {plan ? (
                <ul className="product-perks">
                  {planPerks.map(({ icon, text }) => (
                    <li key={text}>
                      {icon}
                      {text}
                    </li>
                  ))}
                </ul>
              ) : (
                <>
                  {/* Buy is the main action; the volume quote is one visible secondary button. */}
                  {/* Volume quote: a quiet text action under the purchase, not a third big button. */}
                  <p className="product-quote" role="status">
                    {quoted ? (
                      <>
                        <ReceiptIcon size={16} /> Agregado a tu cotización.{' '}
                        <Link to="/cotizacion">
                          Ver mi cotización ({quote.units}{' '}
                          {quote.units === 1 ? 'unidad' : 'unidades'})
                        </Link>
                      </>
                    ) : (
                      <>
                        <ReceiptIcon size={16} /> ¿Compras por volumen?{' '}
                        <button type="button" className="link-button" onClick={addToQuoteList}>
                          Agregar a cotización
                        </button>
                      </>
                    )}
                  </p>
                  <p className="product-ask">
                    ¿Tienes una duda?{' '}
                    <a
                      href={`${company.whatsappHref}?text=${encodeURIComponent(`Hola, quisiera consultar por ${data.name} (código ${publicProductCode(data)}).`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Pregunta por WhatsApp
                    </a>{' '}
                    o <Link to={inquiryUrl}>escríbenos</Link>.
                  </p>
                  {digitalDelivery ? (
                    <section className="product-delivery-preview is-digital" aria-label="Entrega">
                      <h2>Entrega</h2>
                      <p>
                        <strong>{digitalDelivery}.</strong> No necesitas retirarla en tienda ni
                        esperar un envío.
                      </p>
                      <p>
                        Vigencia, número de usuarios o equipos y activación:{' '}
                        <Link to={inquiryUrl}>consúltalos con un asesor</Link> antes de comprar.
                      </p>
                    </section>
                  ) : (
                    <DeliveryPreview />
                  )}
                  <ul className="product-perks">
                    {perks.map(({ icon, text }) => (
                      <li key={text}>
                        {icon}
                        {text}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
      <PageSection id="product-information" title="Características">
        {description && <p className="product-description">{description}</p>}
        {/* One table: the technical rows first, then brand, category and code. */}
        <section aria-label="Características técnicas">
          <table className="product-specifications">
            <caption className="visually-hidden">{data.name}</caption>
            <tbody>
              {specifications.map(({ label, value, text }, index) =>
                label ? (
                  <tr key={index}>
                    <th scope="row">{label}</th>
                    <td>{value}</td>
                  </tr>
                ) : (
                  <tr key={index}>
                    <td colSpan={2}>{text}</td>
                  </tr>
                ),
              )}
              {[
                ['Marca', publicBrand(data) || '—'],
                ['Categoría', data.category || '—'],
                ['Código', publicProductCode(data)],
              ].map(([label, value]) => (
                <tr key={label} className="is-meta">
                  <th scope="row">{label}</th>
                  <td>{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        {!description && !specifications.length && (
          <p className="product-information-empty">
            Las características técnicas todavía no están publicadas.{' '}
            <Link to={inquiryUrl}>Si necesitas un dato técnico, pregúntanos.</Link>
          </p>
        )}
      </PageSection>
      {related.length > 0 && (
        <PageSection
          id="product-related"
          title={data.category ? `Más en ${data.category}` : 'Productos relacionados'}
        >
          <ProductComparison product={data} alternatives={related} />
          <div className="featured-grid">
            {related.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </PageSection>
      )}
      {showQuickBuy && !footerInView && !plan && remaining > 0 && (
        <aside className="product-quick-buy" aria-label="Compra rápida">
          <span>
            <small>Precio por unidad</small>
            <strong>{money(Number(data.price))}</strong>
          </span>
          {/* One action only: the full choice (quantity, buy now) is above. */}
          <button type="button" className="flow-button" onClick={addToCart}>
            <CartIcon /> Agregar al carrito
          </button>
        </aside>
      )}
    </div>
  );
}
