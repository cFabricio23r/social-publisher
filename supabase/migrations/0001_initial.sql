create extension if not exists "pgcrypto";

create type public.social_platform as enum ('facebook', 'instagram');
create type public.post_status as enum ('draft', 'scheduled', 'processing', 'published', 'partial', 'failed', 'cancelled');
create type public.post_target_status as enum ('pending', 'processing', 'published', 'failed', 'cancelled');
create type public.media_type as enum ('image', 'video', 'reel', 'carousel');

create table public.social_accounts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  platform public.social_platform not null,
  facebook_page_id text,
  instagram_account_id text,
  access_token text not null,
  token_expires_at timestamptz,
  active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint social_accounts_platform_ids check (
    (platform = 'facebook' and facebook_page_id is not null)
    or (platform = 'instagram' and instagram_account_id is not null)
  )
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  caption text not null default '',
  scheduled_at timestamptz,
  status public.post_status not null default 'draft',
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint posts_scheduled_at_required check (
    status in ('draft', 'cancelled') or scheduled_at is not null
  )
);

create table public.post_targets (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  social_account_id uuid not null references public.social_accounts(id) on delete restrict,
  platform public.social_platform not null,
  status public.post_target_status not null default 'pending',
  external_post_id text,
  published_at timestamptz,
  error_message text,
  attempts integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (post_id, social_account_id)
);

create table public.media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  type public.media_type not null default 'image',
  storage_path text not null,
  public_url text,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.publish_logs (
  id uuid primary key default gen_random_uuid(),
  post_target_id uuid not null references public.post_targets(id) on delete cascade,
  status public.post_target_status not null,
  response jsonb,
  error text,
  created_at timestamptz not null default now()
);

create index posts_status_scheduled_at_idx on public.posts (status, scheduled_at);
create index posts_created_by_idx on public.posts (created_by);
create index post_targets_post_id_idx on public.post_targets (post_id);
create index post_targets_status_idx on public.post_targets (status);
create index media_post_id_position_idx on public.media (post_id, position);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger social_accounts_set_updated_at
before update on public.social_accounts
for each row execute function public.set_updated_at();

create trigger posts_set_updated_at
before update on public.posts
for each row execute function public.set_updated_at();

create trigger post_targets_set_updated_at
before update on public.post_targets
for each row execute function public.set_updated_at();

create or replace function public.claim_scheduled_posts(batch_size integer default 10)
returns setof public.posts
language sql
security definer
set search_path = public
as $$
  with claimed as (
    select id
    from public.posts
    where status = 'scheduled'
      and scheduled_at <= now()
    order by scheduled_at asc
    limit greatest(batch_size, 1)
    for update skip locked
  ),
  updated as (
    update public.posts p
    set status = 'processing',
        updated_at = now()
    from claimed
    where p.id = claimed.id
    returning p.*
  )
  select * from updated;
$$;

create or replace function public.recalculate_post_status(target_post_id uuid)
returns public.post_status
language plpgsql
security definer
set search_path = public
as $$
declare
  published_count integer;
  failed_count integer;
  pending_count integer;
  cancelled_count integer;
  total_count integer;
  next_status public.post_status;
begin
  select
    count(*) filter (where status = 'published'),
    count(*) filter (where status = 'failed'),
    count(*) filter (where status in ('pending', 'processing')),
    count(*) filter (where status = 'cancelled'),
    count(*)
  into published_count, failed_count, pending_count, cancelled_count, total_count
  from public.post_targets
  where post_id = target_post_id;

  if total_count = 0 then
    select status into next_status from public.posts where id = target_post_id;
  elsif cancelled_count = total_count then
    next_status := 'cancelled';
  elsif published_count = total_count then
    next_status := 'published';
  elsif failed_count = total_count then
    next_status := 'failed';
  elsif published_count > 0 and failed_count > 0 and pending_count = 0 then
    next_status := 'partial';
  elsif pending_count > 0 then
    next_status := 'processing';
  else
    next_status := 'failed';
  end if;

  update public.posts
  set status = next_status,
      updated_at = now()
  where id = target_post_id;

  return next_status;
end;
$$;

alter table public.social_accounts enable row level security;
alter table public.posts enable row level security;
alter table public.post_targets enable row level security;
alter table public.media enable row level security;
alter table public.publish_logs enable row level security;

create policy "Users can read their own posts"
on public.posts for select
to authenticated
using (created_by = auth.uid());

create policy "Users can insert their own posts"
on public.posts for insert
to authenticated
with check (created_by = auth.uid());

create policy "Users can update editable own posts"
on public.posts for update
to authenticated
using (created_by = auth.uid() and status not in ('published', 'processing'))
with check (created_by = auth.uid());

create policy "Users can read targets for own posts"
on public.post_targets for select
to authenticated
using (exists (
  select 1 from public.posts p
  where p.id = post_id and p.created_by = auth.uid()
));

create policy "Users can insert targets for own posts"
on public.post_targets for insert
to authenticated
with check (exists (
  select 1 from public.posts p
  where p.id = post_id and p.created_by = auth.uid()
));

create policy "Users can update targets for editable own posts"
on public.post_targets for update
to authenticated
using (exists (
  select 1 from public.posts p
  where p.id = post_id and p.created_by = auth.uid() and p.status not in ('published', 'processing')
))
with check (exists (
  select 1 from public.posts p
  where p.id = post_id and p.created_by = auth.uid()
));

create policy "Users can read media for own posts"
on public.media for select
to authenticated
using (exists (
  select 1 from public.posts p
  where p.id = post_id and p.created_by = auth.uid()
));

create policy "Users can insert media for own posts"
on public.media for insert
to authenticated
with check (exists (
  select 1 from public.posts p
  where p.id = post_id and p.created_by = auth.uid()
));

create policy "Users can read logs for own posts"
on public.publish_logs for select
to authenticated
using (exists (
  select 1
  from public.post_targets pt
  join public.posts p on p.id = pt.post_id
  where pt.id = post_target_id and p.created_by = auth.uid()
));
