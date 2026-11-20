import { Link } from 'react-router-dom';
import { useQuote } from '../../lib/quote';

/** Keeps the list in sight while the visitor keeps choosing. */
export function QuoteBar() {
  const { lines, units } = useQuote();
  if (!lines.length) return null;
  return (
    <aside className="quote-bar" aria-label="Tu cotización">
      <span role="status">
        {units} {units === 1 ? 'producto' : 'productos'} en tu cotización
      </span>
      <Link className="button button-primary" to="/cotizacion">
        Revisar y enviar
      </Link>
    </aside>
  );
}
