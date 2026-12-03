/** Per-route <title>, canonical URL and share tags. The app is a SPA, so the browser tab, history and share previews
 * read these after each navigation; the server only sends the defaults in app.blade.php. */
const SITE = 'SYSCON';

const titles: [RegExp, string, boolean?][] = [
  [/^\/$/, 'Tecnología, redes y seguridad para tu empresa'],
  [/^\/catalogo/, 'Catálogo de productos'],
  [/^\/categorias/, 'Categorías'],
  [/^\/nosotros/, 'Nosotros'],
  [/^\/contacto/, 'Contacto'],
  [/^\/cotizacion/, 'Cotización por volumen'],
  [/^\/ficon/, 'Internet de fibra óptica con Ficon'],
  [/^\/informacion-de-compra/, 'Información de compra'],
  [/^\/libro-de-reclamaciones/, 'Libro de Reclamaciones'],
  [/^\/trabaja-con-nosotros/, 'Trabaja con nosotros'],
  [/^\/terminos-y-condiciones/, 'Términos y condiciones'],
  [/^\/privacidad/, 'Política de privacidad'],
  [/^\/accesibilidad/, 'Accesibilidad'],
  [/^\/carrito/, 'Carrito', true],
  [/^\/checkout/, 'Finalizar compra', true],
  [/^\/pedido\//, 'Tu pedido', true],
  [/^\/ingresar/, 'Ingresar', true],
  [/^\/registro/, 'Crear cuenta', true],
  [/^\/(recuperar|restablecer)/, 'Recuperar contraseña', true],
  [/^\/cuenta/, 'Mi cuenta', true],
  [/^\/admin/, 'Administración', true],
];

function meta(selector: string, create: () => HTMLElement): HTMLElement {
  let element = document.head.querySelector<HTMLElement>(selector);
  if (!element) {
    element = create();
    document.head.appendChild(element);
  }
  return element;
}

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  meta(`meta[${attr}="${key}"]`, () => {
    const el = document.createElement('meta');
    el.setAttribute(attr, key);
    return el;
  }).setAttribute('content', content);
}

export function setPageMeta(title: string, options: { noindex?: boolean; path?: string } = {}) {
  const full = title === titles[0][1] ? `${SITE} | ${title}` : `${title} | ${SITE}`;
  document.title = full;
  setMeta('property', 'og:title', full);
  setMeta('name', 'twitter:title', full);
  const url = `${window.location.origin}${options.path ?? window.location.pathname}`.replace(
    /(.)\/$/,
    '$1',
  );
  setMeta('property', 'og:url', url);
  (
    meta('link[rel="canonical"]', () => {
      const el = document.createElement('link');
      el.setAttribute('rel', 'canonical');
      return el;
    }) as HTMLLinkElement
  ).href = url;
  setMeta('name', 'robots', options.noindex ? 'noindex, nofollow' : 'index, follow');
}

/** Title for a router path; `undefined` when the page sets its own (product) or is unknown (404). */
export function titleForPath(
  pathname: string,
  search = '',
): { title: string; noindex: boolean } | undefined {
  // The "low price" links of the home open the catalog filtered; the tab says so.
  if (pathname === '/catalogo' && /orden=precio-asc/.test(search) && /disponible=1/.test(search)) {
    return { title: 'Productos disponibles de menor a mayor precio', noindex: true };
  }
  const hit = titles.find(([pattern]) => pattern.test(pathname));
  return hit ? { title: hit[1], noindex: Boolean(hit[2]) } : undefined;
}
