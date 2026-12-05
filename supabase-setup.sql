-- Run once in your own Supabase project's SQL Editor.
create table if not exists public.tracker_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.tracker_data enable row level security;

create policy "read own tracker" on public.tracker_data
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "insert own tracker" on public.tracker_data
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own tracker" on public.tracker_data
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

