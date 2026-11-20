import { useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import filterIcon from '../../../images/catalog/filter.svg';
import {
  catalogParams,
  normalize,
  type CatalogFilters,
  type CatalogGroup,
} from '../../lib/catalog';
import { money } from '../../state';
import { ArrowRightIcon, CloseIcon, SearchIcon } from '../icons';
import '../../../css/products.css';
import { useAccountPath } from '../../hooks/useAccountPath';

type Change = (changes: Record<string, string>, replace?: boolean) => void;

function Block({
  title,
  children,
  open = false,
}: {
  title: string;
  children: ReactNode;
  open?: boolean;
}) {
  return (
    <details className="side-block" open={open}>
      <summary>{title}</summary>
      {children}
    </details>
  );
}

function Option({
  label,
  checked,
  onChange,
  strong,
}: {
  label: ReactNode;
  checked: boolean;
  onChange: () => void;
  strong?: boolean;
}) {
  return (
    <label className={`side-option${checked ? ' is-checked' : ''}${strong ? ' is-strong' : ''}`}>
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span>{label}</span>
    </label>
  );
}

/**
 * Filter panel of Figma "Client / Productos": categories, price range with a dual slider,
 * brands with their own search and availability, plus the corporate desk banner.
 * On small screens it is a full-screen panel that `open` shows and `onClose` hides.
 */
export function CatalogSidebar({
  filters,
  categories,
  brands,
  priceBounds,
  results,
  features = [],
  open,
  onChange,
  onClose,
}: {
  filters: CatalogFilters;
  categories: CatalogGroup[];
  brands: CatalogGroup[];
  priceBounds: [number, number];
  results: number;
  features?: { key: string; label: string; count: number }[];
  open: boolean;
  onChange: Change;
  onClose: () => void;
}) {
  const [brandQuery, setBrandQuery] = useState('');
  const [allCategories, setAllCategories] = useState(false);
  const visibleCategories = allCategories
    ? categories
    : categories.filter((category, index) => index < 5 || category.name === filters.category);
  const accountPath = useAccountPath();
  const [min, max] = priceBounds;
  const low = Math.max(min, Math.min(max, filters.minPrice ?? min));
  const high = Math.max(low, Math.max(min, Math.min(max, filters.maxPrice ?? max)));
  const span = Math.max(max - min, 1);
  const shownBrands = brands.filter((brand) =>
    normalize(brand.name).includes(normalize(brandQuery)),
  );
  const price = (key: string, value: number, bound: number) =>
    onChange({ [key]: value === bound ? '' : String(value) }, true);

  const panel = (
    <aside
      id="catalog-filters"
      className={`catalog-side${open ? ' is-open' : ''}`}
      aria-label="Filtros del catálogo"
    >
      <div className="side-card">
        <div className="side-head">
          <h2>
            <img src={filterIcon} alt="" /> Filtros
          </h2>
          <button
            type="button"
            className="side-close"
            onClick={onClose}
            aria-label="Cerrar filtros"
          >
            <CloseIcon />
          </button>
        </div>
        <Block title="Categorías" open>
          <Option
            label="Todos"
            checked={!filters.category}
            strong
            onChange={() => onChange({ [catalogParams.category]: '' })}
          />
          {visibleCategories.map((category) => (
            <Option
              key={category.name}
              label={category.name}
              checked={filters.category === category.name}
              onChange={() =>
                onChange({
                  [catalogParams.category]: filters.category === category.name ? '' : category.name,
                })
              }
            />
          ))}
          {categories.length > 5 && (
            <button
              type="button"
              className="side-show-categories"
              aria-expanded={allCategories}
              onClick={() => setAllCategories(!allCategories)}
            >
              {allCategories
                ? 'Ver menos categorías'
                : `Ver todas las categorías (${categories.length})`}
            </button>
          )}
        </Block>
        <Block title="Precio" open={filters.minPrice !== null || filters.maxPrice !== null}>
          <p className="side-price-summary">
            {money(filters.minPrice ?? min)} – {money(filters.maxPrice ?? max)}
          </p>
          <div
            className="side-range"
            style={{
              ['--from' as string]: `${((low - min) / span) * 100}%`,
              ['--to' as string]: `${((high - min) / span) * 100}%`,
            }}
          >
            <input
              type="range"
              aria-label="Precio mínimo"
              min={min}
              max={max}
              value={low}
              onChange={(event) =>
                price(catalogParams.minPrice, Math.min(Number(event.target.value), high), min)
              }
            />
            <input
              type="range"
              aria-label="Precio máximo"
              min={min}
              max={max}
              value={high}
              onChange={(event) =>
                price(catalogParams.maxPrice, Math.max(Number(event.target.value), low), max)
              }
            />
          </div>
          <details className="side-price-manual">
            <summary>Escribir un rango</summary>
            <div className="side-price">
              <label>
                MÍNIMO
                <span>
                  S/
                  <input
                    type="number"
                    min={0}
                    value={filters.minPrice ?? ''}
                    placeholder={String(min)}
                    onChange={(event) =>
                      onChange({ [catalogParams.minPrice]: event.target.value }, true)
                    }
                  />
                </span>
              </label>
              <label>
                MÁXIMO
                <span>
                  S/
                  <input
                    type="number"
                    min={0}
                    value={filters.maxPrice ?? ''}
                    placeholder={String(max)}
                    onChange={(event) =>
                      onChange({ [catalogParams.maxPrice]: event.target.value }, true)
                    }
                  />
                </span>
              </label>
            </div>
          </details>
        </Block>
        {(brands.length > 0 || filters.brand) && (
          <Block title="Marca" open={Boolean(filters.brand)}>
            <label className="side-search">
              <SearchIcon size={14} />
              <span className="visually-hidden">Buscar marca</span>
              <input
                type="search"
                placeholder="Buscar marca..."
                value={brandQuery}
                onChange={(event) => setBrandQuery(event.target.value)}
              />
            </label>
            <div className="side-scroll">
              {shownBrands.map((brand) => (
                <Option
                  key={brand.name}
                  label={brand.name}
                  checked={filters.brand === brand.name}
                  onChange={() =>
                    onChange({
                      [catalogParams.brand]: filters.brand === brand.name ? '' : brand.name,
                    })
                  }
                />
              ))}
            </div>
          </Block>
        )}
        {features.length > 0 && (
          <Block title="Características" open={Boolean(filters.feature)}>
            {features.map((item) => (
              <Option
                key={item.key}
                label={`${item.label} (${item.count})`}
                checked={filters.feature === item.key}
                onChange={() =>
                  onChange({
                    [catalogParams.feature]: filters.feature === item.key ? '' : item.key,
                  })
                }
              />
            ))}
          </Block>
        )}
        <Block title="Disponibilidad" open={filters.onlyAvailable}>
          <Option
            label={
              <>
                <i className="side-dot" aria-hidden="true" /> Solo disponibles
              </>
            }
            checked={filters.onlyAvailable}
            onChange={() =>
              onChange({ [catalogParams.onlyAvailable]: filters.onlyAvailable ? '' : '1' })
            }
          />
        </Block>
      </div>
      <div className="side-desk">
        <h2>¿Compras por volumen?</h2>
        <span>Precio por cantidad y factura para tu empresa.</span>
        <Link
          to={`${accountPath('/contacto')}?${new URLSearchParams({ proyecto: 'una compra por volumen' })}#formulario`}
        >
          Cotizar por volumen <ArrowRightIcon size={14} />
        </Link>
      </div>
      <div className="side-apply">
        <button type="button" onClick={onClose}>
          Ver {results} {results === 1 ? 'producto' : 'productos'}
        </button>
      </div>
    </aside>
  );
  return open ? createPortal(panel, document.body) : panel;
}
