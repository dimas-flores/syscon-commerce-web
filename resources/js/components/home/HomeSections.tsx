import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import arrowIcon from '../../../images/categories/arrow-right.svg';
import b2bIcon from '../../../images/home/b2b-building.svg';
import b2bMailIcon from '../../../images/home/b2b-mail.svg';
import complaintsBookIcon from '../../../images/home/libro-reclamaciones.svg';
import heroBagIcon from '../../../images/home/hero-bag.svg';
import promoArrowIcon from '../../../images/home/arrow-right-dark.svg';
import promoImage from '../../../images/home/promo-security.jpg';
import heroCompanies from '../../../images/photos/hero-empresas.webp';
import heroCompaniesSmall from '../../../images/photos/hero-empresas-800.webp';
import heroNetwork from '../../../images/photos/hero-precios.webp';
import heroFicon from '../../../images/photos/hero-ficon.webp';
import heroFiconSmall from '../../../images/photos/hero-ficon-800.webp';
import ficonLogo from '../../../images/brands/ficon-logo.png';
import heroNetworkSmall from '../../../images/photos/hero-precios-800.webp';
import securityPhotoSmall from '../../../images/photos/videovigilancia-800.webp';
import securityPhoto from '../../../images/photos/videovigilancia.webp';
import { catalogParams, normalize, type CatalogGroup } from '../../lib/catalog';
import { categoryIcon } from '../../lib/categoryIcon';
import type { Product } from '../../types';
import { money } from '../../state';
import { ProductCard, useData } from '../../ui';
import { api } from '../../services/api';
import { deliveryCost } from '../../lib/delivery';
import { onlineGateway } from '../../lib/sales';
import { PromoCard } from './PromoCard';
import { categoryPhoto } from '../../lib/categoryPhoto';
import { ProductImage } from '../ProductImage';
import {
  ArrowRightIcon,
  BoxIcon,
  BuildingIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ReceiptIcon,
  ShieldIcon,
  StoreIcon,
  TruckIcon,
} from '../icons';
import { company } from '../layout/Header';
import '../../../css/storefront.css';

const lowPriceCatalog = `/catalogo?${catalogParams.onlyAvailable}=1&${catalogParams.sort}=precio-asc`;

/** The bag icon is drawn for the light primary button; secondary buttons use light icons only. */
type HeroAction = { to: string; label: string; icon?: string; accent?: boolean };

