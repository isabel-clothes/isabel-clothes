# ADR-002 · Tienda única, sin multi-tenant

Estado: aprobada.

## Contexto

La skill de desarrollo propone multi-tenant por defecto en SaaS. Esta app es la tienda de un solo cliente, con acuerdo comercial de desarrollo único.

## Decisión

Sin tabla de organizaciones. Los permisos se basan en rol (`profiles.role`) y en el dueño del pedido; RLS activa en todas las tablas.

## Consecuencias

Modelo más simple. Convertirla en plataforma para varias tiendas exigiría un rediseño de datos.
