import { useState, type FormEvent } from 'react';

export type FormField = {
  name: string;
  label: string;
  type?: 'text' | 'date' | 'number';
  options?: [string, string][];
  optional?: boolean;
  initial?: string;
};

/** Short form for the after-sales screens; the server validates the values. */
export function RecordForm({
  title,
  fields,
  save,
}: {
  title: string;
  fields: FormField[];
  save: (values: Record<string, string>) => Promise<unknown>;
}) {
  const empty = () => Object.fromEntries(fields.map((f) => [f.name, f.initial ?? '']));
  const [values, setValues] = useState<Record<string, string>>(empty);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const missing = fields.find((f) => !f.optional && !values[f.name]?.trim());
    if (missing) return setMessage({ text: `Completa: ${missing.label}.`, error: true });
    setBusy(true);
    setMessage(null);
    try {
      await save(values);
      setValues(empty());
      setMessage({ text: 'Guardado.', error: false });
    } catch (e) {
      setMessage({ text: (e as Error).message, error: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="bo-card form-stack">
      <h2>{title}</h2>
      <div className="bo-record-fields">
        {fields.map((f) => (
          <label key={f.name} className="field">
            {f.label}
            {f.optional ? ' (opcional)' : ''}
            {f.options ? (
              <select
                value={values[f.name]}
                onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
              >
                {f.options.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type={f.type ?? 'text'}
                value={values[f.name]}
                onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
              />
            )}
          </label>
        ))}
      </div>
      {message && (
        <p
          className={message.error ? 'notice error' : 'notice'}
          role={message.error ? 'alert' : 'status'}
        >
          {message.text}
        </p>
      )}
      <div>
        <button className="button button-primary" disabled={busy}>
          {busy ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </form>
  );
}