const heroSlides: {
  tone: string;
  /** Real photo behind the text (Unsplash; see images/photos/CREDITOS.md). */
  photo: string;
  /** 800 px version for phones. */
  photoSmall: string;
  title: string;
  text: string;
  /** Text for when online payment is off, so the hero never promises what checkout lacks. */
  offlineText?: string;
  /** The slide is about paying online: hidden when online payment is off. */
  onlinePaymentOnly?: boolean;
  /** Shown only while the catalog has no products (the business block covers quotes otherwise). */
  emptyOnly?: boolean;
  /** Partner slide: shown only while Ficon plans are published; its side card is the partner. */
  ficon?: boolean;
  primary: HeroAction;
  secondary: HeroAction;
}[] = [
  {
    tone: '',
    photo: securityPhoto,
    photoSmall: securityPhotoSmall,
    title: 'Cámaras de seguridad y redes en Juliaca',
    text: 'Para tu hogar, negocio o empresa: compra equipos o pide asesoría para instalarlos.',
    primary: {
      to: `/catalogo?${new URLSearchParams({ categoria: 'Cámaras IP' })}`,
      label: 'Ver cámaras y precios',
      icon: heroBagIcon,
    },
    // The slide is about cameras for a home or shop: the form opens as an installation request.
    secondary: {
      to: `/contacto?${new URLSearchParams({ proyecto: 'la instalación de cámaras en mi casa o negocio' })}#formulario`,
      label: 'Solicitar cotización',
      accent: true,
    },
  },
  {
    tone: 'is-network',
    photo: heroNetwork,
    photoSmall: heroNetworkSmall,
    title: 'Redes y WiFi para tu casa u oficina',
    text: 'Routers, switches, puntos de acceso y cableado listos para comprar.',
    primary: {
      to: '/catalogo?categoria=Redes',
      label: 'Ver equipos de red',
      icon: heroBagIcon,
    },
    secondary: { to: '/catalogo', label: 'Ver todo el catálogo' },
  },
  // Ficon, the partner company: its fibre plans as published on ficon.pe.
  {
    ficon: true,
    tone: 'is-ficon',
    photo: heroFicon,
    photoSmall: heroFiconSmall,
    title: 'Internet de fibra óptica con Ficon, nuestra empresa aliada',
    text: 'Planes para tu casa y tu empresa, con instalación gratuita y soporte 24/7.',
    primary: { to: '/ficon', label: 'Ver planes de Ficon' },
    secondary: {
      to: `/contacto?${new URLSearchParams({ proyecto: 'internet de fibra óptica con Ficon' })}#formulario`,
      label: 'Consultar cobertura',
    },
  },
  // Only while the catalog is empty: quotes are the one thing the store can offer then.
  {
    emptyOnly: true,
    tone: 'is-business',
    photo: heroCompanies,
    photoSmall: heroCompaniesSmall,
    title: 'Cotiza por volumen para tu empresa',
    text: 'Cámaras, redes y cableado para tus locales o tu flota, con factura electrónica y precio por cantidad.',
    primary: {
      to: `/contacto?${new URLSearchParams({ proyecto: 'una compra corporativa por volumen' })}#formulario`,
      label: 'Solicitar cotización',
      accent: true,
    },
    secondary: { to: '/cotizacion', label: 'Armar mi lista' },
  },
];

/**
 * Whether online payment is on, shared by the hero and the trust strip (one request for both).
 * `undefined` while it loads: the promise stays as in production until the store says otherwise,
 * so a normal visit never sees the slides or the strip change.
 */
let paymentMethodsRequest: ReturnType<typeof api.paymentMethods> | null = null;
function useOnlinePayment() {
  const [state, setState] = useState<{ online: boolean; manual: boolean } | undefined>();
  useEffect(() => {
    let active = true;
    paymentMethodsRequest ??= api.paymentMethods();
    paymentMethodsRequest
      .then((methods) => {
        if (active)
          setState({ online: Boolean(onlineGateway(methods.gateways)), manual: methods.manual });
      })
      .catch(() => {
        paymentMethodsRequest = null;
      });
    return () => {
      active = false;
    };
  }, []);
  return state;
}

/** Time each slide stays visible while the carousel plays on its own. */
const HERO_INTERVAL = 6000;

