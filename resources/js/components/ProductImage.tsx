import { useState } from 'react';
import { categoryIcon } from '../lib/categoryIcon';
import type { Product } from '../types';

/**
 * Photos in the platform's products/referencial folder are stock photos: they only get the
 * full-frame crop (no visible label).
 */
export const isReferencePhoto = (url?: string | null) =>
  Boolean(url && /\/images\/products\/referencial\//.test(url));

/** Product photo; without one (or if it fails to load) the icon of its category and its brand. */
export function ProductImage({
  product,
  loading = 'lazy',
}: {
  product: Product;
  loading?: 'lazy' | 'eager';
}) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const source = product.imageUrl;
  const reference = isReferencePhoto(source);
  return source && failedSource !== source ? (
    <>
      <img
        src={source}
        alt={product.name}
        loading={loading}
        className={reference ? 'is-reference-photo' : undefined}
        onError={() => setFailedSource(source)}
      />
    </>
  ) : (
    <span className="image-fallback">
      <img src={categoryIcon(product.category ?? '')} alt="" />
      {product.brand && <small>{product.brand}</small>}
    </span>
  );
}
