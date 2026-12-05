import { useEffect, useState } from 'react';
import { hasWhatsapp, sharesPhoneAndWhatsapp } from '../../lib/storefront';
import { api } from '../../services/api';
import { MapPinIcon, ShieldIcon } from '../icons';
import { Link } from 'react-router-dom';
import mailIcon from '../../../images/footer/mail.svg';
import phoneIcon from '../../../images/footer/phone.svg';
import whatsappIcon from '../../../images/footer/whatsapp.svg';
import complaintsBookIcon from '../../../images/home/libro-reclamaciones.svg';
import { Brand, company } from './Header';

/** Street, block and lot from the store address, plus the city: short enough for one footer line. */
const shortAddress = `${company.address.split(', ').slice(0, 3).join(', ')}, ${company.city.split(',')[0]}`;
const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(company.address)}`;

/** Legal and help links of the footer's bottom bar. */
const legalLinks = [
  { to: '/trabaja-con-nosotros', label: 'Trabaja con nosotros' },
  { to: '/terminos-y-condiciones', label: 'Términos y condiciones' },
  { to: '/privacidad', label: 'Cómo cuidamos tu privacidad' },
  { to: '/accesibilidad', label: 'Accesibilidad' },
];

export function Footer() {
  const [mercadoPago, setMercadoPago] = useState(false);
  useEffect(() => {
    let active = true;
    api
      .paymentMethods()
      .then((methods) => {
        if (active) setMercadoPago(methods.gateways.includes('MERCADOPAGO'));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  return (
    <footer className="store-footer">
      <div className="container store-footer-grid">
        <div className="store-footer-about">
          <div className="store-footer-logo">
            <Brand clear />
          </div>
          <p>Cámaras, redes, cómputo y licencias, con asesoría en Juliaca.</p>
          <Link className="store-footer-about-link" to="/nosotros">
            Nosotros
          </Link>
        </div>
        {/* Only what the header lacks: products, categories and the account are already up there. */}
        <nav aria-label="Ayuda">
          <h2>Ayuda</h2>
          <Link to="/informacion-de-compra">Pagos, entregas y garantía</Link>
          <Link to="/contacto#preguntas">Preguntas frecuentes</Link>
        </nav>
        <div className="store-footer-contact-column">
          <h2>
            <Link to="/contacto">Contacto</Link>
          </h2>
          <ul className="store-footer-contact">
            <li>
              <img src={mailIcon} alt="" />
              <a href={`mailto:${company.salesEmail}`}>{company.salesEmail}</a>
            </li>
            <li>
              <img src={phoneIcon} alt="" />
              <a href={company.phoneHref}>
                {sharesPhoneAndWhatsapp ? 'Llamadas' : 'Central'}: {company.phone}
              </a>
            </li>
            {hasWhatsapp && (
              <li>
                <img src={whatsappIcon} alt="" />
                <a
                  href={`${company.whatsappHref}?text=${encodeURIComponent('Hola, quisiera hacer una consulta.')}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {sharesPhoneAndWhatsapp
                    ? 'WhatsApp al mismo número'
                    : `WhatsApp: ${company.whatsappLabel}`}
                </a>
              </li>
            )}
            {company.address && (
              <li>
                <span className="store-footer-pin" aria-hidden="true">
                  <MapPinIcon size={18} />
                </span>
                <a href={mapsUrl} target="_blank" rel="noreferrer">
                  {shortAddress}
                  <span className="visually-hidden"> (abre Google Maps)</span>
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="store-footer-bottom">
        <div className="container store-footer-bottom-row">
          {/* The payment seal sits with the legal links: it is a trust mark, not a contact channel. */}
          <div className="store-footer-bottom-top">
            <nav className="store-footer-legal" aria-label="Información legal">
              {legalLinks.map((link) => (
                <Link key={link.to} to={link.to}>
                  {link.label}
                </Link>
              ))}
            </nav>
            {mercadoPago && (
              <p className="store-payment-brand">
                <ShieldIcon size={16} />
                Pago seguro con Mercado Pago
              </p>
            )}
            {/* The official book sign, on every page as the consumer law asks; it replaces the
                plain text link, so the footer does not say it twice. */}
            <Link className="store-footer-complaints" to="/libro-de-reclamaciones">
              <img src={complaintsBookIcon} alt="Libro de Reclamaciones" width={100} height={60} />
            </Link>
          </div>
          <p>
            © {new Date().getFullYear()} {company.legalName} · RUC {company.ruc} · {company.city}.
            Todos los derechos reservados.
          </p>
        </div>
      </div>
    </footer>
  );
}
