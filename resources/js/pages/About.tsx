import { Link } from 'react-router-dom';
import { useAccountPath } from '../hooks/useAccountPath';
import team from '../../images/photos/nosotros.webp';
import homeIcon from '../../images/catalog/home.svg';
import {
  ArrowRightIcon,
  CheckIcon,
  HeadsetIcon,
  MailIcon,
  SearchIcon,
  ShieldIcon,
  StoreIcon,
} from '../components/icons';
import { api } from '../services/api';
import { useData } from '../ui';
import { company } from '../components/layout/Header';
import '../../css/about.css';

const businessLines = [
  {
    title: 'Seguridad electrónica',
    text: 'Equipos para videovigilancia y seguridad de hogares, negocios e instituciones.',
  },
  {
    title: 'Redes y conectividad',
    text: 'Productos para conectar equipos y desarrollar infraestructura de red.',
  },
  {
    title: 'Cómputo y licencias',
    text: 'Equipos, componentes y software para el trabajo y las necesidades de cada cliente.',
  },
  {
    title: 'Instalación y mantenimiento',
    text: 'Asesoría, instalación y mantenimiento de los equipos que vendemos.',
  },
];

/**
 * Nosotros in four parts: who we are, what we do, mission and vision, where to find us.
 * Each fact (receipts, Juliaca, services) is said once; prices, payment and pickup live in the
 * store pages, not here.
 */
export function About() {
  const accountPath = useAccountPath();
  const { data: delivery } = useData(api.deliveryOptions);
  const pickup = delivery?.pickup;

  return (
    <div className="about-page">
      <div className="about-crumb container">
        <Link to={accountPath('/')}>
          <img src={homeIcon} alt="" /> {accountPath('/') === '/cuenta' ? 'Mi cuenta' : 'Inicio'}
        </Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Nosotros</span>
      </div>

      <section className="about-hero container" aria-labelledby="about-title">
        <div>
          <span className="about-pill">
            <ShieldIcon size={13} /> Tecnología y seguridad desde Juliaca
          </span>
          <h1 id="about-title">Quiénes somos</h1>
          <p>
            Somos Grupo Syscon S.A.C., una empresa de Juliaca que vende tecnología y brinda
            asesoría, instalación y mantenimiento a instituciones, microempresas y personas de la
            región Puno.
          </p>
          <div className="about-hero-actions">
            <a href="#que-hacemos" className="is-primary">
              Ver qué hacemos ↓
            </a>
            <Link to={accountPath('/contacto')}>
              <HeadsetIcon size={15} /> Hablar con un asesor
            </Link>
          </div>
        </div>
        <figure>
          <img src={team} alt="Técnico trabajando en un servidor" />
          <figcaption>
            <i>
              <ShieldIcon size={20} />
            </i>
            <span>
              <strong>Grupo Syscon S.A.C. · Juliaca</strong>
              <code>Soporte técnico y redes</code>
            </span>
          </figcaption>
        </figure>
      </section>

      <section id="que-hacemos" className="about-band is-soft">
        <div className="container">
          <div className="about-center">
            <h2>Qué hacemos</h2>
          </div>
          <ul className="about-business-lines">
            {businessLines.map((item) => (
              <li key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="about-band">
        <div className="container about-purpose">
          <article>
            <i>
              <SearchIcon size={22} />
            </i>
            <h2>Nuestra Misión</h2>
            <p>
              Facilitar el acceso a tecnología y soluciones de seguridad a instituciones,
              microempresas y personas, con información clara, cotizaciones oportunas y asistencia
              técnica en la región.
            </p>
            <span>
              <CheckIcon size={14} /> Información y cotizaciones claras
            </span>
          </article>
          <article>
            <i>
              <StoreIcon size={22} />
            </i>
            <h2>Nuestra Visión</h2>
            <p>
              Ser reconocida en el sur del Perú como una empresa de tecnología y seguridad
              electrónica con procesos integrados y un canal digital confiable.
            </p>
            <span>
              <ArrowRightIcon size={14} /> Servicio en el sur del Perú
            </span>
          </article>
        </div>
      </section>

      <section className="about-band is-soft" aria-labelledby="about-visit">
        <div className="container">
          <h2 id="about-visit">Dónde encontrarnos</h2>
          <ul className="about-visit">
            <li>
              <strong>Ciudad</strong> {company.city}
            </li>
            <li>
              <strong>Dirección</strong> {pickup?.address || company.address}
            </li>
            <li>
              <strong>RUC</strong> {company.ruc}
            </li>
            {pickup?.hours && (
              <li>
                <strong>Horario</strong> {pickup.hours}
              </li>
            )}
            <li>
              <strong>Teléfono</strong> <a href={company.phoneHref}>{company.phone}</a>
            </li>
            <li>
              <strong>Correo</strong> <a href={`mailto:${company.email}`}>{company.email}</a>
            </li>
          </ul>
          <div className="about-cta-actions">
            <Link to="/catalogo" className="is-primary">
              <StoreIcon size={16} /> Ver el catálogo
            </Link>
            <Link to={accountPath('/contacto')}>
              <MailIcon size={16} /> Hablar con un asesor
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
