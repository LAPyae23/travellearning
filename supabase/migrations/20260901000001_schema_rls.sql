-- Schema + Row Level Security for Komorebi / travellearning.
-- Covers every table queried by src/services/authService.ts,
-- src/services/storageService.ts and src/services/contentService.ts,
-- plus the delete_own_account() RPC in 20260901000000_delete_account.sql.
--
-- Apply with: supabase db push   (or paste into Supabase SQL Editor).

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- synced by storageService.syncProfile / loadCloudProfile
create table if not exists public.profiles (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text,
  lang       text not null default 'ja'
             check (lang in ('ja', 'en', 'ko', 'zh', 'fr', 'es')),
  rank       smallint not null default 5 check (rank between 1 and 5),
  day        integer not null default 0 check (day >= 0),
  streak     integer not null default 0 check (streak >= 0),
  mastery    jsonb not null default '{}'::jsonb,
  cluster    text,
  updated_at timestamptz not null default now()
);

-- synced by storageService.syncPendingTelemetry / exportTelemetryCsv
create table if not exists public.telemetry (
  id                 bigint generated always as identity primary key,
  user_id            uuid not null references auth.users (id) on delete cascade,
  lang               text not null check (lang in ('ja', 'en', 'ko', 'zh', 'fr', 'es')),
  rank               smallint not null check (rank between 1 and 5),
  skill              text not null check (skill in ('Vocab', 'Speaking', 'Reading', 'Listening', 'Kanji')),
  correct            boolean not null,
  response_time_ms   integer not null check (response_time_ms >= 0),
  retries            integer not null default 0 check (retries >= 0),
  hmm_mastery_after  double precision not null,
  mlp_yhat           double precision,
  cluster            text,
  timestamp          timestamptz not null default now()
);

-- public content loaders (contentService.queryRows); read-only for browsers
create table if not exists public.learning_items (
  id          bigint generated always as identity primary key,
  language    text not null check (language in ('ja', 'en', 'ko', 'zh', 'fr', 'es')),
  level       text not null, -- accepts both '5' and 'N5' as queried by contentService
  text        text not null,
  reading     text not null default '',
  meaning     text not null,
  meaning_mm  text not null default '',
  parts       jsonb not null default '[]'::jsonb,
  sign        boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.workplace_dialogues (
  id          bigint generated always as identity primary key,
  language    text not null check (language in ('ja', 'en', 'ko', 'zh', 'fr', 'es')),
  level       text not null, -- accepts both '5' and 'N5'
  kind        text not null default 'checkout'
              check (kind in ('checkout', 'interview', 'office', 'career')),
  title       text not null default 'Workplace Dialogue',
  question    text not null,
  answer      text not null,
  distractor  text not null,
  en          text not null default '',
  my          text not null default '',
  created_at  timestamptz not null default now()
);

-- Admin allowlist mirrored by VITE_ADMIN_EMAILS for the "Export all CSV" button.
create table if not exists public.admin_emails (
  email text primary key
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index if not exists profiles_updated_at_idx
  on public.profiles (updated_at desc);
create index if not exists telemetry_user_timestamp_idx
  on public.telemetry (user_id, timestamp);
create index if not exists telemetry_timestamp_idx
  on public.telemetry (timestamp);
create index if not exists learning_items_lang_level_idx
  on public.learning_items (language, level);
create index if not exists workplace_dialogues_lang_level_idx
  on public.workplace_dialogues (language, level);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.is_app_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
    or (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
    or exists (
      select 1
      from public.admin_emails a
      where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    ),
    false
  );
$$;

revoke all on function public.is_app_admin() from public, anon;
grant execute on function public.is_app_admin() to authenticated;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Grants (RLS further restricts every row; anon cannot touch user data)
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;

revoke all on table public.profiles, public.telemetry, public.admin_emails
  from public, anon, authenticated;
revoke all on table public.learning_items, public.workplace_dialogues
  from public, anon, authenticated;

grant select, insert, update on table public.profiles to authenticated;
grant select, insert on table public.telemetry to authenticated;
grant select on table public.admin_emails to authenticated;
grant select on table public.learning_items, public.workplace_dialogues
  to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.telemetry enable row level security;
alter table public.learning_items enable row level security;
alter table public.workplace_dialogues enable row level security;
alter table public.admin_emails enable row level security;

-- profiles: own row only; admins may read
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select to authenticated
  using (user_id = auth.uid() or public.is_app_admin());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- telemetry: append own attempts; read own (or all for admins); never modify/delete
drop policy if exists "telemetry_insert_own" on public.telemetry;
create policy "telemetry_insert_own"
  on public.telemetry for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "telemetry_select_own_or_admin" on public.telemetry;
create policy "telemetry_select_own_or_admin"
  on public.telemetry for select to authenticated
  using (user_id = auth.uid() or public.is_app_admin());

-- content: public read-only catalog (writes only via service_role / SQL Editor)
drop policy if exists "learning_items_public_read" on public.learning_items;
create policy "learning_items_public_read"
  on public.learning_items for select to anon, authenticated
  using (true);

drop policy if exists "workplace_dialogues_public_read" on public.workplace_dialogues;
create policy "workplace_dialogues_public_read"
  on public.workplace_dialogues for select to anon, authenticated
  using (true);

-- admin emails: readable only by an existing admin (check via SECURITY DEFINER
-- helper avoids recursion)
drop policy if exists "admin_emails_select_admin" on public.admin_emails;
create policy "admin_emails_select_admin"
  on public.admin_emails for select to authenticated
  using (public.is_app_admin());
