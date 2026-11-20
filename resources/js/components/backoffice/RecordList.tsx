import { useState, type ReactNode } from 'react';
import { Pagination } from '../shared/Pagination';
import type { AdminPage } from '../../types';
import { useData, Empty, ErrorBox, Loading } from '../../ui';

/** Searchable, paginated table used by the after-sales screens. */
export function RecordList<T extends { id: string }>({
  title,
  version,
  load,
  columns,
}: {
  title: string;
  /** Change it to read the list again after saving. */
  version: number;
  load: (page: number, q: string) => Promise<AdminPage<T>>;
  columns: [string, (item: T, reload: () => void) => ReactNode][];
}) {
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const { data, loading, error, reload } = useData(() => load(page, q), [page, q, version]);

  return (
    <section className="bo-card form-stack">
      <h2>{title}</h2>
      <label className="field">
        Buscar
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
      </label>
      {loading && !data ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} retry={reload} />
      ) : data?.items.length ? (
        <>
          <div className="table-wrap responsive-table">
            <table className="data-table">
              <thead>
                <tr>
                  {columns.map(([label]) => (
                    <th key={label} scope="col">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.items.map((item) => (
                  <tr key={item.id}>
                    {columns.map(([label, render]) => (
                      <td key={label} data-label={label}>
                        {render(item, reload)}
                      </td>
                    ))}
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
        <Empty title="Sin registros" text="Lo que guardes aparecerá aquí." />
      )}
    </section>
  );
}
