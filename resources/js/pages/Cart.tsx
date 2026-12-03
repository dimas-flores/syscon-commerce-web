import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CartLineItem } from '../components/cart/CartLineItem';
import { OrderSummary } from '../components/cart/OrderSummary';
import { PageHero, PageSection } from '../components/layout/PageHero';
import { useCartReview } from '../hooks/useCartReview';
import { useShop } from '../state';
import { AccountLayout } from '../components/account/AccountLayout';
import { useAccountPath } from '../hooks/useAccountPath';
import { ShoppingBackLink } from '../components/shared/ShoppingBackLink';
import { useQuote } from '../lib/quote';
import { api } from '../services/api';
import { Empty, useData } from '../ui';

const hero = (
  <PageHero title="Carrito de compras" text="Revisa tus productos antes de continuar al pago." />
);

export function AccountCart() {
  return (
    <AccountLayout title="Mi carrito">
      <div className="portal-cart">
        <Cart account />
      </div>
    </AccountLayout>
  );
}

export function Cart({ account = false }: { account?: boolean }) {
  const accountPath = useAccountPath();
  const { cart, setQuantity, clear, user } = useShop();
  const { issues, checking, error } = useCartReview();
  const [confirmClear, setConfirmClear] = useState(false);
  const quote = useQuote();
  const methods = useData(api.paymentMethods);
  const hours = methods.data?.reservationHours;
  const reservationNote = hours
    ? `Al crear tu pedido reservamos tus productos por ${hours} horas. El precio final se confirma en ese momento.`
    : undefined;
  const navigate = useNavigate();
  const quoteCart = () => {
    for (const line of cart) quote.add(line.product, line.quantity);
    navigate('/cotizacion');
  };
  const heading = account ? (
    <header className="portal-card portal-cart-heading">
      <h1>Mi carrito</h1>
      <p>Revisa tus productos antes de continuar al pago.</p>
    </header>
  ) : (
    hero
  );

  if (!cart.length)
    return (
      <>
        {heading}
        <PageSection>
          <Empty
            title="Tu carrito está vacío"
            text="Explora el catálogo y agrega los productos que necesitas."
            action={
              <Link className="button button-primary" to={accountPath('/catalogo')}>
                Ir al catálogo
              </Link>
            }
          />
        </PageSection>
      </>
    );

  return (
    <>
      {heading}
      <div className="container shopping-navigation">
        <ShoppingBackLink to={accountPath('/catalogo')}>Seguir comprando</ShoppingBackLink>
      </div>
      <div className="container cart-layout">
        <PageSection
          title="Productos en tu carrito"
          action={
            confirmClear ? (
              <div className="cart-clear-confirm" role="group" aria-label="Confirmar vaciado">
                <span>¿Vaciar el carrito?</span>
                <button type="button" className="link-button" onClick={clear}>
                  Sí, vaciar
                </button>
                <button
                  type="button"
                  className="link-button"
                  onClick={() => setConfirmClear(false)}
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button type="button" className="link-button" onClick={() => setConfirmClear(true)}>
                Vaciar carrito
              </button>
            )
          }
        >
          {error && (
            <p className="notice" role="status">
              No se pudo verificar la disponibilidad actual: {error} Se validará nuevamente al crear
              el pedido.
            </p>
          )}
          <ul className="cart-lines">
            {cart.map((line) => (
              <CartLineItem
                key={line.product.id}
                line={line}
                issue={issues.get(line.product.id)}
                onQuantity={(quantity) => setQuantity(line.product.id, quantity)}
                onRemove={() => setQuantity(line.product.id, 0)}
              />
            ))}
          </ul>
        </PageSection>
        <PageSection title="Resumen de compra" soft>
          <OrderSummary lines={cart} note={reservationNote}>
            {!user && (
              <p className="flow-note">
                Puedes comprar sin crear una cuenta; solo te pedimos tus datos de contacto.
              </p>
            )}
            {issues.size > 0 && (
              <p className="notice error" role="alert">
                Revisa los productos marcados antes de continuar.
              </p>
            )}
            {checking ? (
              <button type="button" className="flow-button" disabled>
                Verificando disponibilidad…
              </button>
            ) : issues.size > 0 ? (
              <button type="button" className="flow-button" disabled>
                Continuar con la compra
              </button>
            ) : (
              <Link
                className="flow-button"
                to="/checkout"
                state={{ cartPath: accountPath('/carrito') }}
              >
                Continuar con mi compra
              </Link>
            )}
            <button type="button" className="link-button cart-quote" onClick={quoteCart}>
              ¿Compras por volumen? Cotizar estos productos
            </button>
          </OrderSummary>
        </PageSection>
      </div>
    </>
  );
}
