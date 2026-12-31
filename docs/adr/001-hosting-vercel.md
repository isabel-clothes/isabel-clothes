# ADR-001 · Hosting en Vercel con dominio en Cloudflare

Estado: propuesta (aprobada por José el 29/12/2026 en la propuesta técnica).

## Contexto

Catálogo con muchas imágenes, pedidos y pago manual. La optimización de imágenes de Next.js en Cloudflare Workers solo está soportada en parte y la ruta recomendada (vinext) está en beta.

## Opciones

1. Cloudflare Workers (OpenNext o vinext): todo junto al dominio, con riesgo de compatibilidad en imágenes y en el carrito.
2. Vercel con dominio en Cloudflare (solo DNS): soporte completo de Next.js.

## Decisión

Vercel para el despliegue; Cloudflare para dominio, DNS (modo solo DNS hacia Vercel), SSL Full (strict), WAF y Turnstile.

## Consecuencias

- No usar funciones exclusivas de Vercel en la lógica de negocio; encapsular lo que haga falta en `src/lib/`.
- Las fotos se reducen y se generan en varios tamaños al subirlas.
- Verificar los términos del plan de Vercel para uso comercial antes del lanzamiento.
