<?php

namespace App\Http\Controllers;

use App\Services\JavaApi;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cache;

/**
 * Serves the React shell with the right HTTP status and answers /sitemap.xml.
 * The shell used to answer 200 for any path, so crawlers indexed pages that do not exist.
 */
class SpaController extends Controller
{
    /** Public pages that belong in the sitemap, with their title for reference. */
    public const PUBLIC_PAGES = [
        '/', '/catalogo', '/categorias', '/nosotros', '/contacto', '/cotizacion', '/ficon',
        '/informacion-de-compra', '/libro-de-reclamaciones', '/trabaja-con-nosotros',
        '/terminos-y-condiciones', '/privacidad', '/accesibilidad',
    ];

    /** Title and description of the public pages, sent in the HTML so crawlers and share previews do not wait for JavaScript. */
    private const PAGE_SEO = [
        '/' => ['Tecnología, redes y seguridad para tu empresa', 'Cámaras de videovigilancia, redes, cableado y licencias de software en Juliaca y Puno. Compra en línea con retiro en tienda, boleta o factura electrónica.'],
        '/catalogo' => ['Catálogo de productos', 'Cámaras IP, routers, switches, cableado, memorias, almacenamiento y licencias. Retiro en tienda en Juliaca.'],
        '/categorias' => ['Categorías', 'Explora las categorías de tecnología de SYSCON: videovigilancia, redes, cableado, componentes y software.'],
        '/nosotros' => ['Nosotros', 'Grupo Syscon S.A.C., empresa de tecnología informática en Juliaca, Puno. Venta de equipos, instalación y soporte.'],
        '/contacto' => ['Contacto', 'Escríbenos por WhatsApp, correo o el formulario de contacto. Atención con cita previa en Juliaca, Puno.'],
        '/cotizacion' => ['Cotización por volumen', 'Pide precio por cantidad de cámaras, redes y equipos para tu empresa.'],
        '/ficon' => ['Internet de fibra óptica con Ficon', 'Planes de internet de fibra óptica para hogar y empresa con Ficon, empresa aliada de SYSCON.'],
        '/informacion-de-compra' => ['Información de compra', 'Cómo comprar, pagar con Mercado Pago, retirar tu pedido y recibir tu boleta o factura electrónica.'],
        '/libro-de-reclamaciones' => ['Libro de Reclamaciones', 'Registra un reclamo o queja a Grupo Syscon S.A.C. según la normativa de protección al consumidor.'],
        '/terminos-y-condiciones' => ['Términos y condiciones', 'Condiciones de uso y de compra de la tienda en línea de SYSCON.'],
        '/privacidad' => ['Política de privacidad', 'Cómo SYSCON trata y protege tus datos personales.'],
        '/ingresar' => ['Ingresar', 'Ingresa a tu cuenta de SYSCON.'],
        '/registro' => ['Crear cuenta', 'Crea tu cuenta de SYSCON para seguir tus pedidos y comprobantes.'],
    ];

    /** Every path the React router knows (public, account, checkout and back office). */
    private const KNOWN = '#^/(?:(?:catalogo|carrito|checkout|nosotros|categorias|ofertas|contacto|informacion-de-compra|cotizacion|libro-de-reclamaciones|ficon|trabaja-con-nosotros|terminos-y-condiciones|privacidad|accesibilidad|ingresar|registro|recuperar|restablecer|admin(?:/.*)?|cuenta(?:/.*)?|producto/[^/]+|pedido/[^/]+))?/?$#';

    public function show(Request $request): Response|\Illuminate\Http\JsonResponse
    {
        $path = '/'.ltrim($request->path(), '/');
        if (str_starts_with($path, '/api/') || $path === '/api') {
            return response()->json(['success' => false, 'message' => 'Ruta no encontrada.'], 404);
        }
        // A file-like path (/storage/x.jpg, /foo.php) is not a page: a real 404, not the shell.
        if (preg_match('#\.[a-z0-9]{2,5}$#i', $path)) {
            return response('No encontrado', 404, ['Content-Type' => 'text/plain; charset=utf-8']);
        }

        $known = preg_match(self::KNOWN, $path);

        return response()->view('app', ['seo' => $known ? $this->seo($path, app(JavaApi::class)) : null], $known ? 200 : 404);
    }

