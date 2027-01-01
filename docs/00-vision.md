# 00 · Visión y alcance — Isabel Clothes

Estado: borrador para aprobación (Fase 0). Fuente: propuesta técnica del 28/12/2026.

## Qué se construye

Tienda en línea instalable desde el navegador del celular (PWA, no nativa) de **ropa y calzado nuevos y de segunda mano**, con artículos del hogar como categoría complementaria. Tienda única, ubicada en Sabaneta del Caño, Nagua, María Trinidad Sánchez. Precios solo en pesos dominicanos (RD$).

## Usuarios y roles

| Rol                  | Descripción                                                                                                               |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Visitante            | Ve el catálogo y llena el carrito; no puede confirmar pedidos                                                             |
| Cliente              | Cuenta propia; pedidos, comprobantes, historial, recibos de pago, favoritos, direcciones                                  |
| Cliente preferencial | Cliente + 5% de descuento en compras posteriores, acceso anticipado (hasta 3 días) a piezas nuevas y ofertas de temporada |
| Administradora       | Panel completo: piezas, pedidos, pagos, envíos, clientes, afiliaciones, ofertas, recibos de pago, ajustes                 |
| Auxiliar (opcional)  | Solo preparar pedidos y subir piezas                                                                                      |

## Reglas de negocio acordadas

- **Afiliación preferencial por aprobación:** al confirmarse el pago de una compra de RD$ 3,000 o más (subtotal de piezas, sin envío), la clienta queda elegible y la administradora la aprueba con un toque. Monto y porcentaje son ajustes.
- **Pago por depósito o transferencia** (cuenta de ahorros Banreservas; los datos se configuran en Ajustes, no en el código). La clienta sube el comprobante; la administradora lo verifica desde el celular.
- **Piezas de segunda mano son únicas:** se reservan al pedir, con vencimiento configurable.
- **Envíos:** Domex, Vimen Pac y, donde no operan, Caribe Pac. RD$ 200 a nivel nacional hasta 20 libras; RD$ 100 en sectores próximos a la tienda; sobre 20 libras el costo lo escribe la administradora. Retiro en la tienda sin costo.
- **Recibo de pago:** por ahora, solo el documento que emite el sistema ("Recibo de pago", sin NCF), con costo de envío y total en RD$. Si la tienda se formaliza, se cambia el tipo de documento (e-CF). Ver "Riesgos y pendientes".
- **Cambios, no devolución de dinero:** se acepta cambio por talla distinta o defecto; el texto exacto lo define la propietaria.
- **Catálogo:** ropa de niños y calzado usado sí; ropa interior usada no (solo nueva). Lanzamiento con 100 piezas fotografiadas por la administradora; carga progresiva después.

## Alcance del MVP

Catálogo con filtros · cuenta · carrito · pedido con reserva · pago por comprobante y verificación · envío con guía · factura simple en PDF · clientes preferenciales (aprobación, descuento, acceso anticipado) · panel fácil para celular · PWA instalable · correo transaccional.

## Fuera del MVP

Pago con tarjeta · apps en tiendas de aplicaciones · facturación fiscal electrónica integrada · WhatsApp automatizado (se usan botones que abren WhatsApp) · reseñas, puntos, referidos, chat · varias tiendas.

## Datos sensibles

- Comprobantes bancarios (imágenes): bucket privado, URLs firmadas con expiración.
- Datos de contacto y dirección de clientas (Ley 172-13): consentimiento, minimización, flujo ARCO.
- La app **no** recibe ni guarda datos de tarjetas.

## Riesgos y pendientes

- **Fiscal:** la tienda opera de manera informal y no está inscrita en la DGII. Según páginas de la DGII encontradas al preparar la propuesta, la Ley 32-23 obliga a la facturación electrónica y el último plazo para pequeños y micro contribuyentes venció el 15/11/2026; no se pudieron abrir las páginas completas, así que debe validarse con un contador.
- Política de cambios: la define la propietaria.
- Pendientes: sectores "próximos" para la tarifa de RD$ 100; cómo se obtiene el peso del pedido; logo en versión cuadrada.

## Gate de la Fase 0

Aprobación de José de este documento.
