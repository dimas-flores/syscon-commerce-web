import { useState } from 'react';
import { hasWhatsapp } from '../lib/storefront';
import { Link } from 'react-router-dom';
import { PageHero, PageSection } from '../components/layout/PageHero';
import { QuantityStepper } from '../components/shared/QuantityStepper';
import { ShoppingBackLink } from '../components/shared/ShoppingBackLink';
import { ChatIcon, MailIcon } from '../components/icons';
import { company } from '../components/layout/Header';
import { publicProductCode } from '../lib/productPresentation';
import {
  QUOTE_MAX_QUANTITY,
  emailQuoteUrl,
  quoteMessage,
  useQuote,
  whatsappQuoteUrl,
} from '../lib/quote';
import { money } from '../state';
import { Empty } from '../ui';
import '../../css/quote.css';

/** Volume quote list: the visitor reviews it here and sends it as a prepared message. */
export function Quote() {
  const { lines, units, setQuantity, clear } = useQuote();
  const [note, setNote] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const message = quoteMessage(lines, note);

  return (
    <>
      <PageHero
        title="Tu cotización"
        text="Revisa tu lista y envíala a un asesor: confirma precio, plazo y precio por volumen."
      />
      {!lines.length ? (
        <PageSection>
          <Empty
            title="Aún no agregas productos"
            text="En el catálogo, abre un producto y pulsa «Agregar a cotización». También puedes convertir tu carrito en una solicitud de cotización."
            action={
              <Link className="button button-primary" to="/catalogo">
                Ir al catálogo
              </Link>
            }
          />
        </PageSection>
      ) : (
        <>
          <div className="container shopping-navigation">
            <ShoppingBackLink to="/catalogo">Seguir agregando productos</ShoppingBackLink>
          </div>
          <div className="container cart-layout">
            <PageSection
              title="Productos a cotizar"
              action={
                confirmClear ? (
                  <div className="cart-clear-confirm" role="group" aria-label="Confirmar vaciado">
                    <span>¿Vaciar la cotización?</span>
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
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => setConfirmClear(true)}
                  >
                    Vaciar cotización
                  </button>
                )
              }
            >
              <ul className="quote-lines">
                {lines.map((line) => (
                  <li key={line.id}>
                    <div className="quote-line-info">
                      <Link to={`/producto/${line.id}`}>{line.name}</Link>
                      <span>
                        Código {publicProductCode(line)} ·{' '}
                        {line.price > 0 ? `Precio publicado ${money(line.price)} c/u` : 'Precio por cotizar'}
                      </span>
                    </div>
                    <QuantityStepper
                      label={`Cantidad de ${line.name}`}
                      value={line.quantity}
                      max={QUOTE_MAX_QUANTITY}
                      onChange={(quantity) => setQuantity(line.id, quantity)}
                    />
                    <button
                      type="button"
                      className="link-button"
                      onClick={() => setQuantity(line.id, 0)}
                    >
                      Quitar
                    </button>
                  </li>
                ))}
              </ul>
            </PageSection>
            <PageSection title="Enviar a un asesor" soft>
              <div className="quote-send">
                <p className="quote-count">
                  {lines.length} {lines.length === 1 ? 'producto' : 'productos'} · {units}{' '}
                  {units === 1 ? 'unidad' : 'unidades'}
                </p>
                <label className="quote-note">
                  <span>Comentario (opcional)</span>
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="Plazo, lugar de entrega o si necesitas factura."
                  />
                </label>
                {hasWhatsapp && (
                  <a
                    className="flow-button"
                    href={whatsappQuoteUrl(company.whatsappHref, message)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ChatIcon size={16} /> Enviar por WhatsApp
                  </a>
                )}
                <a
                  className="button button-secondary quote-email"
                  href={emailQuoteUrl(company.salesEmail, message)}
                >
                  <MailIcon size={16} /> Enviar por correo
                </a>
                <p className="flow-note">
                  {hasWhatsapp ? 'Se abrirá WhatsApp o tu correo' : 'Se abrirá tu correo'} con el
                  mensaje listo. Revísalo antes de enviarlo. Los precios mostrados son los
                  publicados; el asesor confirma el precio por volumen y la disponibilidad.
                </p>
              </div>
            </PageSection>
          </div>
        </>
      )}
    </>
  );
}
