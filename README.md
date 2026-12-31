# Isabel Clothes

Tienda en línea instalable (PWA) de ropa y calzado nuevos y de segunda mano. Tienda única, precios en RD$.

- Visión y alcance: `docs/00-vision.md`
- Arquitectura: `docs/01-architecture.md`
- Decisiones: `docs/adr/`
- Operación: `docs/runbooks/`

Estado: Fase 0/1 (documentación). Todavía no hay código de aplicación.

## Reglas del repositorio

- Ramas `feat/…`, `fix/…`, `chore/…`; `main` protegida; Conventional Commits.
- Sin secretos en el repo: usar `.env.local` (ignorado) y `.env.example` sin valores reales.
- Esquema, políticas RLS y seeds viven en `supabase/` cuando se cree el proyecto.
