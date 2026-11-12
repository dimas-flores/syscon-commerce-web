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

    public function test_product_page_carries_its_own_title_and_structured_data(): void
    {
        config(['services.java.url' => 'http://java.test']);
        \Illuminate\Support\Facades\Cache::flush();
        $id = '11111111-2222-3333-4444-555555555555';
        Http::fake(['*/api/catalog/products' => Http::response(['success' => true, 'data' => [[
            'id' => $id, 'sku' => 'sw-gb-08', 'name' => 'Switch Gigabit 8 puertos', 'price' => '89.90', 'stock' => 5,
            'category' => 'Redes', 'brand' => 'TP-Link', 'imageUrl' => '/images/x.webp', 'specifications' => "Puertos: 8\nVelocidad: Gigabit",
        ]]], 200)]);
        $this->get("/producto/$id")->assertOk()
            ->assertSee('<title>TP-Link Switch Gigabit 8 puertos | SYSCON</title>', false)
            ->assertSee('application/ld+json', false)
            ->assertSee('"price":"89.90"', false)
            ->assertSee('InStock', false);
    }

    public function test_public_pages_have_their_own_title(): void
    {
        $this->get('/')->assertOk()->assertSee('<title>SYSCON | Tecnología, redes y seguridad para tu empresa</title>', false)->assertSee('Organization', false);
        $this->get('/nosotros')->assertOk()->assertSee('<title>Nosotros | SYSCON</title>', false);
        $this->get('/registro')->assertOk()->assertSee('<title>Crear cuenta | SYSCON</title>', false);
    }
}
