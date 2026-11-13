# Tokens de diseño de la tienda (estado actual)

Referencia corta de lo que ya usa el sitio. No define nada nuevo: si cambia un valor, cámbialo en `resources/css/foundations.css` y actualiza este archivo. El detalle de espaciado y componentes está en `docs/DISENO-INTERFAZ.md`.

## Color (regla 60-30-10 tomada del logo)

| Uso | Token | Valor |
|---|---|---|
| Acción principal, títulos de marca | `--c-navy` / `--syscon-brand-primary` | `#1a4488` |
| Hover de la acción principal | `--c-navy-dark` | `#12306b` |
| Acento (enlaces, iconos, detalles) | `--c-sky` | `#00a8ee` |
| Texto sobre fondo claro con acento | `--c-sky-text` | `#0369a1` |
| Fondos celestes suaves | `--c-sky-soft` / `--c-sky-mid` | `#e6f5fd` / `#c9e9fa` |
| Fondo de página | `--c-bg` / `--c-bg-soft` | `#f1f6fb` / `#f8fbfe` |
| Líneas y bordes | `--c-line` / `--c-line-soft` | `#d9e5f1` / `#e5eef7` |
| Texto principal / secundario | `--c-ink` / `--c-text` | `#111827` / `#59616c` |
| Superficies oscuras (hero) | `--c-dark` | `#0f1c33` |

**Una sola acción principal:** todos los botones de acción (`Comprar ahora`, `Agregar`, `Solicitar cotización`, `Continuar`) usan `--c-navy` (blanco sobre `#1a4488` = 9,4:1). Las acciones secundarias van con contorno azul. El magenta anterior (`#be185d`) se retiró.

## Estados

| Estado | Tratamiento |
|---|---|
| Disponible | texto `#15803d` (verde) con punto |
| Pocas unidades / agotado | etiqueta «Últimas N» / «Agotado» |
| Pago pendiente | fondo `#fef3c7`, texto `#92400e` (ámbar) |
| Éxito / aviso / error | los tres usan el azul de marca; el significado lo llevan el texto y el icono, no solo el color |

## Tipografía

- Cuerpo: **Nunito Sans** (400–800). Títulos: **Rubik** (500–700).
- Cuerpo mínimo en móvil 16 px para campos de formulario; texto de apoyo 12–13 px.
- Precios con cifras proporcionales y decimales en superíndice en tarjetas.

## Espaciado, radios y controles

- Escala: 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 px (`--syscon-space-1…16`).
- Radios: 8 px (`sm`), 12 px (`md`), 16 px (`lg`).
- Altura de control: 44 px (`--syscon-control-height`); en pantallas de hasta 720 px los botones y enlaces de acción miden al menos 44 px.
- Gutter de página: 24 px (16 px en móvil).

## Componentes

- **Botón principal:** fondo `--c-navy`, texto blanco, hover `--c-navy-dark`.
- **Botón secundario:** fondo blanco, contorno 2 px `--c-navy`, texto `--c-navy`.
- **Tarjeta de producto:** borde `--c-line`, radio 12 px; etiqueta de categoría, nombre, precio, «Retiro gratis en tienda», `Ver detalle` + `Agregar`.
- **Resumen de pedido:** filas etiqueta/valor (`.info-rows`); la etiqueta ocupa como máximo el 40 % del panel.
- **Aviso de reserva:** una sola frase en carrito y checkout: «Al crear tu pedido reservamos tus productos por N horas.»

## Reglas para cambios futuros

1. Un solo color para la acción principal.
2. No anidar tarjetas dentro de tarjetas.
3. Todo texto sobre foto lleva una capa oscura de al menos 80 % (`#0f1c33cc`).
4. Ninguna pantalla promete lo que el servidor no hace (pago, envío, plazos).
