import { publicBrand, publicProductCode } from '../../lib/productPresentation';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAccountPath } from '../../hooks/useAccountPath';
import { cartAvailability, cartTotal, cartUnits } from '../../lib/cart';
import { money, useShop } from '../../state';
import type { Product } from '../../types';
import { ProductImage } from '../ProductImage';
import { CheckIcon, CloseIcon, ShieldIcon, TruckIcon } from '../icons';
import { isServicePlan } from '../../lib/servicePlans';

type Request = { product: Product; quantity: number };
type ConfirmAdd = (product: Product, quantity?: number) => void;

const Context = createContext<ConfirmAdd | null>(null);

/** Adds a product to the order and opens the window that confirms it. */
export function useConfirmAdd() {
  const value = useContext(Context);
  if (!value) throw new Error('AddToCartProvider missing');
  return value;
}

/**
 * Every "Agregar" button goes through here: the product is added at once (the customer already
 * decided) and the window confirms it, with "Seguir comprando", "Ver carrito" and "Ir a pagar".
 * Only when nothing can be added (sold out, stock limit reached) does it explain why instead.
 */
export function AddToCartProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<Request | null>(null);
  const confirmAdd: ConfirmAdd = (product, quantity = 1) => {
    if (isServicePlan(product)) return;
    setRequest({ product, quantity: Math.max(1, Math.floor(quantity)) });
  };
  return (
    <Context.Provider value={confirmAdd}>
      {children}
      {request && (
        <AddToCartDialog
          key={request.product.id}
          request={request}
          onClose={() => setRequest(null)}
        />
      )}
    </Context.Provider>
  );
}

function AddToCartDialog({ request, onClose }: { request: Request; onClose: () => void }) {
  const accountPath = useAccountPath();
  const { cart, add } = useShop();
  const dialog = useRef<HTMLDialogElement>(null);
  const { product } = request;
  const { remaining } = cartAvailability(cart, product);
  const [added, setAdded] = useState(0);
  // Guards the add against React running the effect twice in development.
  const done = useRef(false);

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    if (!done.current && remaining > 0 && product.active) {
      done.current = true;
      const quantity = Math.min(request.quantity, remaining);
      add(product, quantity);
      setAdded(quantity);
    }
    return () => element?.close();
    // Runs once per opened window: the request does not change while it is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const price = Number(product.price);
  const details = [product.category, publicBrand(product)].filter(Boolean).join(' · ');

  return (
    <dialog
      ref={dialog}
      className="add-dialog"
      aria-labelledby="add-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        // A click on the backdrop (the dialog element itself) closes the window.
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="add-dialog-card">
        <header className="add-dialog-head">
          <h2 id="add-dialog-title">
            {added ? (
              <>
                <CheckIcon size={18} /> Producto agregado a tu pedido
              </>
            ) : (
              'No pudimos agregar este producto'
            )}
          </h2>
          <button type="button" className="add-dialog-close" onClick={onClose} aria-label="Cerrar">
            <CloseIcon />
          </button>
        </header>

        <div className="add-dialog-product">
          <span className="add-dialog-media">
            <ProductImage product={product} />
          </span>
          <div>
            {details && <p className="add-dialog-cat">{details}</p>}
            <h3>{product.name}</h3>
            <code>Código: {publicProductCode(product)}</code>
          </div>
        </div>

        {added ? (
          <dl className="add-dialog-summary">
            <div>
              <dt>Agregaste</dt>
              <dd>
                {added} {added === 1 ? 'unidad' : 'unidades'} · {money(price * added)}
              </dd>
            </div>
            <div>
              <dt>Tu carrito</dt>
              <dd>
                {cartUnits(cart)} {cartUnits(cart) === 1 ? 'unidad' : 'unidades'}
              </dd>
            </div>
            <div className="is-total">
              <dt>Total estimado</dt>
              <dd>{money(cartTotal(cart))}</dd>
            </div>
          </dl>
        ) : (
          <p className="notice" role="status">
            {!product.active
              ? 'Este producto ya no está disponible.'
              : product.stock < 1
                ? 'Este producto no está disponible por ahora.'
                : 'Alcanzaste la cantidad máxima disponible para este producto.'}
          </p>
        )}

        <ul className="add-dialog-notes">
          <li>
            <ShieldIcon size={14} /> Precio con IGV incluido
          </li>
          <li>
            <TruckIcon size={14} /> Retiro en tienda sin costo
          </li>
        </ul>

        <footer className="add-dialog-actions">
          {added ? (
            <>
              <button type="button" className="is-text" onClick={onClose}>
                Seguir comprando
              </button>
              <Link to={accountPath('/carrito')} className="is-soft" onClick={onClose}>
                Ver carrito
              </Link>
              <Link to="/checkout" className="is-primary" onClick={onClose}>
                Ir a pagar
              </Link>
            </>
          ) : (
            <Link to="/catalogo" className="is-primary" onClick={onClose}>
              Ver otros productos
            </Link>
          )}
        </footer>
      </div>
    </dialog>
  );
}
