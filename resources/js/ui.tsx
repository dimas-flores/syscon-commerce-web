import { CatalogCard } from './components/catalog/CatalogCard';
import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useShop } from './state';
import type { Product } from './types';
import { Footer } from './components/layout/Footer';
import { Header } from './components/layout/Header';
import { PageMain } from './components/layout/PageMain';
import { WhatsappButton } from './components/layout/WhatsappButton';
import { BoxIcon } from './components/icons';

export function useData<T>(
  load: () => Promise<T>,
  deps: unknown[] = [],
  options: { keepPreviousData?: boolean } = {},
) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let live = true;
    setLoading(true);
    setError('');
    load()
      .then((value) => {
        if (live) setData(value);
      })
      .catch((e) => {
        if (live) setError(e.message);
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [...deps, retry]);
  return {
    data,
    error,
    loading: loading && (!options.keepPreviousData || data === null),
    refreshing: loading && Boolean(options.keepPreviousData) && data !== null,
    reload: () => setRetry((n) => n + 1),
  };
}
export function ErrorBox({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div className="notice error" role="alert">
      {message}{' '}
      {retry && (
        <button type="button" className="link-button" onClick={retry}>
          Reintentar
        </button>
      )}
    </div>
  );
}
/**
 * Loading state. `page` fills the screen so the footer does not show and then get pushed down;
 * `cards` draws product-card shapes for pages that list products. Without either it is a compact
 * placeholder for a panel or a section inside a page.
 */
export function Loading({ page = false, cards = false }: { page?: boolean; cards?: boolean }) {
  return (
    <div className={`loading${page ? ' is-page' : ''}`} role="status">
      <span className="visually-hidden">Cargando…</span>
      {cards ? (
        <div className="loading-skeleton" aria-hidden="true">
          {[0, 1, 2, 3].map((card) => (
            <i key={card}>
              <b />
              <s />
              <s />
              <u />
            </i>
          ))}
        </div>
      ) : (
        <div className="loading-lines" aria-hidden="true">
          <s />
          <s />
          <s />
        </div>
      )}
    </div>
  );
}
/** Pages whose first view is a list of products: their placeholder is a row of cards. */
const cardPages = /^\/($|catalogo|categorias|producto|ficon|cuenta\/productos)/;
/** Pages whose first view is a form: their placeholder is a form, not catalog cards. */
const formPages =
  /^\/(ingresar|registro|recuperar|restablecer|checkout|contacto|libro-de-reclamaciones|trabaja-con-nosotros)/;

/** Placeholder while a page's code arrives, shaped like the page being opened. */
export function RouteLoading() {
  const { pathname } = useLocation();
  if (formPages.test(pathname))
    return (
      <div className="loading is-page" role="status">
        <span className="visually-hidden">Cargando…</span>
        <div className="loading-form" aria-hidden="true">
          <s className="is-title" />
          {[0, 1, 2].map((field) => (
            <span key={field}>
              <s className="is-label" />
              <s className="is-input" />
            </span>
          ))}
          <s className="is-button" />
        </div>
      </div>
    );
  return <Loading page cards={cardPages.test(pathname)} />;
}

export function Empty({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty-mark" aria-hidden="true">
        <BoxIcon size={28} />
      </div>
      <h2>{title}</h2>
      <p>{text}</p>
      {action}
    </div>
  );
}
/**
 * Product card from the Figma home: image with availability, category, name, price and the
 * "Ver producto" / "Agregar" actions. `compact` is the smaller variant of the catalog grid.
 */
export function ProductCard({ product }: { product: Product; compact?: boolean }) {
  return <CatalogCard product={product} />;
}
export function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <Header />
      <PageMain className="store-main">{children}</PageMain>
      <Footer />
      <WhatsappButton />
    </>
  );
}
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loadingUser } = useShop();
  const location = useLocation();
  if (loadingUser)
    return (
      <div className="container page">
        <Loading page />
      </div>
    );
  return user ? (
    children
  ) : (
    <Navigate
      to="/ingresar"
      replace
      state={{
        from: location.pathname + location.search,
        cartPath: (location.state as { cartPath?: unknown } | null)?.cartPath,
      }}
    />
  );
}