    /** Page title, description and structured data sent in the HTML itself, so crawlers do not depend on JavaScript. */
    private function seo(string $path, JavaApi $api): ?array
    {
        $path = $path === '/' ? $path : rtrim($path, '/');
        if (isset(self::PAGE_SEO[$path])) {
            [$title, $description] = self::PAGE_SEO[$path];

            return ['title' => $path === '/' ? "SYSCON | $title" : "$title | SYSCON", 'description' => $description, 'image' => null, 'jsonld' => $path === '/' ? $this->organization() : null];
        }
        if (! preg_match('#^/producto/([0-9a-f-]{36})$#i', $path, $m)) {
            return null;
        }
        $products = Cache::remember('seo.products', 300, function () use ($api) {
            $result = $api->request('GET', '/api/catalog/products');

            return $result['status'] === 200 ? ($result['body']['data'] ?? []) : [];
        });
        $product = collect($products)->firstWhere('id', $m[1]);
        if (! $product) {
            return null;
        }
        $base = rtrim(config('app.url') ?: request()->getSchemeAndHttpHost(), '/');
        $brand = $product['brand'] ?? null;
        $brand = $brand && ! preg_match('/^(demo\b|gen[eé]rico$)/i', trim($brand)) ? $brand : null;
        $specs = collect(preg_split('/\r?\n/', (string) ($product['specifications'] ?? '')))
            ->map(fn ($l) => trim($l))->filter()->take(3)->implode('. ');
        $price = number_format((float) $product['price'], 2, '.', '');
        $title = trim(($brand ? "$brand " : '').$product['name']).' | SYSCON';
        $description = trim($product['name'].($product['category'] ? ' en '.$product['category'] : '')
            .($price === '0.00' && ! empty($product['onOrder']) ? '. Precio y disponibilidad por cotizar.' : ". Precio S/ $price, retiro en tienda gratis en Juliaca.").' '.$specs);
        $image = $product['imageUrl'] ?? null;
        if ($image && ! preg_match('#^https?://#', $image)) {
            $image = $base.'/'.ltrim($image, '/');
        }
        $data = array_filter([
            '@context' => 'https://schema.org',
            '@type' => 'Product',
            'name' => $product['name'],
            'sku' => $product['sku'] ?? null,
            'category' => $product['category'] ?? null,
            'brand' => $brand ? ['@type' => 'Brand', 'name' => $brand] : null,
            'image' => $image,
            'description' => $description,
            'offers' => $price === '0.00' && ! empty($product['onOrder']) ? null : [
                '@type' => 'Offer',
                'url' => $base.$path,
                'priceCurrency' => 'PEN',
                'price' => $price,
                'availability' => ((int) ($product['stock'] ?? 0)) > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
            ],
        ]);

        return ['title' => $title, 'description' => mb_substr($description, 0, 300), 'image' => $image, 'jsonld' => $data];
    }

    private function organization(): array
    {
        return [
            '@context' => 'https://schema.org',
            '@type' => 'Organization',
            'name' => 'Grupo Syscon S.A.C.',
            'url' => rtrim(config('app.url') ?: request()->getSchemeAndHttpHost(), '/'),
            'telephone' => '+51951520380',
            'email' => 'sysconficon@gmail.com',
            'address' => ['@type' => 'PostalAddress', 'addressLocality' => 'Juliaca', 'addressRegion' => 'Puno', 'addressCountry' => 'PE'],
        ];
    }

    public function sitemap(JavaApi $api): Response
    {
        $base = rtrim(config('app.url') ?: request()->getSchemeAndHttpHost(), '/');
        $urls = array_map(fn ($path) => [$base.($path === '/' ? '' : $path), null], self::PUBLIC_PAGES);
        $products = Cache::remember('sitemap.products', 300, function () use ($api) {
            $result = $api->request('GET', '/api/catalog/products');

            return $result['status'] === 200 ? array_map(fn ($p) => $p['id'] ?? null, $result['body']['data'] ?? []) : [];
        });
        foreach (array_filter($products) as $id) {
            $urls[] = ["$base/producto/$id", null];
        }
        $xml = '<?xml version="1.0" encoding="UTF-8"?>'."\n".'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'."\n";
        foreach ($urls as [$loc]) {
            $xml .= '  <url><loc>'.htmlspecialchars($loc, ENT_XML1).'</loc></url>'."\n";
        }

        return response($xml.'</urlset>', 200, ['Content-Type' => 'application/xml; charset=utf-8']);
    }
}
