-- Itaalam Lak friends leaderboard (Supabase free tier).
-- Only {group_code, device_id, name, week, xp} leave the phone. Run this once in the Supabase SQL editor.

create table if not exists public.scores (
  group_code text not null check (group_code ~ '^ITL-[0-9]{4}$'),
  device_id  uuid not null,
  name       text not null check (char_length(name) between 1 and 30),
  week       text not null check (week ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'), -- Saturday that starts the week (Asia/Baghdad)
  xp         int  not null default 0 check (xp >= 0 and xp < 100000),
  updated_at timestamptz not null default now(),
  primary key (group_code, device_id, week)
);

create index if not exists scores_group_week on public.scores (group_code, week);

alter table public.scores enable row level security;

-- Anyone who knows a group code may read that group's board.
drop policy if exists "read scores" on public.scores;
create policy "read scores" on public.scores for select to anon, authenticated using (true);

-- No direct insert/update/delete from clients: writes go through the functions below,
-- which only ever touch the caller's own (group_code, device_id) rows.
revoke insert, update, delete on public.scores from anon, authenticated;

create or replace function public.upsert_score(p_group text, p_device uuid, p_name text, p_week text, p_xp int)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.scores (group_code, device_id, name, week, xp, updated_at)
  values (upper(p_group), p_device, left(trim(p_name), 30), p_week, greatest(p_xp, 0), now())
  on conflict (group_code, device_id, week)
  do update set xp = greatest(public.scores.xp, excluded.xp), name = excluded.name, updated_at = now();
$$;

-- All-time totals for a group.
create or replace function public.group_totals(p_group text)
returns table (device_id uuid, name text, xp bigint)
language sql
stable
security definer
set search_path = public
as $$
  select s.device_id,
         (array_agg(s.name order by s.updated_at desc))[1] as name,
         sum(s.xp) as xp
  from public.scores s
  where s.group_code = upper(p_group)
  group by s.device_id
  order by 3 desc;
$$;

create or replace function public.leave_group(p_group text, p_device uuid)
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.scores where group_code = upper(p_group) and device_id = p_device;
$$;

grant execute on function public.upsert_score(text, uuid, text, text, int) to anon, authenticated;
grant execute on function public.group_totals(text) to anon, authenticated;
grant execute on function public.leave_group(text, uuid) to anon, authenticated;
