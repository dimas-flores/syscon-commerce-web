import { useState, type FormEvent } from 'react';
import { PageHeader } from '../../components/backoffice/PageHeader';
import { Pagination } from '../../components/shared/Pagination';
import {
  DESTINATIONS,
  destinationLabel,
  movableUnits,
  movementLabel,
  movementRoute,
  transferError,
} from '../../lib/inventory';
import { formatDateTime } from '../../lib/orders';
import { api } from '../../services/api';
import type { DestinationStock, StockDestination } from '../../types';
import { useData, ErrorBox, Loading, Empty } from '../../ui';

const PER_PAGE = 20;

/** Moves units of one product between sale, internal use, warranty and demonstration. */
function TransferForm({
  row,
  onCancel,
  onSaved,
}: {
  row: DestinationStock;
  onCancel: () => void;
  onSaved: (message: string) => void;
}) {
  const [from, setFrom] = useState<StockDestination>('SALE');
  const [to, setTo] = useState<StockDestination>('WARRANTY');
  const [quantity, setQuantity] = useState('1');
  const [reason, setReason] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const movable = movableUnits(row, from);

  const check = (event: FormEvent) => {
    event.preventDefault();
    const found = transferError(row, from, to, quantity, reason);
    if (found) return setError(found);
    setError('');
    setConfirming(true);
  };
  const save = async () => {
    setBusy(true);
    setError('');
    try {
      const { movement } = await api.transferStock({
        productId: row.productId,
        from,
        to,
        quantity: Number(quantity),
        reason: reason.trim(),
      });
      onSaved(
        `Se movieron ${movement.quantity} × ${movement.name}: ${movementRoute(movement)}.` +
          (to === 'SALE' ? ' Ya se pueden comprar en la tienda.' : ''),
      );
    } catch (e) {
      setError((e as Error).message);
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  };
  const change =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setConfirming(false);
    };

  return (
    <form
      className="bo-card form-stack"
      onSubmit={check}
      noValidate
      aria-labelledby="transfer-title"
    >
      <h2 id="transfer-title">
        Transferir · {row.name} <small>{row.sku}</small>
      </h2>
      <p className="muted">
        Solo lo que está en <strong>venta</strong> se puede comprar en la tienda. De venta solo se
        mueven las unidades libres: las reservadas por pedidos no se tocan.
      </p>
      <div className="field-row">
        <label className="field">
          Desde
          <select
            value={from}
            onChange={(e) => {
              const next = e.target.value as StockDestination;
              change(setFrom)(next);
              // «Hacia» never offers the origin: move it off when they would collide.
              if (next === to) setTo(next === 'SALE' ? 'WARRANTY' : 'SALE');
            }}
          >
            {DESTINATIONS.map((destination) => (
              <option key={destination} value={destination}>
                {destinationLabel[destination]} ({movableUnits(row, destination)}
                {destination === 'SALE' ? ' libres' : ''})
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Hacia
          <select value={to} onChange={(e) => change(setTo)(e.target.value as StockDestination)}>
            {DESTINATIONS.filter((destination) => destination !== from).map((destination) => (
              <option key={destination} value={destination}>
                {destinationLabel[destination]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Cantidad
          <input
            type="number"
            min="1"
            max={movable}
            step="1"
            value={quantity}
            onChange={(e) => change(setQuantity)(e.target.value)}
          />
        </label>
      </div>
      <label className="field">
        Motivo
        <input
          value={reason}
          onChange={(e) => change(setReason)(e.target.value)}
          maxLength={255}
          placeholder="Ej.: cambio por garantía, equipo de exhibición, vuelve a la venta"
        />
      </label>
      {error && <ErrorBox message={error} />}
      {confirming ? (
        <div className="bo-confirm" role="alertdialog" aria-label="Confirmar transferencia">
          <span>
            Vas a mover{' '}
            <strong>
              {quantity} × {row.name}
            </strong>{' '}
            de {destinationLabel[from].toLowerCase()} a {destinationLabel[to].toLowerCase()}.
            {from === 'SALE' && ' Dejarán de estar a la venta.'}
            {to === 'SALE' && ' Quedarán a la venta en la tienda.'}
          </span>
          <span className="bo-inline-confirm">
            <button type="button" className="button button-primary" disabled={busy} onClick={save}>
              {busy ? 'Registrando…' : 'Confirmar transferencia'}
            </button>
            <button type="button" className="link-button" onClick={() => setConfirming(false)}>
              Revisar
            </button>
          </span>
        </div>
      ) : (
        <div className="form-actions">
          <button type="submit" className="button button-primary">
            Transferir
          </button>
          <button type="button" className="link-button" onClick={onCancel}>
            Cerrar
          </button>
        </div>
      )}
    </form>
  );
}

function MovementLog({ version }: { version: number }) {
  const [page, setPage] = useState(1);
  const [destination, setDestination] = useState<StockDestination | ''>('');
  const { data, loading, error, reload } = useData(
    () => api.stockMovements({ page, destination: destination || undefined }),
    [page, destination, version],
  );

  return (
    <section className="bo-card" aria-labelledby="movements-title">
      <h2 id="movements-title">Movimientos</h2>
      <div className="bo-filters bo-filters-compact">
        <label className="field">
          Destino
          <select
            value={destination}
            onChange={(e) => {
              setDestination(e.target.value as StockDestination | '');
              setPage(1);
            }}
          >
            <option value="">Todos</option>
            {DESTINATIONS.map((option) => (
              <option key={option} value={option}>
                {destinationLabel[option]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} retry={reload} />
      ) : data?.items.length ? (
        <>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Fecha</th>
                  <th scope="col">Producto</th>
                  <th scope="col">Movimiento</th>
                  <th scope="col" className="num">
                    Cantidad
                  </th>
                  <th scope="col">Motivo</th>
                  <th scope="col">Responsable</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((movement) => (
                  <tr key={movement.id}>
                    <td data-label="Fecha">{formatDateTime(movement.createdAt)}</td>
                    <td data-label="Producto">
                      <strong>{movement.name}</strong>
                      <small>{movement.sku}</small>
                    </td>
                    <td data-label="Movimiento">
                      <strong>{movementLabel[movement.kind]}</strong>
                      <small>{movementRoute(movement)}</small>
                    </td>
                    <td data-label="Cantidad" className="num">
                      {movement.quantity}
                    </td>
                    <td data-label="Motivo">{movement.reason}</td>
                    <td data-label="Responsable">{movement.createdBy ?? 'Sistema'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} pages={Math.ceil(data.total / PER_PAGE)} onChange={setPage} />
        </>
      ) : (
        <Empty
          title="Sin movimientos"
          text="Las compras, transferencias, ventas y ajustes aparecerán aquí."
        />
      )}
    </section>
  );
}

export function StockDestinationsAdmin() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<DestinationStock | null>(null);
  const [message, setMessage] = useState('');
  const [version, setVersion] = useState(0);
  const { data, loading, error, reload } = useData(
    () => api.destinationStock({ q: query || undefined, page }),
    [query, page, version],
  );

  return (
    <>
      <PageHeader
        title="Stock por destino"
        description="Unidades en venta, uso interno, garantía y demostración. Solo las de venta se pueden comprar en la tienda."
      />
      {message && (
        <p className="notice success" role="status">
          {message}
        </p>
      )}
      {selected && (
        <TransferForm
          key={selected.productId}
          row={selected}
          onCancel={() => setSelected(null)}
          onSaved={(text) => {
            setMessage(text);
            setSelected(null);
            setVersion((value) => value + 1);
          }}
        />
      )}
      <section className="bo-card" aria-labelledby="destinations-title">
        <h2 id="destinations-title">Productos</h2>
        <form
          role="search"
          className="bo-filters bo-filters-compact"
          onSubmit={(event) => {
            event.preventDefault();
            setQuery(search.trim());
            setPage(1);
          }}
        >
          <label className="field">
            Buscar
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onBlur={() => {
                if (search.trim() !== query) {
                  setQuery(search.trim());
                  setPage(1);
                }
              }}
              placeholder="Nombre o SKU"
              maxLength={100}
            />
          </label>
        </form>
        {loading ? (
          <Loading />
        ) : error ? (
          <ErrorBox message={error} retry={reload} />
        ) : data?.items.length ? (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Producto</th>
                    <th scope="col" className="num">
                      Venta
                    </th>
                    <th scope="col" className="num">
                      Reservado
                    </th>
                    <th scope="col" className="num">
                      Uso interno
                    </th>
                    <th scope="col" className="num">
                      Garantía
                    </th>
                    <th scope="col" className="num">
                      Demostración
                    </th>
                    <th scope="col" className="num">
                      Total
                    </th>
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
                        <small>{row.sku}</small>
                      </td>
                      <td data-label="Venta" className="num">
                        {row.sale}
                        <small>{row.available} libres</small>
                      </td>
                      <td data-label="Reservado" className="num">
                        {row.reserved}
                      </td>
                      <td data-label="Uso interno" className="num">
                        {row.internalUse}
                      </td>
                      <td data-label="Garantía" className="num">
                        {row.warranty}
                      </td>
                      <td data-label="Demostración" className="num">
                        {row.demo}
                      </td>
                      <td data-label="Total" className="num">
                        <strong>{row.total}</strong>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="link-button"
                          onClick={() => {
                            setMessage('');
                            setSelected(row);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          disabled={row.total - row.reserved < 1}
                          aria-label={`Transferir ${row.name}`}
                        >
                          Transferir
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} pages={Math.ceil(data.total / PER_PAGE)} onChange={setPage} />
          </>
        ) : (
          <Empty
            title={query ? 'Sin resultados' : 'Sin productos'}
            text={
              query ? `No hay productos que coincidan con «${query}».` : 'Aún no hay productos.'
            }
          />
        )}
      </section>
      <MovementLog version={version} />
    </>
  );
}
