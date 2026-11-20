import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Pagination } from '../shared/Pagination';
import { api } from '../../services/api';
import { useData, ErrorBox, Loading, Empty } from '../../ui';

export type ExitRow = {
  productId: string;
  sku: string;
  name: string;
  purchased: number;
  sold: number;
  invoiced: number;
  withoutInvoice: number;
  office: number;
  remaining: number;
};

const columns: [keyof ExitRow, string][] = [
  ['purchased', 'Comprado'],
  ['sold', 'Vendido'],
  ['invoiced', 'Con comprobante'],
  ['withoutInvoice', 'Sin comprobante'],
  ['office', 'Oficina'],
  ['remaining', 'Queda'],
];

export type ExitTotals = Pick<ExitRow, 'purchased' | 'sold' | 'withoutInvoice' | 'office'> & {
  restock?: number;
};

const totals: [keyof ExitTotals, string][] = [
  ['purchased', 'Comprado'],
  ['sold', 'Vendido'],
  ['withoutInvoice', 'Sin comprobante'],
  ['office', 'En oficina'],
  ['restock', 'Por reponer'],
];

/** Per product: what was bought, what already left and what is still in the store. */
export function ExitControl() {
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useData(() => api.inventorySummary(page), [page]);

  return (
    <section className="bo-card" aria-labelledby="exit-control-title">
      <h2 id="exit-control-title">Control de salidas</h2>
      <p className="catalog-count">Lo comprado, lo vendido y lo que queda de cada producto.</p>
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} retry={reload} />
      ) : data?.items.length ? (
        <>
          {data.totals ? (
            <dl className="bo-exit-totals">
              {totals.map(([key, label]) => (
                <div key={key}>
                  <dt>{label}</dt>
                  <dd>{data.totals?.[key]}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          <div className="table-wrap responsive-table">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Producto</th>
                  {columns.map(([key, label]) => (
                    <th key={key} scope="col" className="num">
                      {label}
                    </th>
                  ))}
                  <th scope="col">
                    <span className="visually-hidden">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((row) => (
                  <tr key={row.productId}>
                    <td data-label="Producto">
                      <strong>{row.name}</strong>
                      <small>SKU {row.sku}</small>
                    </td>
                    {columns.map(([key, label]) => (
                      <td key={key} data-label={label} className="num">
                        {row[key]}
                        {key === 'remaining' && row.remaining <= 2 ? (
                          <span className="bo-state is-alert"> Reponer</span>
                        ) : null}
                      </td>
                    ))}
                    <td data-label="Salida" className="num">
                      {row.remaining > 0 ? (
                        <Link
                          className="link-button"
                          to={`/admin/venta-directa?buscar=${encodeURIComponent(row.sku)}`}
                        >
                          Dar salida<span className="visually-hidden"> de {row.name}</span>
                        </Link>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={data.page}
            pages={Math.max(1, Math.ceil(data.total / data.perPage))}
            onChange={setPage}
          />
        </>
      ) : (
        <Empty
          title="Sin movimientos"
          text="Registra una compra para empezar."
          action={
            <Link className="button button-primary" to="/admin/compras">
              Registrar compra
            </Link>
          }
        />
      )}
    </section>
  );
}
