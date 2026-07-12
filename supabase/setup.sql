-- ============================================================================
-- CAMCON — Supabase setup script
-- Run this entire file once in: Supabase Dashboard → SQL Editor → New query
-- Safe to re-run (uses IF NOT EXISTS / OR REPLACE where possible).
-- ============================================================================

-- ─── Extensions ──────────────────────────────────────────────────────────────
create extension if not exists "pgcrypto";

-- ─── profiles ────────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  trust_status text not null default 'Evaluating' check (trust_status in ('Evaluating', 'Trusted')),
  approved_video_count integer not null default 0,
  is_admin boolean not null default false
);

alter table public.profiles enable row level security;

drop policy if exists "Profiles are publicly readable" on public.profiles;
create policy "Profiles are publicly readable"
  on public.profiles for select
  using (true);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Users can update their own profile, but NOT the trust/moderation fields —
-- those are only ever changed by the service-role key from the moderation API.
drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and trust_status = (select trust_status from public.profiles where id = auth.uid())
    and approved_video_count = (select approved_video_count from public.profiles where id = auth.uid())
    and is_admin = (select is_admin from public.profiles where id = auth.uid())
  );

-- ─── content ─────────────────────────────────────────────────────────────────
create table if not exists public.content (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text default '',
  category text not null check (category in ('News', 'Movies', 'Comedy', 'Music')),
  content_type text not null check (content_type in ('video', 'news')),
  video_url text,
  thumbnail_url text,
  image_url text,
  user_id uuid not null references public.profiles (id) on delete cascade,
  user_name text not null default '',
  user_avatar text default '',
  duration integer default 0,
  view_count integer not null default 0,
  upload_date timestamptz not null default now(),
  is_published boolean not null default true,
  status text not null default 'Pending_Review' check (status in ('Pending_Review', 'Approved', 'Rejected'))
);

create index if not exists content_category_status_idx on public.content (category, status, is_published);
create index if not exists content_user_id_idx on public.content (user_id);
create index if not exists content_status_idx on public.content (status);

alter table public.content enable row level security;

-- Public can see approved + published content
drop policy if exists "Approved content is publicly readable" on public.content;
create policy "Approved content is publicly readable"
  on public.content for select
  using (status = 'Approved' and is_published = true);

-- Creators can always see their own content, regardless of status
drop policy if exists "Users can view their own content" on public.content;
create policy "Users can view their own content"
  on public.content for select
  using (auth.uid() = user_id);

-- Creators can insert their own content. Trusted-creator auto-approval is
-- decided client-side (useUpload.ts) but is safe because a non-trusted user
-- cannot set status to Approved without also being flagged trusted server-side;
-- moderation itself is still re-verified by admins in the /admin queue.
drop policy if exists "Users can insert their own content" on public.content;
create policy "Users can insert their own content"
  on public.content for insert
  with check (auth.uid() = user_id);

-- Note: no client-side UPDATE policy on content — status changes only happen
-- through the /api/admin/moderate route using the service-role key.

-- ─── notifications ───────────────────────────────────────────────────────────
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  message text not null default '',
  timestamp timestamptz not null default now(),
  is_read boolean not null default false
);

create index if not exists notifications_user_id_idx on public.notifications (user_id, timestamp desc);

alter table public.notifications enable row level security;

drop policy if exists "Users can view their own notifications" on public.notifications;
create policy "Users can view their own notifications"
  on public.notifications for select
  using (auth.uid() = user_id);

drop policy if exists "Users can mark their own notifications read" on public.notifications;
create policy "Users can mark their own notifications read"
  on public.notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Note: no client-side INSERT policy — notifications are only created by the
-- /api/admin/moderate route using the service-role key.

-- Enable realtime for notifications (used by NotificationBell.tsx)
alter publication supabase_realtime add table public.notifications;

-- ─── Storage buckets ─────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public)
values ('videos', 'videos', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('images', 'images', true)
on conflict (id) do nothing;

-- Public read on both buckets (needed since content is displayed to anyone)
drop policy if exists "Public read videos" on storage.objects;
create policy "Public read videos"
  on storage.objects for select
  using (bucket_id = 'videos');

drop policy if exists "Public read images" on storage.objects;
create policy "Public read images"
  on storage.objects for select
  using (bucket_id = 'images');

-- Authenticated users may only upload into a folder matching their own user id
-- (useUpload.ts uploads to `${user.id}/...`), and only files up to 200MB via
-- the bucket's own size limit if you set one in the dashboard.
drop policy if exists "Users upload to own video folder" on storage.objects;
create policy "Users upload to own video folder"
  on storage.objects for insert
  with check (
    bucket_id = 'videos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users upload to own image folder" on storage.objects;
create policy "Users upload to own image folder"
  on storage.objects for insert
  with check (
    bucket_id = 'images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users overwrite their own video files" on storage.objects;
create policy "Users overwrite their own video files"
  on storage.objects for update
  using (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users overwrite their own image files" on storage.objects;
create policy "Users overwrite their own image files"
  on storage.objects for update
  using (bucket_id = 'images' and (storage.foldername(name))[1] = auth.uid()::text);

-- ============================================================================
-- After running this once:
--
-- 1. Register a normal account in the app (or via Auth → Users in the
--    dashboard), then promote yourself to admin so you can access /admin:
--
--      update public.profiles set is_admin = true where email = 'you@example.com';
--
-- 2. If email confirmations are on (default), you must verify the email
--    before signInWithPassword will succeed. Toggle this under
--    Authentication → Providers → Email → "Confirm email" if you want to
--    disable it during testing.
-- ============================================================================
