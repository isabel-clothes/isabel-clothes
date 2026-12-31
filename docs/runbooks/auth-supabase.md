# Auth setup in Supabase (dev and production)

Do this once per Supabase project, in the dashboard (Authentication).

## URL Configuration (required)

- **Site URL**: `http://localhost:3000` while developing; the real domain for production.
- **Redirect URLs**: `http://localhost:3000/**` and the Vercel URL of the project (`https://<project>.vercel.app/**`).

The app sends the email link back to `/auth/callback` (PKCE flow), so that URL must be in the allow-list.

## Email templates

Since June 2026, new free projects using Supabase's default mail sender cannot edit templates.
For now the app works with the **default templates**: no change needed in the dashboard.
The link must be opened in the same browser where the account was created or the reset was requested.

`/auth/confirm` (token_hash flow) is kept for later, when custom SMTP is on and templates can be edited:

- Confirm signup: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/cuenta`
- Reset password: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/cuenta/nueva-clave`

## Before launch

- Supabase's default sender is limited (2 emails per hour) and is for testing only. Configure custom SMTP with Resend (needs the store's domain), then write the Spanish templates.
- Turn on Turnstile on the public forms and rate limits (hardening phase).
