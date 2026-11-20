import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/backoffice/PageHeader';
import { Pagination } from '../../components/shared/Pagination';
import { addToCart, cartTotal, setCartQuantity } from '../../lib/cart';
import { matchesQuery } from '../../lib/catalog';
import { api } from '../../services/api';
import { money } from '../../state';
import type { CartLine } from '../../types';
import { useData, Empty, ErrorBox, Loading } from '../../ui';

const day = (date: string) => date.split('-').reverse().join('/');
const emptyCustomer = { customerName: '', customerDocument: '', customerPhone: '' };

export function QuotesAdmin() {
  const catalog = useData(api.products);
  const [page, setPage] = useState(1);
  const list = useData(() => api.quotes(page), [page]);
  const [query, setQuery] = useState('');
  const [lines, setLines] = useState<CartLine[]>([]);
  const [customer, setCustomer] = useState(emptyCustomer);
  const [validDays, setValidDays] = useState('7');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');

  const matches =
    query.trim().length >= 2 && catalog.data
      ? catalog.data.filter((p) => p.active && matchesQuery(p, query)).slice(0, 8)
      : [];

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSaved('');
    if (!lines.length) return setError('Agrega al menos un producto.');
    if (customer.customerName.trim().length < 2) return setError('Escribe el nombre del cliente.');
    setBusy(true);
    try {
      const quote = await api.createQuote({
        ...customer,
        validDays: Number(validDays) || 7,
        items: lines.map((line) => ({ productId: line.product.id, quantity: line.quantity })),
      });
      setSaved(quote.code);
      setLines([]);
      setCustomer(emptyCustomer);
      setQuery('');
      if (page === 1) list.reload();
      else setPage(1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const field = (key: keyof typeof emptyCustomer, label: string) => (
    <label className="field">
      {label}
      <input
        value={customer[key]}
        onChange={(e) => setCustomer({ ...customer, [key]: e.target.value })}
      />
    </label>
  );

  return (
    <>
      <PageHeader title="Cotizaciones" description="Arma la lista, guárdala e imprime el PDF." />
      <form onSubmit={submit} noValidate className="bo-card form-stack">
        <h2>Nueva cotización</h2>
        {catalog.error ? (
          <ErrorBox message={catalog.error} retry={catalog.reload} />
        ) : (
          <label className="field">
            Buscar producto
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nombre, SKU o marca"
            />
          </label>
        )}
        {matches.length > 0 && (
          <ul className="bo-simple-list">
            {matches.map((product) => (
              <li key={product.id}>
                <span>
                  <strong>{product.name}</strong>
                  <small>
                    {product.sku} · {money(Number(product.price))} · stock {product.stock}
                  </small>
                </span>
                <button
                  type="button"
                  className="link-button"
                  onClick={() =>
                    // A quote may include products on order: stock does not limit it.
                    setLines((current) => addToCart(current, { ...product, stock: 100000 }))
                  }
                >
                  Agregar<span className="visually-hidden"> {product.name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {lines.length > 0 && (
          <>
            <ul className="bo-simple-list">
              {lines.map((line) => (
                <li key={line.product.id}>
                  <span>
                    <strong>{line.product.name}</strong>
                    <small>{money(Number(line.product.price))} c/u</small>
                  </span>
                  <input
                    type="number"
                    min={1}
                    value={line.quantity}
                    aria-label={`Cantidad de ${line.product.name}`}
                    onChange={(e) =>
                      setLines((current) =>
                        setCartQuantity(current, line.product.id, Number(e.target.value)),
                      )
                    }
                    style={{ width: '5em' }}
                  />
                  <button
                    type="button"
                    className="link-button"
                    onClick={() =>
                      setLines((current) => setCartQuantity(current, line.product.id, 0))
                    }
                  >
                    Quitar<span className="visually-hidden"> {line.product.name}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p>
              Total (IGV incluido): <strong>{money(cartTotal(lines))}</strong>
            </p>
          </>
        )}
        <div className="field-row">
          {field('customerName', 'Cliente')}
          {field('customerDocument', 'DNI o RUC (opcional)')}
          {field('customerPhone', 'Celular (opcional)')}
          <label className="field">
            Válida por (días)
            <input
              type="number"
              min={1}
              max={90}
              value={validDays}
              onChange={(e) => setValidDays(e.target.value)}
            />
          </label>
        </div>
        {error && (
          <p className="notice error" role="alert">
            {error}
          </p>
        )}
        {saved && (
          <p className="notice" role="status">
            {saved} guardada.
          </p>
        )}
        <div>
          <button className="button button-primary" disabled={busy}>
            {busy ? 'Guardando…' : 'Guardar cotización'}
          </button>
        </div>
      </form>

      <section className="bo-card" aria-labelledby="quotes-title">
        <h2 id="quotes-title">Guardadas</h2>
        {list.loading ? (
          <Loading />
        ) : list.error ? (
          <ErrorBox message={list.error} retry={list.reload} />
        ) : list.data?.items.length ? (
          <>
            <div className="table-wrap responsive-table">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Número</th>
                    <th scope="col">Cliente</th>
                    <th scope="col">Válida hasta</th>
                    <th scope="col" className="num">
                      Total
                    </th>
                    <th scope="col">
                      <span className="visually-hidden">Acciones</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {list.data.items.map((quote) => (
                    <tr key={quote.id}>
                      <td data-label="Número">{quote.code}</td>
                      <td data-label="Cliente">{quote.customerName}</td>
                      <td data-label="Válida hasta">{day(quote.validUntil)}</td>
                      <td data-label="Total" className="num">
                        {money(Number(quote.total))}
                      </td>
                      <td data-label="Acciones" className="num">
                        <a
                          className="link-button"
                          href={`/web-api/admin/quotes/${quote.id}/pdf`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          PDF<span className="visually-hidden"> de {quote.code}</span>
                        </a>{' '}
                        <Link
                          className="link-button"
                          to={`/admin/venta-directa?cotizacion=${quote.id}`}
                        >
                          Vender<span className="visually-hidden"> {quote.code}</span>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={list.data.page}
              pages={Math.max(1, Math.ceil(list.data.total / list.data.perPage))}
              onChange={setPage}
            />
          </>
        ) : (
          <Empty title="Sin cotizaciones" text="La primera aparecerá aquí." />
        )}
      </section>
    </>
  );
}
