import { type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Header } from '../layout/Header';
import { PageMain } from '../layout/PageMain';
import { ArrowLeftIcon, ShieldIcon } from '../icons';
import '../../../css/auth.css';
import { ShoppingBackLink } from '../shared/ShoppingBackLink';

export type AuthFeature = { icon: ReactNode; text: ReactNode };

/**
 * Authentication pages share the storefront header and footer around their form card.
 */
export function AuthLayout({
  title,
  text,
  features,
  footnote,
  children,
  below,
}: {
  title: string;
  text: string;
  features: AuthFeature[];
  footnote?: string;
  children: ReactNode;
  below?: ReactNode;
}) {
  const location = useLocation();
  const state = location.state as { from?: unknown; cartPath?: unknown } | null;
  const buying = state?.from === '/checkout';
  const backTo = buying
    ? state?.cartPath === '/cuenta/carrito'
      ? '/cuenta/carrito'
      : '/carrito'
    : '/';
  return (
    <div className="auth-shell">
      <Header />
      <PageMain className="auth-main" resetKey={title}>
        <div className="container">
          <div className="shopping-navigation">
            <ShoppingBackLink to={backTo}>
              {buying ? 'Volver al carrito' : 'Volver a la tienda'}
            </ShoppingBackLink>
          </div>
          <div className="auth-card">
            <aside className="auth-panel">
              <h1>{title}</h1>
              <p>{text}</p>
              <ul>
                {features.map((feature, index) => (
                  <li key={index}>
                    <span className="auth-panel-icon">{feature.icon}</span>
                    <span>{feature.text}</span>
                  </li>
                ))}
              </ul>
              {footnote && (
                <p className="auth-panel-foot">
                  <ShieldIcon size={14} /> {footnote}
                </p>
              )}
            </aside>
            <section className="auth-form">
              {buying && (
                <p className="notice" role="status">
                  Tu carrito está guardado. Al ingresar continuarás con tu compra.
                </p>
              )}
              {children}
            </section>
          </div>
          {below}
        </div>
      </PageMain>
      <AuthFooter />
    </div>
  );
}

/** Slim footer shared by the sign-in and sign-up pages. */
export function AuthFooter() {
  return (
    <footer className="auth-footer">
      <div className="container auth-footer-row">
        <span>© {new Date().getFullYear()} Grupo Syscon S.A.C. Todos los derechos reservados.</span>
        <nav aria-label="Enlaces">
          <Link to="/contacto">Ayuda y contacto</Link>
          <Link to="/nosotros">Nosotros</Link>
          <Link to="/" className="auth-footer-back">
            <ArrowLeftIcon size={14} /> Volver a la tienda
          </Link>
        </nav>
      </div>
    </footer>
  );
}
