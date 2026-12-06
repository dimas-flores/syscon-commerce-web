import { hasWhatsapp, sharesPhoneAndWhatsapp } from '../lib/storefront';
import { Link } from 'react-router-dom';
import { useAccountPath } from '../hooks/useAccountPath';
import homeIcon from '../../images/catalog/home.svg';
import {
  ArrowRightIcon,
  BuildingIcon,
  ChatIcon,
  MailIcon,
  PhoneIcon,
  StoreIcon,
} from '../components/icons';
import { company } from '../components/layout/Header';
import { ContactForm } from '../components/contact/ContactForm';
import { ContactFaq } from '../components/contact/ContactFaq';
import '../../css/contact.css';

const whatsapp = { label: company.whatsappLabel, href: company.whatsappHref };
const address = company.address;
// «Jr. 19 de Febrero, Mza. B5, lote 8, Juliaca», then the district and province on a second line.
const addressParts = address.split(', ');
const addressStreet = `${addressParts.slice(0, 3).join(', ')}, ${company.city.split(',')[0]}`;
const addressArea = addressParts.slice(3).join(', ');
const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

/**
 * Contacto: three ways to reach the store (WhatsApp, e-mail, the shop), the form and the FAQ.
 * Each fact is said once on this page; the address comes from the same settings as the footer.
 */
export function Contact() {
  const accountPath = useAccountPath();
  const inAccount = accountPath('/') === '/cuenta';
  const emails = [...new Set([company.email, company.salesEmail].filter(Boolean))];

  return (
    <div className={`contact-page${inAccount ? ' is-account' : ''}`}>
      <div className="container contact-crumb">
        <nav aria-label="Ruta de navegación">
          <Link to={accountPath('/')}>
            <img src={homeIcon} alt="" /> {inAccount ? 'Mi cuenta' : 'Inicio'}
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Contacto</span>
        </nav>
      </div>

      <div className="container">
        <section className="contact-hero is-compact" aria-labelledby="contact-title">
          <div>
            <h1 id="contact-title">¿Cómo podemos ayudarte?</h1>
            <p className="contact-hero-lead">
              Ventas, cotizaciones, soporte técnico y consultas sobre tus pedidos.
            </p>
          </div>
        </section>

        <ul className="contact-channels is-three">
          <li>
            <i className="is-green">
              <ChatIcon size={22} />
            </i>
            <h2>{hasWhatsapp ? 'WhatsApp' : 'Teléfono'}</h2>
            <p>La forma más rápida de consultar precios, stock y tu pedido.</p>
            {/* The number itself calls: on a phone, tapping it is what people expect. */}
            <a href={company.phoneHref} className="contact-channel-value">
              {hasWhatsapp ? whatsapp.label : company.phone}
            </a>
            {hasWhatsapp && (
              <small className="contact-channel-hint">
                {sharesPhoneAndWhatsapp
                  ? 'Toca el número para llamar.'
                  : `Para llamar: ${company.phone}`}
              </small>
            )}
            {hasWhatsapp ? (
              <a href={whatsapp.href} target="_blank" rel="noreferrer" className="is-green">
                <ChatIcon size={16} /> Escribir por WhatsApp
              </a>
            ) : (
              <a href={company.phoneHref} className="is-blue">
                <PhoneIcon size={16} /> Llamar
              </a>
            )}
          </li>
          <li>
            <i>
              <MailIcon size={22} />
            </i>
            <h2>Correo</h2>
            <p>Para cotizaciones formales, licitaciones y facturación.</p>
            {emails.map((email) => (
              <a key={email} href={`mailto:${email}`} className="contact-channel-value">
                {email}
              </a>
            ))}
            <a href={`mailto:${emails[0]}`} className="is-navy">
              <ArrowRightIcon size={16} /> Enviar correo
            </a>
          </li>
          <li>
            <i>
              <StoreIcon size={22} />
            </i>
            <h2>Tienda</h2>
            <p className="contact-channel-address">
              <strong>{addressStreet}</strong>
              {addressArea && <span>{addressArea}.</span>}
            </p>
            <p className="contact-channel-note">
              Retiro con cita previa: coordina el día y la hora con un asesor.
            </p>
            <a href={mapsUrl} target="_blank" rel="noreferrer" className="is-blue">
              <BuildingIcon size={16} /> Ver en Google Maps
            </a>
          </li>
        </ul>

        <div className="contact-main is-single">
          <ContactForm />
        </div>

        <ContactFaq />
      </div>
    </div>
  );
}
