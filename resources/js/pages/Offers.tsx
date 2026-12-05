import { Navigate, useSearchParams } from 'react-router-dom';
import { useAccountPath } from '../hooks/useAccountPath';

/**
 * There is no offers section: old "/ofertas" links land on the plain catalog instead of a page
 * that promises discounts it does not have.
 */
export function Offers() {
  const accountPath = useAccountPath();
  const [params] = useSearchParams();
  const search = params.toString();
  return (
    <Navigate
      replace
      to={{ pathname: accountPath('/catalogo'), search: search ? `?${search}` : '' }}
    />
  );
}
