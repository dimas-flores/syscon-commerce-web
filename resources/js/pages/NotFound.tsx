import { Link } from 'react-router-dom';
import { Empty } from '../ui';

export function NotFound() {
  return (
    <div className="container page">
      <h1 className="visually-hidden">Página no encontrada</h1>
      <Empty
        title="No encontramos esta página"
        text="La dirección que buscas no existe."
        action={
          <Link className="button button-primary" to="/">
            Volver al inicio
          </Link>
        }
      />
    </div>
  );
}
