# Seguridad

Estado de las defensas de Isabel Clothes y lo que falta antes del lanzamiento.

## Ya está en el código

| Defensa                                                                                                                       | Dónde                                                                                              |
| ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Reglas de acceso por fila (RLS) en todas las tablas                                                                           | migraciones; la prueba `supabase/tests/security.test.sql` falla si una tabla pública queda sin RLS |
| Toda escritura pasa por funciones `SECURITY DEFINER`; los clientes no tienen permisos de escritura sobre pedidos              | `supabase/migrations/`                                                                             |
| Lista cerrada de funciones que un visitante puede ejecutar                                                                    | misma prueba de seguridad                                                                          |
| Tope de pedidos abiertos por clienta (5 por defecto, ajuste `max_open_orders`): evita que una cuenta reserve todo el catálogo | `limit_open_orders`                                                                                |
| Reserva con vencimiento y restricción contra doble venta de piezas únicas                                                     | `place_order`, `expire_overdue_orders`                                                             |
| Cabeceras: CSP, HSTS, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP                             | `src/config/security-headers.ts`, aplicadas desde `next.config.ts`                                 |
| Comprobantes en un espacio privado con enlaces que caducan a los 5 minutos                                                    | bucket `payment-proofs`                                                                            |
| Subidas limitadas por tipo y tamaño                                                                                           | buckets de Supabase                                                                                |
| Validación de toda entrada con Zod en el servidor                                                                             | `src/lib/validation/`                                                                              |
| Auditoría de dependencias (aviso, no bloquea) y Dependabot semanal                                                            | `.github/`                                                                                         |

### Sobre la CSP

Permite scripts en línea porque Next.js los usa para cargar la página. Una CSP con _nonce_ es más estricta, pero obliga a generar cada página en cada visita y no se justifica todavía. Todo lo demás está cerrado: sin `object`, sin marcos, formularios solo hacia el propio sitio, datos solo del propio sitio y de Supabase.

Si algo deja de funcionar tras un cambio (una imagen, una subida, una fuente), abrir la consola del navegador: una violación de la CSP se ve como `Refused to load…` y dice qué origen falta.

## Falta antes de lanzar (requiere cuentas o el dominio)

1. **Cloudflare**: DNS del dominio, SSL en modo _Full (strict)_, reglas de límite de intentos sobre `/ingresar`, `/registro` y la recuperación de contraseña, y WAF.
2. **Turnstile** en registro, ingreso y recuperación de contraseña (necesita el dominio).
3. **Supabase Auth**: revisar los límites de correos y de intentos, la duración de la sesión y la política de contraseñas (mínimo 8, con protección de contraseñas filtradas si el plan lo permite).
4. **SMTP propio con Resend** y el DNS del correo (SPF, DKIM, DMARC).
5. **MFA para la administradora** (TOTP de Supabase). Propuesto como una entrega aparte.
6. **Sentry** para errores de producción, sin datos personales en los eventos.
7. **Respaldos**: confirmar los respaldos diarios de Supabase y probar una restauración.
8. **Vercel Pro** antes del lanzamiento (el plan gratuito no permite uso comercial).
9. **Correo de contacto de seguridad** y, si se quiere, un archivo `security.txt`.

## Cómo probar lo que cambia

- `supabase test db` incluye las pruebas de seguridad.
- En el navegador, con el sitio en marcha: pestaña Red, cualquier documento, Cabeceras de respuesta: deben verse `Content-Security-Policy` y las demás.
- Un escáner como https://securityheaders.com sirve una vez que el sitio tenga dominio público.