export function HomeHero({
  products = [],
  empty = false,
  ficonFrom,
}: {
  products?: Product[];
  /** The catalog has no products yet: only promise what exists (quotes and contact). */
  empty?: boolean;
  /** Lowest published Ficon plan price; without it the partner slide is left out. */
  ficonFrom?: number | null;
}) {
  const payment = useOnlinePayment();
  const offline = payment !== undefined && !payment.online;
  const available = offline
    ? heroSlides
        .filter((slide) => !slide.onlinePaymentOnly)
        .map((slide) => ({ ...slide, text: slide.offlineText ?? slide.text }))
    : heroSlides;
  const slides = empty
    ? available
        .filter((slide) => slide.tone === 'is-business')
        .map((slide) => ({
          ...slide,
          secondary: { to: '/contacto', label: 'Contacto' } as HeroAction,
        }))
    : available.filter((slide) => !slide.emptyOnly && !slide.ficon);
  const [rawIndex, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [stopped, setStopped] = useState(false);
  const touchStart = useRef<number | null>(null);
  const total = slides.length;
  // The payment slide can drop out after load: never point past the last slide.
  const index = rawIndex < total ? rawIndex : 0;
  const go = (next: number) => setIndex((next + total) % total);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (paused || stopped || reduced) return;
    const timer = window.setTimeout(() => setIndex((value) => (value + 1) % total), HERO_INTERVAL);
    return () => window.clearTimeout(timer);
  }, [index, paused, stopped, total]);

  return (
    <section
      className="home-carousel"
      aria-roledescription="carrusel"
      aria-label="Destacados"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') go(index - 1);
        if (event.key === 'ArrowRight') go(index + 1);
      }}
      onTouchStart={(event) => (touchStart.current = event.touches[0].clientX)}
      onTouchEnd={(event) => {
        if (touchStart.current === null) return;
        const delta = event.changedTouches[0].clientX - touchStart.current;
        touchStart.current = null;
        if (Math.abs(delta) > 50) go(index + (delta < 0 ? 1 : -1));
      }}
    >
      <div className="home-carousel-track" style={{ transform: `translateX(-${index * 100}%)` }}>
        {slides.map((slide, i) => {
          const product = products[i % Math.max(1, products.length)];
          return (
            <div
              key={slide.title}
              className={`home-hero ${slide.tone}`}
              role="group"
              aria-roledescription="diapositiva"
              aria-label={`${i + 1} de ${total}`}
              aria-hidden={i !== index}
              inert={i !== index}
            >
              <img
                className="home-hero-photo"
                src={slide.photo}
                srcSet={`${slide.photoSmall} 800w, ${slide.photo} 1600w`}
                sizes="100vw"
                alt=""
                loading={i === 0 ? 'eager' : 'lazy'}
                decoding="async"
              />
              <div className="home-hero-copy">
                {i === 0 ? <h1>{slide.title}</h1> : <h2>{slide.title}</h2>}
                <p>{slide.text}</p>
                <div className="home-hero-actions">
                  {[slide.primary, slide.secondary].map((action, n) => (
                    <Link
                      key={action.to}
                      className={`${n === 0 ? 'home-hero-primary' : 'home-hero-secondary'}${action.accent ? ' accent-action' : ''}`}
                      to={action.to}
                    >
                      {action.icon && <img src={action.icon} alt="" />} {action.label}
                    </Link>
                  ))}
                </div>
              </div>
              <div className="home-hero-feature">
                {slide.ficon ? (
                  // Partner card: the official logo and the lowest monthly price from the catalog.
                  <Link className="home-hero-product home-hero-partner" to="/ficon">
                    <span className="home-hero-partner-logo">
                      <img src={ficonLogo} alt="Ficon" width={190} height={55} />
                    </span>
                    <span className="home-feature-details">
                      <span className="home-hero-partner-tag">Empresa aliada</span>
                      <strong>Planes desde</strong>
                      <b>
                        {money(Number(ficonFrom))} <small>/mes</small>
                      </b>
                      <span>Ver planes</span>
                    </span>
                  </Link>
                ) : product ? (
                  <Link className="home-hero-product" to={`/producto/${product.id}`}>
                    <span className="home-feature-media">
                      <ProductImage product={product} loading="eager" />
                    </span>
                    <span className="home-feature-details">
                      <strong>{product.name}</strong>
                      <b>{money(Number(product.price))}</b>
                      <span>Ver producto</span>
                    </span>
                  </Link>
                ) : (
                  <div className="home-feature-placeholder" aria-hidden="true" />
                )}
              </div>
            </div>
          );
        })}
      </div>
      {total > 1 && (
        <button
          type="button"
          className="home-carousel-pause"
          aria-label={stopped ? 'Reanudar el carrusel' : 'Pausar el carrusel'}
          aria-pressed={stopped}
          onClick={() => setStopped((value) => !value)}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
            {stopped ? <path d="M7 4v16l13-8z" /> : <path d="M6 4h4v16H6zM14 4h4v16h-4z" />}
          </svg>
        </button>
      )}
      {total > 1 && (
        <>
          <button
            type="button"
            className="home-carousel-arrow is-prev"
            aria-label="Diapositiva anterior"
            onClick={() => go(index - 1)}
          >
            <ChevronLeftIcon size={22} />
          </button>
          <button
            type="button"
            className="home-carousel-arrow is-next"
            aria-label="Diapositiva siguiente"
            onClick={() => go(index + 1)}
          >
            <ChevronRightIcon size={22} />
          </button>
        </>
      )}
      {total > 1 && (
        <div className="home-carousel-dots">
          {slides.map((slide, i) => (
            <button
              key={slide.title}
              type="button"
              aria-label={`Ir a la diapositiva ${i + 1}`}
              aria-current={i === index}
              onClick={() => go(i)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export function CategoryShowcase({ categories }: { categories: CatalogGroup[] }) {
  return (
    <section className="home-block" aria-labelledby="home-categories">
      <div className="section-head">
        <div className="section-title">
          <h2 id="home-categories">Explora nuestras categorías</h2>
        </div>
        <Link className="section-link" to="/categorias">
          Ver todas <img src={arrowIcon} alt="" />
        </Link>
      </div>
      <ul className="category-showcase">
        {categories.map((category) => (
          <li key={category.name}>
            <Link to={`/catalogo?${catalogParams.category}=${encodeURIComponent(category.name)}`}>
              <span className="category-showcase-icon">
                <img src={categoryIcon(category.name)} alt="" />
              </span>
              <strong>{category.name}</strong>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function FeaturedProducts({
  products,
  availableFrom,
}: {
  products: Product[];
  availableFrom: number | null;
}) {
  return (
    <section className="home-block" aria-labelledby="home-featured">
      <div className="section-head">
        <div className="section-title">
          <h2 id="home-featured">Explora productos y precios</h2>
        </div>
        <Link
          className="section-pill"
          to={availableFrom === null ? '/catalogo' : lowPriceCatalog}
          aria-label={
            availableFrom === null
              ? 'Ver catálogo'
              : `Ver catálogo disponible desde ${money(availableFrom)}, de menor a mayor precio`
          }
        >
          {availableFrom === null ? 'Ver catálogo' : `Catálogo desde ${money(availableFrom)}`}
        </Link>
      </div>
      <div className="featured-grid">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}

export function PromoBanner() {
  return (
    <section className="promo-banner" aria-labelledby="home-promo">
      <div>
        <h2 id="home-promo">Tecnología para tus proyectos</h2>
        <p>
          Equipa a tu empresa con soluciones de ciberseguridad y discos de alta capacidad para
          servidores y backups seguros.
        </p>
        <Link className="promo-banner-cta" to={lowPriceCatalog}>
          Explorar por precio <img src={promoArrowIcon} alt="" />
        </Link>
      </div>
      <img className="promo-banner-image" src={promoImage} alt="" width={320} height={192} />
    </section>
  );
}

export function B2BBanner() {
  return (
    <section className="b2b-banner" aria-labelledby="home-b2b">
      <div className="b2b-banner-copy">
        <span className="b2b-banner-icon">
          <img src={b2bIcon} alt="" />
        </span>
        <div>
          <h2 id="home-b2b">¿Necesitas cotización corporativa por volumen?</h2>
          <p>
            Cuéntanos qué productos y cantidades necesitas. Nuestro equipo te orienta sobre
            disponibilidad, entrega y el comprobante de tu compra.
          </p>
        </div>
      </div>
      <Link className="b2b-banner-cta" to="/contacto">
        <img src={b2bMailIcon} alt="" /> Solicitar cotización
      </Link>
    </section>
  );
}

/** Short line under each category card; the catalog categories are free text. */
const categoryBlurbs: [RegExp, string][] = [
  [/fibra|internet/, 'Planes de Ficon para tu casa y tu empresa.'],
  [/cable/, 'Elige los metros que necesitas para tu instalación.'],
  [/access point|wifi|wi-fi/, 'Wi-Fi estable para oficinas y hogares.'],
  [/conect|adaptador/, 'Adaptadores y tarjetas para conectar tus equipos.'],
  [/accesorio/, 'Conectores, patch panels y todo para tu cableado.'],
  [/videovigilancia/, 'Grabadores, cámaras analógicas y accesorios.'],
  [/camara|vigilan|segur/, 'Videovigilancia para tu casa o negocio.'],
  [/periferic/, 'Teclados, mouse y accesorios para tu escritorio.'],
  [/memoria|ram/, 'Más velocidad para tu computadora.'],
  [/control de acceso/, 'Cerraduras, lectores biométricos y videoporteros.'],
  [/rack/, 'Orden y protección para tus equipos de red.'],
  [/router/, 'Conexión a internet rápida y segura.'],
  [/switch/, 'Más puertos para crecer tu red.'],
  [/^redes?$|networking/, 'Routers, switches y puntos de acceso para tu red.'],
  [/componente/, 'Memorias, tarjetas y piezas para tu equipo.'],
  [/almacen|disco|ssd/, 'Discos SSD para guardar y respaldar tus datos.'],
  [/energ|ups/, 'Protege tus equipos ante cortes de luz.'],
  [/comput|laptop/, 'Equipos para trabajar y estudiar.'],
  [/software|licenc/, 'Windows, Office y Microsoft 365 originales.'],
  [/antivirus/, 'Protege tus equipos de virus y ransomware.'],
];

const categoryBlurb = (name: string) =>
  categoryBlurbs.find(([pattern]) => pattern.test(normalize(name)))?.[1] ??
  `Productos de ${name.toLowerCase()} para retiro en tienda.`;

/**
 * Category cards laid over the bottom of the hero banner (Mercado Libre style), in a row
 * that scrolls sideways with the arrows, by touch or with the keyboard.
 */
/** A row that scrolls sideways: whether each end is reached, and a step towards either side. */
function useRail(items: number) {
  const rail = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const update = () => {
    const el = rail.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft <= 4,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
    });
  };
  useEffect(() => {
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [items]);
  const move = (direction: 1 | -1) =>
    rail.current?.scrollBy({
      left: direction * rail.current.clientWidth * 0.8,
      behavior: 'smooth',
    });
  return { rail, edges, update, move, scrolls: !(edges.start && edges.end) };
}

/** Fiber internet plans have their own Ficon banner on the home page, so no card here. */
const hiddenInRail = /fibra|internet/;

export function CategoryCarousel({ categories: all }: { categories: CatalogGroup[] }) {
  const categories = all.filter((category) => !hiddenInRail.test(normalize(category.name)));
  const { rail, edges, update, move, scrolls } = useRail(categories.length);

  return (
    <section className="home-category-rail" aria-labelledby="home-categories">
      <h2 id="home-categories" className="visually-hidden">
        Nuestras categorías
      </h2>
      <ul ref={rail} onScroll={update}>
        {categories.map((category) => (
          <li key={category.name}>
            <Link to={`/catalogo?${catalogParams.category}=${encodeURIComponent(category.name)}`}>
              <strong>{category.name}</strong>
              {categoryPhoto(category.name) ? (
                <span className="home-category-rail-photo">
                  <img src={categoryPhoto(category.name)!} alt="" loading="lazy" decoding="async" />
                </span>
              ) : (
                <span className="home-category-rail-icon">
                  <img src={categoryIcon(category.name)} alt="" />
                </span>
              )}
              <p>{categoryBlurb(category.name)}</p>
              <span className="home-category-rail-cta">Ver productos</span>
            </Link>
          </li>
        ))}
        {/* Only in a row that scrolls: when every card fits, the heading link already says it. */}
        {scrolls && (
          <li className="home-rail-more">
            <Link to="/categorias">
              <strong>Ver todas las categorías</strong>
              <span className="home-rail-more-icon" aria-hidden="true">
                <ArrowRightIcon size={22} />
              </span>
            </Link>
          </li>
        )}
      </ul>
      {/* At the end the next arrow goes away and the last card, "Ver todas las categorías", sits
          there: a second click on the same spot opens the full list instead of a random category. */}
      {!edges.start && (
        <button
          type="button"
          className="home-category-rail-arrow is-prev"
          aria-label="Ver categorías anteriores"
          onClick={() => move(-1)}
        >
          <ChevronLeftIcon size={22} />
        </button>
      )}
      {!edges.end && (
        <button
          type="button"
          className="home-category-rail-arrow is-next"
          aria-label="Ver más categorías"
          onClick={() => move(1)}
        >
          <ChevronRightIcon size={22} />
        </button>
      )}
    </section>
  );
}

/** A sideways carousel of promotional product cards with a heading and a "see all" link. */
export function ProductRail({
  id,
  title,
  products,
  link,
  linkLabel,
  noun,
}: {
  id: string;
  title: string;
  products: Product[];
  link: string;
  linkLabel: string;
  /** Plural used by the arrow buttons: "Ver más {noun}". */
  noun: string;
}) {
  const { rail, edges, update, move, scrolls } = useRail(products.length);
  return (
    // Up to three products fill the width as a grid instead of leaving an empty fourth slot.
    <section
      className={`home-block home-product-rail${products.length <= 3 ? ' is-grid' : ''}`}
      aria-labelledby={id}
    >
      <div className="section-head">
        <div className="section-title">
          <h2 id={id}>{title}</h2>
        </div>
        <Link className="section-link" to={link}>
          {linkLabel} <img src={arrowIcon} alt="" />
        </Link>
      </div>
      <div className="home-product-rail-frame">
        <ul ref={rail} onScroll={update}>
          {products.map((product) => (
            <li key={product.id}>
              <PromoCard product={product} />
            </li>
          ))}
          {scrolls && (
            <li className="home-rail-more">
              <Link to={link}>
                <strong>{linkLabel}</strong>
                <span className="home-rail-more-icon" aria-hidden="true">
                  <ArrowRightIcon size={22} />
                </span>
              </Link>
            </li>
          )}
        </ul>
        {!edges.start && (
          <button
            type="button"
            className="home-category-rail-arrow is-prev"
            aria-label={`Ver ${noun} anteriores`}
            onClick={() => move(-1)}
          >
            <ChevronLeftIcon size={22} />
          </button>
        )}
        {!edges.end && (
          <button
            type="button"
            className="home-category-rail-arrow is-next"
            aria-label={`Ver más ${noun}`}
            onClick={() => move(1)}
          >
            <ChevronRightIcon size={22} />
          </button>
        )}
      </div>
    </section>
  );
}

/** Every security camera of the catalog in a sideways carousel of product cards. */
export function CameraCarousel({ products, category }: { products: Product[]; category: string }) {
  return (
    <ProductRail
      id="home-cameras"
      title="Cámaras de seguridad para tu hogar y negocio"
      products={products}
      link={`/catalogo?${catalogParams.category}=${encodeURIComponent(category)}`}
      linkLabel="Ver todas las cámaras"
      noun="cámaras"
    />
  );
}

const securitySectors = [
  {
    icon: <TruckIcon size={22} />,
    title: 'Transporte y flotas',
    text: 'Cámaras en buses, terminales, cocheras y zonas de carga.',
  },
  {
    icon: <BoxIcon size={22} />,
    title: 'Almacenes y logística',
    text: 'Control de ingresos, despachos y perímetro las 24 horas.',
  },
  {
    icon: <StoreIcon size={22} />,
    title: 'Comercios y cadenas',
    text: 'Cajas, pasillos y varias sedes vistas desde un solo lugar.',
  },
  {
    icon: <BuildingIcon size={22} />,
    title: 'Oficinas e instituciones',
    text: 'Accesos, estacionamientos y áreas comunes protegidas.',
  },
];

const securitySteps = [
  'Visita técnica y diseño del sistema según tus locales o vehículos.',
  'Cámaras, grabadores, discos y cableado en una sola cotización.',
  'Precio por volumen, factura electrónica y soporte después de la instalación.',
];

/** Corporate video surveillance: many cameras for companies such as transport fleets. */
export function BusinessSecurity() {
  const quote = `/contacto?${new URLSearchParams({
    proyecto: 'un sistema de videovigilancia para mi casa o negocio',
  })}#formulario`;
  return (
    <section className="business-security" aria-labelledby="home-business-security">
      <div className="business-security-intro">
        <div>
          <h2 id="home-business-security">Videovigilancia para hogares, negocios y empresas</h2>
          <p>De una cámara para tu casa a varias sedes: armamos el sistema completo.</p>
          <ul className="business-security-steps">
            {securitySteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ul>
          <div className="business-security-actions">
            <Link className="business-security-primary" to={quote}>
              Solicitar cotización <img src={promoArrowIcon} alt="" />
            </Link>
          </div>
        </div>
        <figure className="business-security-photo">
          <img
            src={securityPhoto}
            alt="Cámaras de seguridad tipo bullet instaladas en la pared de un local"
            loading="lazy"
            decoding="async"
          />
        </figure>
      </div>
    </section>
  );
}

/**
 * Who the camera projects are for. It used to close the home block; it now lives on «Nosotros»
 * so the home keeps one title, one text, the concrete benefits and one action.
 */
export function SecuritySectors() {
  return (
    <ul className="business-security-sectors">
      {securitySectors.map((sector) => (
        <li key={sector.title}>
          <span>{sector.icon}</span>
          <strong>{sector.title}</strong>
          <p>{sector.text}</p>
        </li>
      ))}
    </ul>
  );
}

/** Mercado Pago's own guide to paying online, opened in a new tab. */
const MERCADO_PAGO_GUIDE = 'https://www.mercadopago.com.pe/c/pagar-online-con-mercadopago';

/** Closing strip of the home page: how to pay and how the order arrives. */
export function StoreBenefits() {
  // What is promised here is read from the same options the checkout uses, so the home never
  // contradicts /informacion-de-compra or the product page.
  const delivery = useData(api.deliveryOptions);
  const methods = useData(api.paymentMethods);
  const canShip =
    Boolean(delivery.data?.delivery.enabled) && deliveryCost('DELIVERY', delivery.data) !== null;
  const gateway = onlineGateway(methods.data?.gateways);
  const manual = Boolean(methods.data?.manual);
  const paymentTitle = gateway
    ? manual
      ? 'Pago en línea o por transferencia'
      : 'Pago en línea'
    : manual
      ? 'Transferencia bancaria'
      : 'Medios de pago';
  const paymentText = gateway
    ? `Paga en línea con ${gateway.name}, sin compartir los datos de tu tarjeta con la tienda.${manual ? ' También puedes pagar por transferencia bancaria.' : ''}`
    : manual
      ? 'Registra tu pedido y paga por transferencia bancaria.'
      : 'Consulta con SYSCON los medios de pago disponibles.';
  return (
    <section className="store-benefits" aria-label="Pagos y entregas">
      <div>
        <svg viewBox="0 0 64 48" aria-hidden="true">
          <rect
            x="2"
            y="2"
            width="60"
            height="44"
            rx="5"
            fill="none"
            stroke="#434751"
            strokeWidth="2.5"
          />
          <circle cx="12" cy="12" r="4" fill="#00a8ee" />
          <circle cx="17" cy="12" r="4" fill="none" stroke="#434751" strokeWidth="2" />
          <path
            d="M10 24h8M22 24h8M34 24h8M46 24h8M10 34h12M10 38h8"
            stroke="#434751"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <rect x="44" y="32" width="12" height="8" rx="2" fill="#00a8ee" />
        </svg>
        <h2>{paymentTitle}</h2>
        <p>{paymentText}</p>
        {gateway && (
          <a href={MERCADO_PAGO_GUIDE} target="_blank" rel="noopener noreferrer">
            Cómo funciona el pago en línea
            <span className="visually-hidden"> (se abre en una pestaña nueva)</span>
          </a>
        )}
      </div>
      <div>
        <svg viewBox="0 0 64 48" aria-hidden="true">
          <rect
            x="6"
            y="8"
            width="52"
            height="38"
            rx="3"
            fill="none"
            stroke="#434751"
            strokeWidth="2.5"
          />
          <path
            d="M4 8h56v6H4z"
            fill="none"
            stroke="#434751"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <rect x="28" y="2" width="8" height="18" fill="#00a8ee" />
          <rect
            x="14"
            y="28"
            width="22"
            height="12"
            rx="2"
            fill="none"
            stroke="#434751"
            strokeWidth="2"
          />
          <path
            d="M18 34h4M25 32h8M25 36h6"
            stroke="#434751"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
        <h2>{canShip ? 'Retiro en tienda y envío a domicilio' : 'Retiro en tienda'}</h2>
        <p>
          Recoge tu pedido gratis en nuestra tienda de {company.city.split(',')[0]}, con cita
          previa: coordina el día y la hora con un asesor.{' '}
          {canShip ? 'El costo del envío lo ves antes de pagar.' : ''}
        </p>
      </div>
      <Link className="store-benefits-complaints" to="/libro-de-reclamaciones">
        <img src={complaintsBookIcon} alt="Libro de Reclamaciones" width={120} height={72} />
      </Link>
    </section>
  );
}

/** Lo que la tienda cumple hoy, dicho junto al hero para quien todavía no la conoce. */
const trustItems = [
  {
    icon: <StoreIcon size={22} />,
    title: 'Retiro gratis en tienda',
    text: 'En Juliaca',
  },
  {
    icon: <ReceiptIcon size={22} />,
    title: 'Boleta o factura electrónica',
    text: 'Emitida a tu nombre o RUC',
  },
  {
    icon: <ShieldIcon size={22} />,
    title: 'Productos y licencias originales',
    text: 'De las marcas que vendemos',
  },
];

export function TrustStrip() {
  // Payment is explained once on the home, in StoreBenefits (and in the footer).
  const items = trustItems;
  return (
    <ul className="home-trust" aria-label="Por qué comprar en SYSCON">
      {items.map((item) => (
        <li key={item.title}>
          <span className="home-trust-icon" aria-hidden="true">
            {item.icon}
          </span>
          <span>
            <strong>{item.title}</strong>
            <small>{item.text}</small>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Marcas reales del catálogo, en texto: no se usan logos sin permiso de cada marca. */
export function BrandStrip({ brands }: { brands: string[] }) {
  if (brands.length < 3) return null;
  return (
    <section className="home-brands" aria-labelledby="home-brands">
      <h2 id="home-brands">Marcas que vendemos</h2>
      {/* A continuous ribbon: the list runs twice so the loop has no seam. The copy is hidden
          from screen readers and the keyboard; hovering or focusing a brand pauses it. */}
      <div className="home-brands-marquee">
        <div className="home-brands-track">
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1 || undefined}>
              {brands.map((brand) => (
                <li key={brand}>
                  <Link
                    to={`/catalogo?${new URLSearchParams({ marca: brand })}`}
                    tabIndex={copy === 1 ? -1 : undefined}
                  >
                    {brand}
                  </Link>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}
