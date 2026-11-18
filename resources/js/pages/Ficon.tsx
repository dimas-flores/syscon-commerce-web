import { Link } from 'react-router-dom';
import { FiconWordmark } from '../components/home/FiconBanner';
import { PageHero, PageSection } from '../components/layout/PageHero';
import { catalogParams, productSpecifications } from '../lib/catalog';
import { money } from '../state';
import type { Product } from '../types';
import { api } from '../services/api';
import { ProductCard, useData, Loading, ErrorBox, Empty } from '../ui';
import '../../css/storefront.css';

const FICON_BRAND = 'Ficon';

const perks = [
  { title: 'Fibra hasta tu casa', text: 'Conexión estable aunque todos usen internet a la vez.' },
  { title: 'Router Wi-Fi incluido', text: 'Se entrega en comodato con la instalación.' },
  { title: 'Plan para empresas', text: '1 Gbps simétrico con IP pública y soporte 24/7.' },
];

const coverageUrl = `/contacto?${new URLSearchParams({
  proyecto: 'internet de fibra óptica Ficon',
})}#formulario`;

/**
 * What changes from one plan to the next, with the data published in the catalog only: a missing
 * value says «No publicado» instead of being guessed.
 */
function PlanComparison({ plans }: { plans: Product[] }) {
  const specs = plans.map(
    (plan) =>
      new Map(
        productSpecifications(plan.specifications)
          .filter((entry) => entry.label)
          .map((entry) => [entry.label!.toLocaleLowerCase('es'), entry] as const),
      ),
  );
  const labels = [...new Set(specs.flatMap((entries) => [...entries.keys()]))];
  return (
    <div className="ficon-compare">
      <table>
        <caption>Qué cambia entre los planes</caption>
        <thead>
          <tr>
            <th scope="col">
              <span className="visually-hidden">Característica</span>
            </th>
            {plans.map((plan) => (
              <th key={plan.id} scope="col">
                <Link to={`/producto/${plan.id}`}>{plan.name}</Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Precio al mes</th>
            {plans.map((plan) => (
              <td key={plan.id}>
                <strong>{money(Number(plan.price))}</strong>
              </td>
            ))}
          </tr>
          {labels.map((key) => (
            <tr key={key}>
              <th scope="row">{specs.find((entries) => entries.has(key))!.get(key)!.label}</th>
              {specs.map((entries, index) => (
                <td key={plans[index].id}>{entries.get(key)?.value ?? 'No publicado'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Special page of Ficon, the partner company: its fibre optic internet plans. */
export function Ficon() {
  const { data, loading, error, reload } = useData(api.products);
  const plans = (data ?? [])
    .filter((product) => product.brand === FICON_BRAND)
    .sort((a, b) => Number(a.price) - Number(b.price));

  return (
    <>
      <PageHero
        title="Internet de fibra óptica con Ficon"
        text="Elige el plan para tu casa o tu empresa. Te ayudamos a contratarlo junto con tus equipos de red y cámaras."
      >
        <div className="ficon-hero-brand">
          <FiconWordmark />
        </div>
      </PageHero>
      <PageSection title="Planes disponibles">
        {loading ? (
          <Loading page cards />
        ) : error ? (
          <ErrorBox message={error} retry={reload} />
        ) : plans.length ? (
          <div className="featured-grid ficon-plans">
            {plans.map((plan) => (
              <ProductCard key={plan.id} product={plan} />
            ))}
          </div>
        ) : (
          <Empty
            title="Planes en preparación"
            text="Aún no publicamos los planes de Ficon. Consulta cobertura y precios con nosotros."
            action={
              <Link className="button button-primary" to={coverageUrl}>
                Consultar cobertura
              </Link>
            }
          />
        )}
        {plans.length > 1 && <PlanComparison plans={plans} />}
        {plans.length > 0 && (
          <p className="flow-note">
            Precios mensuales. El servicio lo brinda Ficon; la cobertura y la fecha de instalación
            se confirman antes de contratar.
          </p>
        )}
      </PageSection>
      <PageSection soft title="¿Por qué fibra óptica?">
        <ul className="ficon-perks">
          {perks.map((perk) => (
            <li key={perk.title}>
              <strong>{perk.title}</strong>
              <span>{perk.text}</span>
            </li>
          ))}
        </ul>
        <div className="ficon-actions">
          <Link className="button button-primary" to={coverageUrl}>
            Consultar cobertura en mi zona
          </Link>
          <Link
            className="button button-secondary"
            to={`/catalogo?${catalogParams.category}=Redes`}
          >
            Ver routers y Wi-Fi
          </Link>
        </div>
      </PageSection>
    </>
  );
}
