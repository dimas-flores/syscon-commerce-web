import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { catalogParams } from '../../lib/catalog';
import { groupCategories } from '../../lib/categoryMenu';
import { api } from '../../services/api';
import { useData } from '../../ui';
import { ChevronRightIcon } from '../icons';

const categoryUrl = (name: string) =>
  `/catalogo?${catalogParams.category}=${encodeURIComponent(name)}`;

/**
 * "Categorías" of the main navigation: one panel with every category under its family. Opens on
 * hover or click; Escape closes it and returns the focus to the button.
 */
export function CategoryMenu() {
  const { data } = useData(api.categories);
  const families = groupCategories(data ?? []);
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const closeTimer = useRef<number | undefined>(undefined);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => setOpen(false), [location.pathname, location.search]);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        root.current?.querySelector<HTMLButtonElement>('.category-menu-toggle')?.focus();
      }
    };
    const onClick = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onClick);
    };
  }, [open]);

  const show = () => {
    window.clearTimeout(closeTimer.current);
    setOpen(true);
  };
  const hide = () => {
    closeTimer.current = window.setTimeout(() => setOpen(false), 180);
  };

  return (
    <div className="category-menu" ref={root} onMouseEnter={show} onMouseLeave={hide}>
      <button
        type="button"
        className={`category-menu-toggle${location.pathname === '/categorias' ? ' active' : ''}`}
        aria-expanded={open}
        aria-controls="category-menu-panel"
        // The pointer already opened it on hover; the keyboard (detail 0) toggles it.
        onClick={(event) => (event.detail === 0 ? setOpen((value) => !value) : show())}
      >
        Categorías
        <svg viewBox="0 0 12 8" width="10" height="7" aria-hidden="true">
          <path d="M1 1.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </button>
      {/* Every category in one panel, under its family heading: no second panel to open. */}
      {open && (
        <div id="category-menu-panel" className="category-menu-panel is-flat">
          <div className="category-menu-columns">
            {families.map((family) => (
              <section key={family.name} aria-label={family.name}>
                <p>{family.name}</p>
                <ul>
                  {family.categories.map((category) => (
                    <li key={category}>
                      <Link to={categoryUrl(category)}>{category}</Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <Link className="category-menu-all" to="/categorias">
            Ver todas las categorías <ChevronRightIcon size={16} />
          </Link>
        </div>
      )}
    </div>
  );
}
