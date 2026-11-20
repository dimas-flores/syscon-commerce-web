import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { useData, ErrorBox, Loading } from '../../ui';

export type PriceRange = { upTo: string | null; margin: string };

/** Editable margins by cost: the first range that covers the cost wins. */
export function PriceRanges({ onChange }: { onChange: () => void }) {
  const { data, loading, error, reload } = useData(api.priceRanges);
  const [rows, setRows] = useState<PriceRange[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (data) setRows(data);
  }, [data]);

  const edit = (index: number, patch: Partial<PriceRange>) => {
    setMessage('');
    setRows(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };
  const save = async () => {
    setBusy(true);
    setMessage('');
    try {
      setRows(await api.savePriceRanges(rows));
      setMessage('Rangos guardados.');
      onChange();
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="bo-card" aria-labelledby="pricing-ranges-title">
      <h2 id="pricing-ranges-title">Márgenes por rango de costo</h2>
      <p className="catalog-count">
        Se aplica antes que el margen por categoría. Deja “Hasta” vacío en el último rango.
      </p>
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} retry={reload} />
      ) : (
        <>
          {rows.map((row, index) => (
            <div className="field-row" key={index}>
              <label className="field">
                Hasta S/ (costo)
                <input
                  inputMode="decimal"
                  value={row.upTo ?? ''}
                  placeholder="Sin tope"
                  onChange={(event) => edit(index, { upTo: event.target.value || null })}
                />
              </label>
              <label className="field">
                Margen %
                <input
                  inputMode="decimal"
                  value={row.margin}
                  onChange={(event) => edit(index, { margin: event.target.value })}
                />
              </label>
              <button
                type="button"
                className="link-button"
                onClick={() => setRows(rows.filter((_, i) => i !== index))}
              >
                Quitar
              </button>
            </div>
          ))}
          {message && <p role="status">{message}</p>}
          <button
            type="button"
            className="button button-secondary"
            onClick={() => setRows([...rows, { upTo: null, margin: '' }])}
          >
            Agregar rango
          </button>{' '}
          <button type="button" className="button button-primary" disabled={busy} onClick={save}>
            {busy ? 'Guardando…' : 'Guardar rangos'}
          </button>
        </>
      )}
    </section>
  );
}
