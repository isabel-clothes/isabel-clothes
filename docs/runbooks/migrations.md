# Database migrations

1. Create with `supabase migration new <name>`; write SQL in English.
2. Test locally: `supabase start` then `supabase test db` (RLS tests live in `supabase/tests/`).
3. Review the migration in the PR.
4. Apply to the remote dev project **before** testing app code that depends on it: `supabase db push --dry-run`, then `supabase db push`.
5. This project does not use generated Supabase types: the code types its query results by hand, so there is nothing to regenerate.
6. Production gets the same migrations at launch; never change the schema by hand in the dashboard.

Users created before a trigger existed need a manual backfill (see the profiles migration).
