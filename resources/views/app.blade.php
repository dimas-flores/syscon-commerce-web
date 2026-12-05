<!doctype html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="session-idle-minutes" content="{{ config('session.idle_minutes') }}">
    <meta name="google-client-id" content="{{ config('services.google.client_id') }}">
    {{-- Only with both keys: a site key without its secret would show a box nobody checks. --}}
    <meta name="recaptcha-site-key" content="{{ config('services.recaptcha.secret') ? config('services.recaptcha.site_key') : '' }}">
    <meta name="description" content="{{ $seo['description'] ?? 'SYSCON: catálogo y compras de tecnología para empresas.' }}">
    <meta name="theme-color" content="#ffffff">
    <meta name="color-scheme" content="light">
    <title>{{ $seo['title'] ?? 'SYSCON Commerce' }}</title>
    <link rel="canonical" href="{{ url()->current() }}">
    <link rel="icon" href="{{ asset('favicon.ico') }}" sizes="48x48 32x32 16x16">
    <link rel="icon" type="image/png" href="{{ asset('icon-192.png') }}" sizes="192x192">
    <link rel="apple-touch-icon" href="{{ asset('apple-touch-icon.png') }}">
    {{-- Vista previa al compartir (WhatsApp, Facebook, LinkedIn). El texto avisa que es una versión de prueba. --}}
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="SYSCON Commerce">
    <meta property="og:locale" content="es_PE">
    <meta property="og:title" content="{{ $seo['title'] ?? 'SYSCON Commerce · Tecnología, redes y seguridad' }}">
    <meta property="og:description" content="{{ $seo['description'] ?? 'Catálogo y compras de tecnología, redes y seguridad para empresas. Grupo SYSCON, Juliaca.' }}">
    <meta property="og:url" content="{{ url()->current() }}">
    @php
        // The type follows the real file (product photos are .webp); only the default card is 1200x630.
        $ogImage = $seo['image'] ?? asset('og-image.png');
        $ogPath = strtolower(parse_url($ogImage, PHP_URL_PATH) ?? '');
        $ogType = str_ends_with($ogPath, '.webp') ? 'image/webp' : (preg_match('/\.jpe?g$/', $ogPath) ? 'image/jpeg' : 'image/png');
    @endphp
    <meta property="og:image" content="{{ $ogImage }}">
    <meta property="og:image:type" content="{{ $ogType }}">
    @unless (isset($seo['image']))
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    @endunless
    <meta property="og:image:alt" content="SYSCON, Grupo Tecnología Informática">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="{{ $seo['title'] ?? 'SYSCON Commerce · Tecnología, redes y seguridad' }}">
    <meta name="twitter:image" content="{{ $ogImage }}">
    {{-- Fuentes con <link> en vez de @import en el CSS: el navegador las pide en paralelo con el CSS. --}}
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito+Sans:wght@400;500;600;700;800&family=Rubik:wght@500;600;700&display=swap">
    @if (! empty($seo['jsonld']))
    <script type="application/ld+json">{!! json_encode($seo['jsonld'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) !!}</script>
    @endif
    @viteReactRefresh
    @vite('resources/js/app.tsx')
</head>
<body><div id="app"></div></body>
</html>
