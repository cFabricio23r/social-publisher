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

## Meta OAuth setup

Create a Meta app in Meta for Developers and configure Facebook Login with this redirect URI:

```text
http://localhost:3000/api/meta/callback
```

Set these variables in `.env.local`:

```env
META_APP_ID=
META_APP_SECRET=
META_GRAPH_VERSION=v23.0
META_REDIRECT_URI=http://localhost:3000/api/meta/callback
```

The OAuth flow requests:

- `pages_show_list`
- `pages_read_engagement`
- `pages_manage_posts`
- `instagram_basic`
- `instagram_content_publish`

The connected Instagram account must be a professional account linked to a Facebook Page. The callback lists managed pages through the Graph API and stores both Facebook Page accounts and linked Instagram Business accounts in `social_accounts`.
