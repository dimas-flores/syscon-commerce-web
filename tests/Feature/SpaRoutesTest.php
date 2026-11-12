<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class SpaRoutesTest extends TestCase
{
    public function test_known_pages_return_the_shell_with_200(): void
    {
        foreach (['/', '/catalogo', '/producto/abc', '/cuenta/pedidos', '/admin/ventas', '/ficon'] as $path) {
            $this->get($path)->assertOk();
        }
    }

    public function test_unknown_paths_are_real_404s(): void
    {
        $this->get('/xyz')->assertNotFound()->assertSee('<div id="app">', false);
        $this->get('/storage/x.jpg')->assertNotFound();
        $this->getJson('/api/loquesea')->assertNotFound()->assertJson(['success' => false]);
    }

    public function test_sitemap_lists_public_pages_and_products(): void
    {
        config(['services.java.url' => 'http://java.test']);
        Http::fake(['*/api/catalog/products' => Http::response(['success' => true, 'data' => [['id' => 'p-1']]], 200)]);
        $this->get('/sitemap.xml')->assertOk()->assertHeader('Content-Type', 'application/xml; charset=utf-8')
            ->assertSee('/catalogo', false)->assertSee('/producto/p-1', false);
    }
}
