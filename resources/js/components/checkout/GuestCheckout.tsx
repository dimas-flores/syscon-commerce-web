import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { PageHero, PageSection } from '../layout/PageHero';
import { api } from '../../services/api';
import { money, useShop } from '../../state';
import { OrderSummary } from '../cart/OrderSummary';
import { reservationNote } from '../../lib/cart';
import { Loading, useData } from '../../ui';

/**
 * The checkout does not require an account: without a session it asks for the contact details
 * and the server creates the customer behind the scenes. Someone who already has an account
 * can sign in instead.
 */
export function GuestCheckout({ children }: { children: ReactNode }) {
  const { user, loadingUser, reloadUser, cart } = useShop();
  const location = useLocation();
  const [form, setForm] = useState({
    email: '',
    firstName: '',
    lastName: '',
    phone: '',
    // Same as sign-up: the text above the button says that continuing accepts the terms.
    termsAccepted: true,
  });
  const methods = useData(api.paymentMethods);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (loadingUser)
    return (
      <div className="container page">
        <Loading page />
      </div>
    );
  if (user) return children;

  const set = (key: keyof typeof form, value: string | boolean) =>
    setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api.guest({ ...form, email: form.email.trim() });
      await api.me();
      await reloadUser();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <>
      <PageHero
        title="Finaliza tu compra"
        text="Déjanos tus datos de contacto para registrar tu pedido. No necesitas crear una contraseña."
      />
      <div className="container checkout-layout">
        <PageSection title="Tus datos de contacto">
          {/* The real flow: these contact details, then delivery, receipt and payment on one page. */}
          <ol className="checkout-progress" aria-label="Pasos de la compra">
            <li aria-current="step">
              <span>1</span> Tus datos
            </li>
            <li>
              <span>2</span> Entrega, comprobante y pago
            </li>
          </ol>
          <form className="guest-form" onSubmit={submit}>
            <label>
              Nombres
              <input
                required
                autoComplete="given-name"
                value={form.firstName}
                onChange={(event) => set('firstName', event.target.value)}
              />
            </label>
            <label>
              Apellidos
              <input
                required
                autoComplete="family-name"
                value={form.lastName}
                onChange={(event) => set('lastName', event.target.value)}
              />
            </label>
            <label>
              Correo electrónico
              <input
                required
                type="email"
                aria-describedby="guest-email-note"
                autoComplete="email"
                value={form.email}
                onChange={(event) => set('email', event.target.value)}
              />
            </label>
            <label>
              Celular
              <input
                required
                inputMode="numeric"
                autoComplete="tel-national"
                pattern="9[0-9]{8}"
                title="9 dígitos, empezando con 9"
                value={form.phone}
                onChange={(event) =>
                  set('phone', event.target.value.replace(/\D/g, '').slice(0, 9))
                }
              />
            </label>
            {/* Right under the e-mail and phone row, which it explains. */}
            <p className="guest-account-note" id="guest-email-note">
              Con este correo sigues tu pedido en «Mis pedidos» desde este equipo. Desde otro, crea
              una contraseña con el mismo correo.
            </p>
            <p className="guest-terms-note">
              Al continuar, aceptas los{' '}
              <Link to="/terminos-y-condiciones" target="_blank">
                Términos y condiciones
              </Link>{' '}
              y la{' '}
              <Link to="/privacidad" target="_blank">
                Política de privacidad
              </Link>
              .
            </p>
            {error && (
              <p className="notice" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="flow-button" disabled={busy}>
              {busy ? 'Un momento…' : 'Continuar con mi compra'}
            </button>
            <p className="guest-alt">
              ¿Ya tienes cuenta?{' '}
              <Link
                to="/ingresar"
                state={{ from: location.pathname + location.search, cartPath: '/carrito' }}
              >
                Inicia sesión
              </Link>
            </p>
          </form>
        </PageSection>
        <PageSection title="Tu pedido" soft>
          {cart.length === 0 ? (
            <p className="flow-note">
              Tu carrito está vacío. <Link to="/catalogo">Ver productos</Link>
            </p>
          ) : (
            <OrderSummary
              lines={cart}
              totalLabel="Total a pagar"
              note={reservationNote(methods.data?.reservationHours)}
            >
              <ul className="checkout-lines">
                {cart.map(({ product, quantity }) => (
                  <li key={product.id} className="checkout-line">
                    <span>
                      {product.name} × {quantity}
                    </span>
                    <strong>{money(Number(product.price) * quantity)}</strong>
                  </li>
                ))}
              </ul>
              <Link className="link-button" to="/carrito">
                Editar carrito
              </Link>
            </OrderSummary>
          )}
        </PageSection>
      </div>
    </>
  );
}
