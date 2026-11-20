import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import cartIcon from '../../../images/header/cart.svg';
import logo from '../../../images/header/logo-grupo-syscon.jpg';
import wordmark from '../../../images/header/logo-syscon-palabra.png';
import searchIcon from '../../../images/header/search.svg';
import { cartTotal } from '../../lib/cart';
import { catalogSearchQuery } from '../../lib/catalog';
import { canUseBackoffice, initials } from '../../lib/auth';
import { AccountMenu, fullName, GuestAccountMenu } from './AccountMenu';
import { money, useShop } from '../../state';
import { CloseIcon, MenuIcon, ReceiptIcon } from '../icons';
import { useQuote } from '../../lib/quote';
import { CategoryMenu } from './CategoryMenu';
import { storefront } from '../../lib/storefront';

/** Company contact data shown in the footer and the contact page; verified status lives in storefront. */
export const company = storefront.company;

/**
 * The SYSCON logo linking home. `clear` is the version for the brand-blue header: the
 * SYSCON wordmark as an image and its small lines as real text, so they stay legible.
 */
export function Brand({ clear = false }: { clear?: boolean }) {
  return (
    <Link
      to="/"
      className={`brand${clear ? ' is-clear' : ''}`}
      aria-label="Grupo Tecnología Informática SYSCON, ir al inicio"
      title="Ir al inicio"
    >
      {clear ? (
        <span className="brand-lockup" aria-hidden="true">
          <small className="brand-lockup-top">GRUPO</small>
          <img src={wordmark} alt="" width={200} height={40} />
          <small className="brand-lockup-bottom">
            TECNOLOGÍA <b>INFORMÁTICA</b>
          </small>
        </span>
      ) : (
        <img className="brand-image" src={logo} alt="" width={158} height={44} />
      )}
    </Link>
  );
}

const mainLinks = [
  { to: '/', label: 'Inicio' },
  { to: '/catalogo', label: 'Productos' },
  { to: '/categorias', label: 'Categorías' },
  { to: '/nosotros', label: 'Nosotros' },
  { to: '/contacto', label: 'Contacto' },
];

/** Shrinks at 60px, grows back under 20px: the gap keeps it from flickering near one value. */
const COMPACT_AT = 60;
const EXPAND_UNDER = 20;
/** Longest header transition (CSS 250ms) plus margin. */
const SETTLE_MS = 400;
/** Scroll up this much while compact and the navigation row comes back; down as much, it folds. */
const REVEAL_AFTER = 24;

/**
 * Compact header while the page is scrolled. The header is sticky and takes room in the page, so
 * when it shrinks it gets a bottom margin of the same amount: the content under it never moves,
 * and since the page height does not change either, the scroll position cannot bounce across the
 * threshold. A ResizeObserver keeps that margin exact on every frame of the transition, and
 * publishes the current height in --store-header-h for other sticky parts (catalog filters).
 */
function useCompactHeader() {
  const ref = useRef<HTMLElement>(null);
  const [on, setOn] = useState(false);
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    const header = ref.current;
    if (!header) return;
    let compact = false;
    let full = header.offsetHeight;
    let settleUntil = 0;
    let frame = 0;
    let lastY = window.scrollY;
    let travel = 0;
    let shown = false;
    const reveal = (value: boolean) => {
      if (value === shown) return;
      shown = value;
      setRevealed(value);
    };
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const step = y - lastY;
      lastY = y;
      // Distance moved in the current direction; it restarts when the direction changes.
      travel = Math.sign(step) === Math.sign(travel) ? travel + step : step;
      const next = compact ? y >= EXPAND_UNDER : y > COMPACT_AT;
      if (next !== compact) {
        if (next) full = header.offsetHeight;
        else settleUntil = performance.now() + SETTLE_MS;
        compact = next;
        setOn(next);
      }
      // Scrolling up is how people look for the menu: the navigation row returns; down, it folds.
      if (!compact) reveal(false);
      else if (travel <= -REVEAL_AFTER) reveal(true);
      else if (travel >= REVEAL_AFTER) reveal(false);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(() => {
      const height = header.offsetHeight;
      if (compact || performance.now() < settleUntil) {
        header.style.marginBottom = `${Math.max(0, full - height)}px`;
      } else {
        // At rest and expanded: this is the real full height (it changes with the width or the menu).
        full = height;
        header.style.marginBottom = '';
      }
      document.documentElement.style.setProperty('--store-header-h', `${height}px`);
    });
    observer.observe(header);
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
      header.style.marginBottom = '';
    };
  }, []);
  return { ref, on, revealed };
}

