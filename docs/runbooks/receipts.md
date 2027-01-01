# Recibo de pago

- Se genera bajo demanda en `/pedido/[id]/recibo` (PDF, Letter) para pedidos con pago confirmado (`paid`, `shipped`, `delivered`).
- La ve quien hizo el pedido y el personal; las reglas RLS de `orders` deciden, no el código de la ruta.
- **No es un comprobante fiscal**: la tienda no está registrada en la DGII, por lo que no lleva NCF ni RNC. El pie de cada página lo dice. Por eso se llama «Recibo de pago» y no «factura».
- Numeración: el número de pedido (`orders.order_number`).
- Si la tienda se formaliza: validar con un contador los requisitos vigentes de comprobantes fiscales electrónicos (e-CF) antes de emitir facturas. La lógica de PDF vive en `src/features/receipts/pdf.ts` y recibe datos ya calculados, así que cambiar el formato no toca los precios.
- Los textos de las piezas se limpian a los caracteres que admite la fuente estándar del PDF (emoji u otros símbolos salen como «?»).
