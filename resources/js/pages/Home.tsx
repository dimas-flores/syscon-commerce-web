import { useMemo } from 'react';
import {
  CameraCarousel,
  CategoryCarousel,
  HomeHero,
  ProductRail,
  TrustStrip,
} from '../components/home/HomeSections';
import { FiconBanner } from '../components/home/FiconBanner';
import { groupProducts, normalize, pickFeatured } from '../lib/catalog';
import { api } from '../services/api';
import type { Product } from '../types';
import { useData, ErrorBox, Loading, Empty } from '../ui';

const isCamera = (product: Product) => /^(cam\b|c[aá]mara)/i.test(product.name);

/** In stock first, then from the lowest price. */
const inCategories = (products: Product[], pattern: RegExp) =>
  products
    .filter((product) => pattern.test(normalize(product.category ?? '')))
    .sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0) || Number(a.price) - Number(b.price));

/** Product carousels shown before the Ficon banner; categories match by name. The rest of the catalog
 * is one click away in the category row, so the home shows only what sells it: cameras, network and licences. */
const homeRails = [
  {
    id: 'home-network',
    title: 'Switches, routers y Wi-Fi para tu red',
    pattern: /switch|router|access|conect/,
    linkLabel: 'Ver productos de redes',
    noun: 'productos de redes',
  },
  {
    id: 'home-software',
    title: 'Licencias originales y antivirus',
    pattern: /licenc|software|antivirus/,
    linkLabel: 'Ver licencias y antivirus',
    noun: 'licencias',
  },
];

export function Home() {
  const { data, loading, error, reload } = useData(api.products);
  const summary = useMemo(() => {
    if (!data) return data;
    // One product per slide: a camera, then a network device. On-order items count: without
    // them the banner fell back to whatever had stock (the internet plans).
    const buyable = (product: (typeof data)[number]) =>
      product.stock > 0 || Boolean(product.onOrder);
    const heroProducts = [
      data.find(
        (product) => product.category === 'Cámaras IP' && buyable(product) && isCamera(product),
      ),
      data.find((product) => /^(redes|routers)$/i.test(product.category ?? '') && buyable(product)),
    ].filter((product): product is (typeof data)[number] => Boolean(product));
    // What the hero already shows is not repeated in the lists below it.
    const inHero = new Set(heroProducts.map((product) => product.id));
    return {
      categories: groupProducts(data, 'category'),
      // Real brands of the catalog, most products first; generic or demo labels are not brands.
      brands: Object.entries(
        data.reduce<Record<string, number>>((count, product) => {
          const brand = product.brand?.trim();
          if (brand && !/^(demo\b|gen[eé]ric|syscon$)/i.test(brand))
            count[brand] = (count[brand] ?? 0) + 1;
          return count;
        }, {}),
      )
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([brand]) => brand),
      featured: pickFeatured(data, 4),
      heroProducts,
      // Security cameras, in stock first and then from the lowest price.
      // The category also holds brackets, tags and batteries: cameras themselves go first.
      cameras: inCategories(data, /camara/)
        .filter((product) => !inHero.has(product.id))
        .sort((a, b) => Number(isCamera(b)) - Number(isCamera(a))),
      rails: homeRails
        .map((rail) => ({
          ...rail,
          products: inCategories(data, rail.pattern).filter((product) => !inHero.has(product.id)),
        }))
        // A single product leaves most of the row empty; the catalog still lists it.
        .filter((rail) => rail.products.length >= 2),
    };
  }, [data]);

  // Lowest monthly price of the Ficon plans in the catalog; undefined hides the strip.
  const ficonPlans = (data ?? []).filter((product) => product.brand === 'Ficon');
  const ficonFrom = ficonPlans.length
    ? Math.min(...ficonPlans.map((product) => Number(product.price))) || null
    : undefined;
  return (
    <div className="container home">
      <div className="home-top">
        <HomeHero
          products={summary?.heroProducts.length ? summary.heroProducts : summary?.featured}
          empty={data?.length === 0}
          ficonFrom={ficonFrom}
        />
        {summary
          ? summary.categories.length > 0 && <CategoryCarousel categories={summary.categories} />
          : // Same height as the category row, so the blocks below don't jump when it arrives.
            loading && (
              <div className="home-category-rail home-category-rail-placeholder" aria-hidden="true">
                {/* Card-shaped grey blocks instead of an empty gap while the categories load. */}
                {Array.from({ length: 6 }, (_, index) => (
                  <span key={index} className="home-category-skeleton">
                    <b />
                    <s />
                  </span>
                ))}
              </div>
            )}
      </div>
      <TrustStrip />
      {loading ? (
        <Loading page cards />
      ) : error ? (
        <ErrorBox message={error} retry={reload} />
      ) : summary && data?.length ? (
        <>
          {summary.cameras.length > 0 && (
            <CameraCarousel
              products={summary.cameras}
              category={summary.cameras[0].category ?? 'Cámaras IP'}
            />
          )}
          {summary.rails.map((rail) => (
            <ProductRail
              key={rail.id}
              id={rail.id}
              title={rail.title}
              products={rail.products}
              // A family spans several categories: one category opens the filtered catalog.
              link={
                new Set(rail.products.map((product) => product.category)).size === 1
                  ? `/catalogo?categoria=${encodeURIComponent(rail.products[0].category ?? '')}`
                  : '/categorias'
              }
              linkLabel={rail.linkLabel}
              noun={rail.noun}
            />
          ))}
          {ficonFrom !== undefined && <FiconBanner fromPrice={ficonFrom} plans={ficonPlans} />}
        </>
      ) : (
        <Empty
          title="Aún no hay productos publicados"
          text="Estamos preparando el catálogo. Mientras tanto puedes pedir una cotización o escribirnos desde Contacto."
        />
      )}
    </div>
  );
}
