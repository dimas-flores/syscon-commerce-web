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
  sizes = '(max-width: 700px) 50vw, 300px',
}: {
  product: Product;
  loading?: 'lazy' | 'eager';
  /** Width the photo is shown at; cards use the default, the product page passes a larger one. */
  sizes?: string;
}) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const source = product.imageUrl;
  const reference = isReferencePhoto(source);
  // Stock photos come in two widths: phones and cards do not need to download the 900 px one.
  const small =
    reference && source?.endsWith('.webp') ? source.replace(/\.webp$/, '-450.webp') : null;
  return source && failedSource !== source ? (
    <>
      <img
        src={source}
        srcSet={small ? `${small} 450w, ${source} 900w` : undefined}
        sizes={small ? sizes : undefined}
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
