import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { setPageMeta, titleForPath } from '../../lib/pageMeta';

/** Updates the tab title, canonical and share tags after every navigation. */
export function RouteMeta() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    if (pathname.startsWith('/producto/')) return; // ProductPage sets the product name
    const page = titleForPath(pathname, search);
    if (page) setPageMeta(page.title, { noindex: page.noindex });
    else setPageMeta('Página no encontrada', { noindex: true });
  }, [pathname, search]);
  return null;
}
