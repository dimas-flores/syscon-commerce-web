import { useState, type ChangeEvent } from 'react';
import { downloadCsv, toCsv } from '../../lib/csv';
import { readCostFile, type CostRow } from '../../lib/priceImport';
import { api } from '../../services/api';
import { money } from '../../state';
import { ErrorBox } from '../../ui';

export type CostResult = {
  items: {
    sku: string;
    name: string | null;
    cost: string;
    currentPrice: string | null;
    newPrice: string | null;
    status: 'OK' | 'NOT_FOUND' | 'NO_MARGIN';
  }[];
  updated: number;
};

const SHOWN = 50;

/** Supplier list (Excel or CSV): preview the prices the margins give, then apply them all. */
export function PriceImport() {
  const [rows, setRows] = useState<CostRow[]>([]);
  const [preview, setPreview] = useState<CostResult | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await action();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const choose = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setPreview(null);
    void run(async () => {
      const read = await readCostFile(file);
      setPreview(await api.importCosts(read, false));
      setRows(read);
    });
  };
  const template = () =>
    run(async () => {
      const products = await api.adminProducts();
      downloadCsv(
        'lista-de-costos.csv',
        toCsv(
          ['sku', 'nombre', 'costo', 'descripcion', 'imagen'],
          products.filter((p) => p.active).map((p) => [p.sku, p.name, '', '', '']),
        ),
      );
    });
  const apply = () =>
    run(async () => {
      const { updated } = await api.importCosts(rows, true);
      setPreview(null);
      setMessage(`Listo: se actualizó el precio de ${updated} productos.`);
    });

  const ready = preview?.items.filter((item) => item.status === 'OK') ?? [];
  const missing = preview?.items.filter((item) => item.status === 'NOT_FOUND') ?? [];
  const noMargin = (preview?.items.length ?? 0) - ready.length - missing.length;

  return (
    <section className="bo-card form-stack" aria-labelledby="price-import-title">
      <h2 id="price-import-title">Cargar lista de costos</h2>
      <p className="catalog-count">
        Excel (.xlsx) o CSV con las columnas <strong>sku</strong> y <strong>costo</strong> (soles,
        con IGV). Las filas sin costo no cambian. Opcionales: <strong>descripcion</strong> e{' '}
        <strong>imagen</strong> (enlace https). Guarda primero tus márgenes: con ellos se calcula
        cada precio.
      </p>
      <label className="field">
        Archivo
        <input type="file" accept=".xlsx,.csv" onChange={choose} disabled={busy} />
      </label>
      <button type="button" className="link-button" onClick={template} disabled={busy}>
        Descargar plantilla con mis productos
      </button>
      {error && <ErrorBox message={error} />}
      {message && (
        <p className="notice success" role="status">
          {message}
        </p>
      )}
      {preview && (
        <>
          <p role="status">
            <strong>{ready.length}</strong> precios por actualizar.
            {noMargin > 0 && ` ${noMargin} sin margen que los cubra.`}
            {missing.length > 0 &&
              ` ${missing.length} códigos no existen en la tienda: ${missing
                .slice(0, 8)
                .map((item) => item.sku)
                .join(', ')}${missing.length > 8 ? '…' : ''}.`}
          </p>
          {ready.length > 0 && (
            <div className="table-wrap responsive-table">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Producto</th>
                    <th scope="col" className="num">
                      Costo
                    </th>
                    <th scope="col" className="num">
                      Precio actual
                    </th>
                    <th scope="col" className="num">
                      Precio nuevo
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {ready.slice(0, SHOWN).map((item) => (
                    <tr key={item.sku}>
                      <td data-label="Producto">
                        <strong>{item.name}</strong>
                        <small>SKU {item.sku}</small>
                      </td>
                      <td data-label="Costo" className="num">
                        {money(Number(item.cost))}
                      </td>
                      <td data-label="Precio actual" className="num">
                        {money(Number(item.currentPrice))}
                      </td>
                      <td data-label="Precio nuevo" className="num">
                        <strong>{money(Number(item.newPrice))}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {ready.length > SHOWN && (
            <p className="muted">
              Se muestran {SHOWN} de {ready.length}.
            </p>
          )}
          <div className="form-actions">
            <button
              type="button"
              className="button button-primary"
              disabled={busy || !ready.length}
              onClick={apply}
            >
              {busy ? 'Aplicando…' : `Aplicar ${ready.length} precios`}
            </button>
            <button type="button" className="link-button" onClick={() => setPreview(null)}>
              Cancelar
            </button>
          </div>
        </>
      )}
    </section>
  );
}
