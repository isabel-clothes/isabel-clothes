# ADR-003: Piece photos in a public Storage bucket

## Context

Pieces can be visible to preferential customers up to 3 days before the public. Photos must load fast on mobile and be cheap to serve.

## Options

1. Private bucket with signed URLs (strict, slower, URLs expire, harder to cache).
2. Public bucket with random file names (simple, cacheable, CDN-friendly).

## Decision

Public bucket `item-images`, random UUID paths, writes restricted to staff by RLS on `storage.objects`.

## Consequences

- Anyone who already has a photo URL can open it, even before the public opening. URLs are unguessable and only appear in pages that RLS already filters, so the exposure is limited.
- If strict secrecy of early-access photos becomes a requirement, switch to signed URLs (new ADR).
- Image size and type are limited at the bucket level (5 MB; JPEG, PNG, WebP).