export function Header() {
  const { user, cart, count, logout } = useShop();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const quote = useQuote();
  const staff = canUseBackoffice(user);
  const compact = useCompactHeader();
  // The cart count gives a small jump when it goes up (not on load, not when it goes down).
  const lastCount = useRef(count);
  const [bump, setBump] = useState(0);
  useEffect(() => {
    if (count > lastCount.current) setBump((value) => value + 1);
    lastCount.current = count;
  }, [count]);

  useEffect(() => {
    setOpen(false);
    if (location.pathname === '/catalogo')
      setQuery(new URLSearchParams(location.search).get('q') ?? '');
  }, [location.pathname, location.search, location.hash]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const search = (event: FormEvent) => {
    event.preventDefault();
    navigate({
      pathname: '/catalogo',
      search: catalogSearchQuery(location.pathname === '/catalogo' ? location.search : '', query),
    });
  };
  // Leave at once for the home page (a protected page would otherwise jump to the sign-in
  // form), then close the session.
  const signOut = async () => {
    setOpen(false);
    navigate('/', { replace: true });
    window.scrollTo({ top: 0 });
    await logout();
  };

  return (
    <header
      ref={compact.ref}
      className={`store-header${compact.on && !open ? ' is-compact' : ''}${compact.revealed ? ' is-revealed' : ''}`}
    >
      <div className="store-mainbar">
        <div className="container store-mainbar-row">
          <Brand />
          <form className="store-search" role="search" onSubmit={search}>
            <img src={searchIcon} alt="" />
            <label className="visually-hidden" htmlFor="store-search-input">
              Buscar productos
            </label>
            <input
              id="store-search-input"
              type="search"
              enterKeyHint="search"
              autoCapitalize="none"
              placeholder="Buscar productos o marcas…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <button type="submit" aria-label="Buscar productos">
              Buscar
            </button>
          </form>
          <div className="store-actions">
            <nav className="store-account" aria-label="Cuenta">
              {user ? (
                <>
                  <AccountMenu user={user} onSignOut={() => void signOut()} />
                  <Link to="/cuenta/pedidos">Mis pedidos</Link>
                </>
              ) : (
                <GuestAccountMenu />
              )}
            </nav>
            {/* Always reachable while the quote list has products, next to the cart. */}
            {quote.units > 0 && (
              <Link
                to="/cotizacion"
                className="store-quote"
                aria-label={`Cotización con ${quote.units} ${quote.units === 1 ? 'unidad' : 'unidades'}`}
              >
                <ReceiptIcon size={20} />
                <span className="store-quote-label">Cotización</span>
                <span className="store-badge">{quote.units}</span>
              </Link>
            )}
            <Link
              to="/carrito"
              className="store-cart"
              aria-label={
                count ? `Carrito con ${count} ${count === 1 ? 'producto' : 'productos'}` : 'Carrito'
              }
            >
              <span className="store-cart-icon">
                <img src={cartIcon} alt="" />
                {count > 0 && (
                  <span key={bump} className={`store-badge${bump ? ' is-bump' : ''}`}>
                    {count}
                  </span>
                )}
              </span>
              {count > 0 && (
                <span className="store-cart-text">
                  <small>Carrito</small>
                  <strong>{money(cartTotal(cart))}</strong>
                </span>
              )}
            </Link>
            <button
              type="button"
              className="menu-toggle"
              aria-expanded={open}
              aria-controls="store-menu"
              aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
              onClick={() => setOpen((value) => !value)}
            >
              {open ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>
      </div>
      <div className="store-navbar">
        <div className="container store-navbar-row">
          <nav className="store-nav" aria-label="Navegación principal">
            {mainLinks.map((link) =>
              link.to === '/categorias' ? (
                <CategoryMenu key={link.to} />
              ) : (
                <NavLink key={link.to} to={link.to} end={link.to === '/'}>
                  {link.label}
                </NavLink>
              ),
            )}
          </nav>
          <Link className="store-nav-quote" to="/contacto#formulario">
            Solicitar cotización
          </Link>
        </div>
      </div>
      <div id="store-menu" className="store-menu" hidden={!open}>
        <nav className="container" aria-label="Menú">
          <div className="store-menu-main">
            {mainLinks.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.to === '/'}>
                {link.label}
              </NavLink>
            ))}
          </div>
          <div className="store-menu-account">
            {user ? (
              <>
                <span className="store-menu-user">
                  <span className="account-avatar" aria-hidden="true">
                    {initials(user)}
                  </span>
                  <span>
                    <strong>{fullName(user)}</strong>
                    <small>{user.email}</small>
                  </span>
                </span>
                <NavLink to="/cuenta/pedidos">Compras</NavLink>
                <Link to="/contacto#preguntas">Preguntas</Link>
                <NavLink to="/contacto">Ayuda</NavLink>
                {staff && <NavLink to="/admin">Panel de administración</NavLink>}
                <button type="button" onClick={() => void signOut()}>
                  Salir
                </button>
              </>
            ) : (
              <>
                <NavLink to="/ingresar">Iniciar sesión</NavLink>
                <NavLink to="/registro">Crear cuenta</NavLink>
                <NavLink to="/cuenta/pedidos">Mis pedidos</NavLink>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
