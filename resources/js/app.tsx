import { IdleSession } from './components/IdleSession';
import { StrictMode, lazy, Suspense, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { StateProvider, useShop } from './state';
import { AddToCartProvider } from './components/cart/AddToCartDialog';
import { Layout, Loading, RequireAuth } from './ui';
import { GuestCheckout } from './components/checkout/GuestCheckout';
import { AccountLayout } from './components/account/AccountLayout';
import { SkipLink } from './components/layout/SkipLink';
import { RouteMeta } from './components/layout/RouteMeta';
import '../css/app.css';
import '../css/apple.css';
import '../css/refresh.css';

const Home = lazy(() => import('./pages/Home').then((module) => ({ default: module.Home })));
const Catalog = lazy(() =>
  import('./pages/Catalog').then((module) => ({ default: module.Catalog })),
);
const ProductPage = lazy(() =>
  import('./pages/ProductPage').then((module) => ({ default: module.ProductPage })),
);
const Cart = lazy(() => import('./pages/Cart').then((module) => ({ default: module.Cart })));
const AccountCart = lazy(() =>
  import('./pages/Cart').then((module) => ({ default: module.AccountCart })),
);
const Auth = lazy(() => import('./pages/Auth').then((module) => ({ default: module.Auth })));
const Checkout = lazy(() =>
  import('./pages/Checkout').then((module) => ({ default: module.Checkout })),
);
const OrderPage = lazy(() =>
  import('./pages/OrderPage').then((module) => ({ default: module.OrderPage })),
);
const Orders = lazy(() => import('./pages/Orders').then((module) => ({ default: module.Orders })));
const Account = lazy(() =>
  import('./pages/Account').then((module) => ({ default: module.Account })),
);
const Backoffice = lazy(() =>
  import('./pages/backoffice/Backoffice').then((module) => ({ default: module.Backoffice })),
);
const About = lazy(() => import('./pages/About').then((module) => ({ default: module.About })));
const Ficon = lazy(() => import('./pages/Ficon').then((module) => ({ default: module.Ficon })));
const InfoPage = lazy(() =>
  import('./pages/InfoPage').then((module) => ({ default: module.InfoPage })),
);
const Complaints = lazy(() =>
  import('./pages/Complaints').then((module) => ({ default: module.Complaints })),
);
const ResetPassword = lazy(() =>
  import('./pages/ResetPassword').then((module) => ({ default: module.ResetPassword })),
);
const Recover = lazy(() =>
  import('./pages/Recover').then((module) => ({ default: module.Recover })),
);
const Categories = lazy(() =>
  import('./pages/Categories').then((module) => ({ default: module.Categories })),
);
const Offers = lazy(() => import('./pages/Offers').then((module) => ({ default: module.Offers })));
const Contact = lazy(() =>
  import('./pages/Contact').then((module) => ({ default: module.Contact })),
);
const PurchaseInformation = lazy(() =>
  import('./pages/PurchaseInformation').then((module) => ({ default: module.PurchaseInformation })),
);
const CatalogPhotoProposal = lazy(() =>
  import('./pages/CatalogPhotoProposal').then((module) => ({
    default: module.CatalogPhotoProposal,
  })),
);
const ChangePassword = lazy(() =>
  import('./pages/ChangePassword').then((module) => ({ default: module.ChangePassword })),
);
const Quote = lazy(() => import('./pages/Quote').then((module) => ({ default: module.Quote })));
const NotFound = lazy(() =>
  import('./pages/NotFound').then((module) => ({ default: module.NotFound })),
);

function StoreRoutes() {
  return (
    <Layout>
      <Suspense fallback={<Loading page cards />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/catalogo" element={<Catalog />} />
          <Route path="/producto/:id" element={<ProductPage />} />
          <Route path="/carrito" element={<Cart />} />
          <Route
            path="/checkout"
            element={
              <GuestCheckout>
                <Checkout />
              </GuestCheckout>
            }
          />
          <Route
            path="/pedido/:id"
            element={
              <RequireAuth>
                <OrderPage />
              </RequireAuth>
            }
          />
          <Route path="/nosotros" element={<About />} />
          <Route path="/categorias" element={<Categories />} />
          <Route path="/ofertas" element={<Offers />} />
          <Route path="/contacto" element={<Contact />} />
          <Route path="/informacion-de-compra" element={<PurchaseInformation />} />
          <Route path="/propuesta-fotos" element={<CatalogPhotoProposal />} />
          <Route path="/cotizacion" element={<Quote />} />
          <Route path="/libro-de-reclamaciones" element={<Complaints />} />
          <Route path="/ficon" element={<Ficon />} />
          <Route path="/trabaja-con-nosotros" element={<InfoPage slug="trabaja-con-nosotros" />} />
          <Route
            path="/terminos-y-condiciones"
            element={<InfoPage slug="terminos-y-condiciones" />}
          />
          <Route path="/privacidad" element={<InfoPage slug="privacidad" />} />
          <Route path="/accesibilidad" element={<InfoPage slug="accesibilidad" />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}

/** A temporary password from the superadmin must be replaced before using any page. */
function PasswordGate({ children }: { children: ReactNode }) {
  const { user } = useShop();
  return user?.mustChangePassword ? <ChangePassword /> : children;
}

function CatalogRedirect() {
  const { search, hash } = useLocation();
  return <Navigate to={{ pathname: '/catalogo', search, hash }} replace />;
}

function App() {
  return (
    <StateProvider>
      <BrowserRouter>
        <SkipLink />
        <RouteMeta />
        <IdleSession />
        <AddToCartProvider>
          <Suspense fallback={<Loading page cards />}>
            <PasswordGate>
              <Routes>
                {/* The backoffice has its own layout, separate from the public store. */}
                <Route
                  path="/admin/*"
                  element={
                    <RequireAuth>
                      <Backoffice />
                    </RequireAuth>
                  }
                />
                {/* Authentication forms reuse the storefront header. */}
                <Route path="/ingresar" element={<Auth />} />
                <Route path="/registro" element={<Auth register />} />
                <Route path="/recuperar" element={<Recover />} />
                <Route path="/restablecer" element={<ResetPassword />} />
                {/* The customer portal has its own sidebar layout (Figma "Client / Mi cuenta"). */}
                {[
                  { path: '/cuenta/soporte', title: 'Ayuda y contacto', page: <Contact /> },
                  { path: '/cuenta/nosotros', title: 'Sobre SYSCON', page: <About /> },
                ].map(({ path, title, page }) => (
                  <Route
                    key={path}
                    path={path}
                    element={
                      <RequireAuth>
                        <AccountLayout title={title}>
                          <div className="portal-page">{page}</div>
                        </AccountLayout>
                      </RequireAuth>
                    }
                  />
                ))}
                <Route
                  path="/cuenta/seleccion"
                  element={
                    <RequireAuth>
                      <Offers />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/cuenta"
                  element={
                    <RequireAuth>
                      <Account />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/cuenta/carrito"
                  element={
                    <RequireAuth>
                      <AccountCart />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/cuenta/pedidos"
                  element={
                    <RequireAuth>
                      <Orders />
                    </RequireAuth>
                  }
                />
                <Route path="/cuenta/productos" element={<CatalogRedirect />} />
                <Route path="*" element={<StoreRoutes />} />
              </Routes>
            </PasswordGate>
          </Suspense>
        </AddToCartProvider>
      </BrowserRouter>
    </StateProvider>
  );
}
createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
