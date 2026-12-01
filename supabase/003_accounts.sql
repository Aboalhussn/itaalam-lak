-- Itaalam Lak: optional accounts (Supabase Auth, email + password) with cloud progress sync.
-- Run once in the SQL editor after 001 and 002. Safe to run again.

create table if not exists public.progress (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  state      jsonb not null,
  updated_at bigint not null,          -- client clock (ms) of the saved state
  device     text,
  synced_at  timestamptz not null default now()
);

alter table public.progress enable row level security;

-- Each signed-in learner can only see and change their own row.
drop policy if exists "own progress read" on public.progress;
drop policy if exists "own progress insert" on public.progress;
drop policy if exists "own progress update" on public.progress;
drop policy if exists "own progress delete" on public.progress;
create policy "own progress read"   on public.progress for select to authenticated using (auth.uid() = user_id);
create policy "own progress insert" on public.progress for insert to authenticated with check (auth.uid() = user_id);
create policy "own progress update" on public.progress for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own progress delete" on public.progress for delete to authenticated using (auth.uid() = user_id);

grant select, insert, update, delete on public.progress to authenticated;
revoke all on public.progress from anon;
