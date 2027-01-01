# 01 · Arquitectura — Isabel Clothes

Estado: borrador para aprobación (Fase 1). Complementa `00-vision.md`.

## Stack

| Capa                         | Elección                                                    |
| ---------------------------- | ----------------------------------------------------------- |
| Aplicación                   | Next.js (App Router) + TypeScript estricto                  |
| UI                           | Tailwind CSS + shadcn/ui, móvil primero                     |
| Formularios                  | React Hook Form + Zod (mismo esquema en cliente y servidor) |
| Datos y cuentas              | Supabase: Postgres, Auth, Storage, RLS en todas las tablas  |
| Correo                       | Resend con dominio verificado                               |
| PDF de recibos de pago       | Generación en servidor                                      |
| Hosting                      | Vercel (ADR-001)                                            |
| Dominio, DNS, WAF, Turnstile | Cloudflare                                                  |
| Código y CI                  | GitHub + GitHub Actions                                     |
| Pruebas                      | Vitest, Playwright, pruebas SQL de RLS                      |
| Errores                      | Sentry                                                      |

## Entornos

Local (Supabase CLI) → preview (por rama, con Supabase de desarrollo) → producción (proyecto Supabase propio, creado al lanzar). El preview nunca usa la base de producción.

## Modelo de datos principal

- `profiles` (usuario, nombre, teléfono, `role`, `is_preferential`, `preferential_since`)
- `addresses`
- `categories`, `products` (tipo nuevo o segunda mano, estado de la pieza, precio en centavos, estado de publicación, `public_from` para acceso anticipado, `deleted_at`)
- `product_variants` (talla, color, existencias), `product_images`
- `carts`, `cart_items` (reservas de piezas únicas con vencimiento; restricción que impide dos reservas activas de la misma pieza)
- `orders`, `order_items` (estado, subtotal, descuento, envío, total en RD$; precios congelados al pedir)
- `payment_proofs` (archivo privado, estado, motivo, quién verificó)
- `shipping_rates`, `shipments` (operador, guía, fechas)
- `invoices` (consecutivo propio, tipo, montos, PDF, anulación con motivo)
- `offers`, `coupons`, `coupon_redemptions`
- `store_settings` (datos de la tienda, cuenta bancaria, tarifas, monto y porcentaje de preferencial, vencimiento de reserva)
- `audit_log`

Montos en centavos enteros. Borrado lógico en datos de negocio.

## Estados del pedido

pendiente de pago → comprobante recibido → pago confirmado → en preparación → enviado → entregado. Salidas: cancelado (reserva vencida) y rechazado (vuelve a pendiente para subir otro comprobante).

## Matriz de permisos (resumen)

| Recurso                   | Visitante | Cliente   | Preferencial              | Auxiliar | Administradora           |
| ------------------------- | --------- | --------- | ------------------------- | -------- | ------------------------ |
| Catálogo publicado        | leer      | leer      | leer + piezas anticipadas | leer     | todo                     |
| Carrito y reservas        | local     | propio    | propio                    | —        | ver                      |
| Pedidos                   | —         | propios   | propios                   | preparar | todo                     |
| Comprobantes              | —         | propios   | propios                   | —        | todo                     |
| Facturas                  | —         | propias   | propias                   | —        | todo (anular con motivo) |
| Clientes y afiliaciones   | —         | su perfil | su perfil                 | —        | todo                     |
| Ofertas, tarifas, ajustes | —         | —         | —                         | —        | todo                     |
| Auditoría                 | —         | —         | —                         | —        | leer                     |

Toda regla vive en RLS y se repite en el servidor; la interfaz solo oculta.

## Rutas (mapa inicial)

`(public)`: portada, catálogo, detalle de pieza, términos y privacidad · `(auth)`: registro, login, recuperación · `(cuenta)`: pedidos, direcciones, favoritos, preferencial · `(admin)`: inicio, pedidos, piezas, nueva pieza, clientes, ofertas, envíos, facturas, ajustes · `api`: webhooks y tareas.

## Integraciones

Correo (Resend). WhatsApp: solo enlaces que abren el chat con mensaje escrito. Facturación fiscal: preparada, no integrada (módulo de emisión aislado).

## Seguridad

2FA para la administradora, Turnstile y límite de intentos en formularios públicos, cabeceras de seguridad en código, subidas limitadas a imágenes y PDF, buckets privados para comprobantes con URLs firmadas, auditoría de precios, pagos confirmados y facturas anuladas.

## Gate de la Fase 1

Este documento + diagrama del modelo de datos + matriz de permisos + ADR de hosting, aprobados por José, y prototipo de pantallas aprobado por la tienda.
