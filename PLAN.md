# Social Publisher MVP Plan

## Proposed structure

- `app/`: Next.js App Router pages and REST route handlers.
- `components/`: Small dashboard and form components.
- `lib/supabase/`: Browser, server, and admin Supabase clients.
- `lib/domain/`: Pure publishing status and retry rules.
- `lib/validation/`: Zod request schemas.
- `supabase/migrations/`: PostgreSQL schema, RLS, and RPC helpers.
- `supabase/functions/`: Future Edge Functions.
- `tests/`: Focused tests for critical state transitions.

## Technical decisions

- Next.js remains the dashboard and API boundary. Browser code never receives Meta access tokens or the Supabase service role key.
- Supabase PostgreSQL stores all timestamps as `timestamptz`. The app displays dates using `APP_TIMEZONE`, defaulting to `America/El_Salvador`.
- `post_targets` is the source of truth for platform-specific delivery state. `posts.status` is derived from target statuses after publish/retry operations.
- Locking for the scheduler is prepared as a PostgreSQL RPC using `FOR UPDATE SKIP LOCKED`. This is compatible with Supabase and avoids two workers claiming the same scheduled post.
- Media storage will use Supabase Storage under `social-media/posts/{postId}/{filename}`. For Meta image publishing, the preferred MVP strategy is a private bucket plus signed URLs with enough TTL for the publish attempt. This avoids making all scheduled media publicly listable while still giving Meta a temporary fetchable URL.
- OAuth Meta endpoints are reserved for a later phase. The schema supports manually inserted accounts for early testing without exposing tokens in the UI.

## Phase plan

### Phase 1

- Create Next.js project setup.
- Add Supabase clients and env handling.
- Add schema SQL, tables, indexes, RLS, and scheduler claim RPC.
- Add basic authenticated dashboard.
- Add post CRUD routes and UI for draft/scheduled posts.
- Add status/retry tests.

### Phase 2

- Add Supabase Storage bucket docs/policies.
- Add signed upload endpoint for JPG, PNG, and WebP.
- Add image preview flow using uploaded media.

### Phase 3

- Add `SocialPublisher` interface.
- Implement Facebook image publishing with current Graph API version from `META_GRAPH_VERSION`.

### Phase 4

- Implement Instagram Content Publishing flow: media container, readiness check, publish container, and returned media ID.

### Phase 5

- Add `publish-scheduled-posts` Supabase Edge Function.
- Add Supabase Cron SQL to invoke the function every minute.
- Finalize locking and duplicate-publish tests around the RPC.

### Phase 6

- Add Meta OAuth connect/callback.
- Fetch managed pages, page access tokens, and linked Instagram professional accounts.

### Phase 7

- Add `openapi.yaml` for GPT Actions covering create/list/get/update/cancel/publishNow/retry.
