# Ofertas y cupones

## Regla de descuento

Un pedido recibe **un solo descuento**: el mayor entre el preferencial, las ofertas y el cupón. No se acumulan. Si hay empate gana, en este orden, el preferencial, la oferta y el cupón. Lo decide la base de datos (`compute_discount`), nunca el navegador.

## Ofertas

- Una oferta tiene nombre, porcentaje (1 a 90 %), fechas de inicio y fin, un interruptor de activa y las piezas a las que aplica (`offer_items`).
- Si una pieza está en varias ofertas vigentes, cuenta la de mayor porcentaje.
- Solo la administradora crea, edita o borra ofertas. Cualquier visitante ve las ofertas vigentes.

## Cupones

- Código en mayúsculas (3 a 20 letras, números, `_` o `-`), porcentaje (hasta 90 %) o monto fijo en RD$.
- Opcionales: compra mínima, fecha de fin, límite total de usos y un uso por clienta.
- Los códigos son privados: solo el personal los lee. La clienta solo puede canjear uno al hacer el pedido.
- Un pedido cancelado o vencido libera su uso del cupón.
- Motivos de rechazo (`invalid_coupon`, en `detail`): `not_found`, `inactive`, `not_started`, `expired`, `min_subtotal`, `exhausted`, `already_used`.

## Funciones

| Función                          | Quién   | Para qué                                     |
| -------------------------------- | ------- | -------------------------------------------- |
| `place_order(..., p_coupon)`     | clienta | Crea el pedido con el descuento ya calculado |
| `quote_order(p_items, p_coupon)` | clienta | Vista previa del descuento antes de pedir    |
| `item_offer(p_item)`             | todos   | Mejor oferta vigente de una pieza            |

## Pruebas

`supabase/tests/offers_coupons.test.sql` cubre visibilidad, escrituras, el descuento mayor sin acumular, los límites de uso y la liberación al cancelar.
