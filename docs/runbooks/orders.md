# Pedidos: reservas, vencimiento y comprobantes

## Reglas

- Un pedido reserva las piezas al crearse (`place_order`). Las piezas únicas pasan a `reserved`; si hay varias unidades, solo se descuentan.
- La reserva dura `reservation_hours` (por defecto 24 h, editable en `store_settings`). Si no se sube comprobante, el pedido pasa a `expired` y las piezas vuelven a la venta.
- Con comprobante subido el pedido pasa a `payment_review` y **no vence**: la administradora decide.
- Si se rechaza un comprobante (`payment_review` → `pending_payment`), la clienta recibe una nueva ventana de reserva.
- Al confirmar el pago (`paid`), las piezas únicas pasan a `sold`.
- Los precios, el descuento preferencial (5 %) y el envío (RD$ 200 / RD$ 100) los calcula el servidor; el cliente nunca los envía.
- Los envíos de más de 20 lb se ajustan a mano con `staff_set_shipping_cost`.

## Vencimiento

`expire_overdue_orders()` se llama desde la aplicación al cargar el catálogo y la bandeja de pedidos. Es idempotente.
En la fase de endurecimiento se programa también con `pg_cron` (cada 15 min) para que el vencimiento no dependa del tráfico.

## Datos bancarios

Nunca en el código ni en la documentación. Se configuran en `store_settings.bank_details` desde Ajustes (solo administradora). Visibles solo para personas con sesión iniciada.

## Comprobantes

Bucket privado `payment-proofs`, ruta `<order_id>/<uuid>.<ext>`. La clienta solo sube dentro de la carpeta de sus pedidos; solo ella y el personal pueden leerlos (URL firmada de corta duración desde el servidor).
