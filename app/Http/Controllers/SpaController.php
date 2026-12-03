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

        return response()->view('app', [], preg_match(self::KNOWN, $path) ? 200 : 404);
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
