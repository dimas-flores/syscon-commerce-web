import { useLocation } from 'react-router-dom';
import { hasWhatsapp, storefront } from '../../lib/storefront';
import { ChatIcon } from '../icons';

/** Pages that already have their own WhatsApp (Contacto) or a fixed purchase bar at the bottom. */
const HIDDEN = /^\/(producto|carrito|checkout|pedido|admin|cuenta|contacto)(\/|$)/;

/**
 * WhatsApp always within reach: many customers ask before paying online. It opens a chat with a
 * message already written, so the visitor only has to send it.
 */
export function WhatsappButton() {
  const { pathname } = useLocation();
  if (!hasWhatsapp || HIDDEN.test(pathname)) return null;
  const message = 'Hola, quisiera hacer una consulta sobre sus productos.';
  return (
    <a
      className="whatsapp-button"
      href={`${storefront.company.whatsappHref}?text=${encodeURIComponent(message)}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escríbenos por WhatsApp (se abre en una pestaña nueva)"
    >
      <ChatIcon size={22} />
      <span>WhatsApp</span>
    </a>
  );
}
