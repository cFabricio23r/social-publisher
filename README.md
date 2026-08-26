# Social Publisher

Minimal MVP for scheduling Facebook and Instagram posts with Next.js and Supabase.

## Current phase

Phase 1 is implemented: project scaffold, Supabase schema, basic auth-protected dashboard, REST API for post CRUD, cancellation, publish-now scheduling, retry state changes, and focused domain tests.

Meta publishing, uploads, Supabase Cron, Edge Functions, OAuth, and GPT Actions OpenAPI are planned in later phases in `PLAN.md`.

## Setup

1. Copy `.env.example` to `.env.local`.
2. Fill in Supabase URL, anon key, and service role key.
3. Run the SQL in `supabase/migrations/0001_initial.sql` against your Supabase project.
4. Install dependencies with `corepack pnpm install`.
5. Start locally with `corepack pnpm dev`.

## Security notes

- `SUPABASE_SERVICE_ROLE_KEY` is server-only.
- Meta access tokens are stored only in `social_accounts.access_token` and are never returned by API responses.
- The dashboard and API require Supabase Auth.
- Public account selection uses sanitized API responses.
