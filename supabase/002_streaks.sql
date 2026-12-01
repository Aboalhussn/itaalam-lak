-- Itaalam Lak: friends' app-open streaks (days in a row each friend opened the app).
-- Run this once in the Supabase SQL editor (after schema.sql). Safe to run again.

create table if not exists public.members (
  group_code  text not null check (group_code ~ '^ITL-[0-9]{4}$'),
  device_id   uuid not null,
  name        text not null check (char_length(name) between 1 and 30),
  streak      int  not null default 0 check (streak >= 0 and streak < 100000),
  best_streak int  not null default 0 check (best_streak >= 0 and best_streak < 100000),
  last_day    text not null check (last_day ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'), -- Asia/Baghdad day of the last open
  updated_at  timestamptz not null default now(),
  primary key (group_code, device_id)
);

alter table public.members enable row level security;

drop policy if exists "read members" on public.members;
create policy "read members" on public.members for select to anon, authenticated using (true);

revoke insert, update, delete on public.members from anon, authenticated;

create or replace function public.upsert_member(p_group text, p_device uuid, p_name text, p_streak int, p_best int, p_last_day text)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.members (group_code, device_id, name, streak, best_streak, last_day, updated_at)
  values (upper(p_group), p_device, left(trim(p_name), 30), greatest(p_streak, 0), greatest(p_best, p_streak, 0), p_last_day, now())
  on conflict (group_code, device_id)
  do update set name = excluded.name,
                streak = excluded.streak,
                best_streak = greatest(public.members.best_streak, excluded.best_streak),
                last_day = excluded.last_day,
                updated_at = now();
$$;

-- Leaving a group also removes the streak row.
create or replace function public.leave_group(p_group text, p_device uuid)
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.scores  where group_code = upper(p_group) and device_id = p_device;
  delete from public.members where group_code = upper(p_group) and device_id = p_device;
$$;

grant execute on function public.upsert_member(text, uuid, text, int, int, text) to anon, authenticated;
grant execute on function public.leave_group(text, uuid) to anon, authenticated;
