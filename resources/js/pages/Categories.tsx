import { categoryPhoto } from '../lib/categoryPhoto';
import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import homeIcon from '../../images/catalog/home.svg';
import searchButtonIcon from '../../images/catalog/search-button.svg';
import { ProductImage } from '../components/ProductImage';
import { ArrowRightIcon, HeadsetIcon, SearchIcon, ShieldIcon } from '../components/icons';
import { catalogParams, groupProducts } from '../lib/catalog';
import { api } from '../services/api';
import { useData, ErrorBox, Loading, Empty } from '../ui';
import '../../css/categories.css';

const byCategory = (name: string) =>
  `/catalogo?${catalogParams.category}=${encodeURIComponent(name)}`;
const byBrand = (name: string) => `/catalogo?${catalogParams.brand}=${encodeURIComponent(name)}`;
const count = (n: number) => `${n} ${n === 1 ? 'producto' : 'productos'}`;

/** Categories index: tiles per category plus a brand list, fed by the catalog. */
export function Categories() {
  const { data, loading, error, reload } = useData(api.products);
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const summary = useMemo(() => {
    const products = data ?? [];
    const categories = groupProducts(products, 'category');
    const inCategory = (name: string) => products.filter((product) => product.category === name);
    return {
      categories,
      brands: groupProducts(products, 'brand').filter((brand) => !/^demo\b/i.test(brand.name)),
      sample: (name: string) =>
        inCategory(name).find((product) => product.imageUrl) ?? inCategory(name)[0],
      brandsOf: (name: string) =>
        groupProducts(inCategory(name), 'brand').filter((brand) => !/^demo\b/i.test(brand.name)),
      inStock: (name: string) =>
        inCategory(name)
          .sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0))
          .slice(0, 4),
    };
  }, [data]);
  const search = (event: FormEvent) => {
    event.preventDefault();
    const value = query.trim();
    navigate(value ? `/catalogo?${catalogParams.query}=${encodeURIComponent(value)}` : '/catalogo');
  };

  return (
    <div className="categories-page">
      <div className="categories-crumb">
        <div className="container">
          <nav aria-label="Ruta de navegación">
            <Link to="/">
              <img src={homeIcon} alt="" /> Inicio
            </Link>
            <span aria-hidden="true">›</span>
            <span aria-current="page">Categorías</span>
          </nav>
        </div>
      </div>

      <section className="categories-hero">
        <div className="container">
          <h1>Categorías</h1>
          <p>Elige una categoría para ver sus productos, o busca por nombre o marca.</p>
          <form className="categories-search" role="search" onSubmit={search}>
            <SearchIcon size={20} />
            <label className="visually-hidden" htmlFor="categories-search">
              Buscar en el catálogo
            </label>
            <input
              id="categories-search"
              type="search"
              placeholder="Buscar categoría, marca o producto..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <button type="submit">
              <img src={searchButtonIcon} alt="" /> Buscar
            </button>
          </form>
        </div>
      </section>

      {loading ? (
        <div className="container">
          <Loading />
        </div>
      ) : error ? (
        <div className="container">
          <ErrorBox message={error} retry={reload} />
        </div>
      ) : !summary.categories.length ? (
        <div className="container">
          <Empty
            title="Aún no hay categorías"
            text="Las categorías aparecerán cuando se publiquen productos."
          />
        </div>
      ) : (
        <>
          <section className="categories-band">
            <div className="container">
              <ul className="category-tiles">
                {summary.categories.map((category) => {
                  const sample = summary.sample(category.name);
                  const brands = summary.brandsOf(category.name);
                  return (
                    <li key={category.name}>
                      <Link to={byCategory(category.name)}>
                        <span
                          className={`category-tile-media${categoryPhoto(category.name) ? ' is-photo' : ''}`}
                        >
                          {categoryPhoto(category.name) ? (
                            <img
                              src={categoryPhoto(category.name)!}
                              alt=""
                              loading="lazy"
                              decoding="async"
                            />
                          ) : (
                            sample && <ProductImage product={sample} />
                          )}
                        </span>
                        <strong>{category.name}</strong>
                        <span className="category-tile-text">
                          {count(category.count)}
                          {brands.length
                            ? ` · ${brands
                                .slice(0, 3)
                                .map((brand) => brand.name)
                                .join(', ')}`
                            : ''}
                        </span>
                        <span className="category-tile-link">
                          Ver categoría <ArrowRightIcon size={16} />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>

          {summary.brands.length > 0 && (
            <section className="categories-band is-soft">
              <div className="container">
                <div className="categories-heading">
                  <div>
                    <h2>Marcas</h2>
                  </div>
                </div>
                <ul className="brand-tiles">
                  {summary.brands.slice(0, 8).map((brand) => (
                    <li key={brand.name}>
                      <Link to={byBrand(brand.name)}>
                        <i>
                          <ShieldIcon size={18} />
                        </i>
                        <span>
                          <strong>{brand.name}</strong>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          <div className="container">
            <section className="categories-cta" aria-labelledby="categories-cta-title">
              <div>
                <h2 id="categories-cta-title">¿No encuentras lo que necesitas?</h2>
                <p>Cuéntanos qué buscas y te ayudamos a cotizarlo.</p>
              </div>
              <div className="categories-cta-actions">
                <Link to="/contacto" className="is-teal">
                  <HeadsetIcon size={16} /> Consultar con un asesor
                </Link>
                <Link to="/catalogo">
                  Ver todo el catálogo <ArrowRightIcon size={14} />
                </Link>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
