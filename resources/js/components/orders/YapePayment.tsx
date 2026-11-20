import { useState, type FormEvent } from 'react';
import { money } from '../../state';
import { ErrorBox } from '../../ui';

/** Formats a 9-digit Peruvian mobile number as 987 654 321. */
export function formatYapePhone(phone: string) {
  const digits = phone.replace(/\D/g, '');
  return digits.length === 9 ? digits.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3') : phone;
}

/** Valid Yape operation number: digits only, as shown in the Yape receipt. */
export function validYapeOperation(value: string) {
  return /^[0-9]{4,20}$/.test(value.trim());
}

/**
 * Yape directo: the customer pays from their Yape app to the store's number and reports the
 * operation number. Staff confirm it in Pagos; until then the order stays pending.
 */
export function YapePayment({
  phone,
  holder,
  amount,
  onReport,
}: {
  phone: string;
  holder: string;
  amount: number;
  onReport: (operation: string) => Promise<void>;
}) {
  const [operation, setOperation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (!validYapeOperation(operation)) {
      setError(
        'Escribe el número de operación tal como aparece en tu constancia de Yape (solo números).',
      );
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onReport(operation.trim());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="payment-instructions yape-payment" onSubmit={submit}>
      <strong>Pagar con Yape</strong>
      <ol>
        <li>
          Abre Yape y yapea <b>{money(amount)}</b> al número <b>{formatYapePhone(phone)}</b>
          {holder && (
            <>
              {' '}
              a nombre de <b>{holder}</b>
            </>
          )}
          .
        </li>
        <li>Copia el número de operación de la constancia y escríbelo aquí.</li>
      </ol>
      <label className="field">
        Número de operación
        <input
          inputMode="numeric"
          autoComplete="off"
          maxLength={20}
          value={operation}
          onChange={(event) => setOperation(event.target.value.replace(/\D/g, ''))}
          placeholder="Ej. 12345678"
        />
        <small>Confirmamos tu pago apenas verificamos el abono en Yape.</small>
      </label>
      {error && <ErrorBox message={error} />}
      <button type="submit" className="flow-button" disabled={busy}>
        {busy ? 'Enviando…' : 'Ya yapeé, enviar número de operación'}
      </button>
    </form>
  );
}
