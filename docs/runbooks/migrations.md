# Database migrations

1. Create with `supabase migration new <name>`; write SQL in English.
2. Test locally: `supabase start` then `supabase test db` (RLS tests live in `supabase/tests/`).
3. Review the migration in the PR.
4. Apply to the remote dev project **before** testing app code that depends on it: `supabase db push --dry-run`, then `supabase db push`.
5. Regenerate types after each schema change: `supabase gen types typescript --linked > src/types/database.ts`.
6. Production gets the same migrations at launch; never change the schema by hand in the dashboard.

Users created before a trigger existed need a manual backfill (see the profiles migration).
