# Flujos y pantallas UX/UI

## Tienda pública

| Recorrido | Pantallas en `resources/js/pages/` | Tarea |
| --- | --- | --- |
| Descubrir | `Home`, `Categories`, `Catalog`, `ProductPage` | Buscar y comparar productos disponibles. |
| Comprar | `Cart`, `Checkout`, `OrderPage` | Revisar stock, total, entrega y estado del pedido. |
| Cuenta | `Auth`, `Recover`, `Account`, `Orders`, `ChangePassword` | Acceder y consultar pedidos. |
| Consultar | `Contact`, `Quote`, `Complaints`, `Ficon` | Solicitar información o atención. |

## Backoffice

Las pantallas de `resources/js/pages/backoffice/` cubren panel, catálogo, inventario, pedidos, ventas, pagos, facturación, proveedores, reportes y usuarios. La navegación y las acciones deben corresponder a los permisos del personal.

## Puntos de revisión

Comprobar que el carrito refleje cambios de precio o stock, que el checkout distinga boleta y factura, y que los estados de pago y comprobante sean comprensibles. Probar búsqueda, formularios, teclado y móvil. La documentación previa de diseño está en `docs/DISENO-INTERFAZ.md`; los contratos de API y pendientes están en los demás documentos de `docs/`.
