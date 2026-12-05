-- Service-only counters. The daily row also caps abuse through fresh sessions.
create table public.trial_ai_usage (
  key text primary key,
  uses integer not null default 0 check (uses >= 0)
);
alter table public.trial_ai_usage enable row level security;
revoke all on public.trial_ai_usage from public, anon, authenticated;

create function public.reserve_trial_ai_request(session_id uuid)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  daily_key text := 'day:' || (now() at time zone 'UTC')::date::text;
  session_key text := 'session:' || session_id::text;
  daily_uses integer;
  session_uses integer;
begin
  insert into public.trial_ai_usage (key) values (daily_key) on conflict do nothing;
  select uses into daily_uses from public.trial_ai_usage where key = daily_key for update;
  if daily_uses >= 100 then return -1; end if;
  insert into public.trial_ai_usage (key) values (session_key) on conflict do nothing;
  select uses into session_uses from public.trial_ai_usage where key = session_key for update;
  if session_uses >= 2 then return 0; end if;
  update public.trial_ai_usage set uses = uses + 1 where key in (daily_key, session_key);
  return 2 - session_uses;
end;
$$;
revoke all on function public.reserve_trial_ai_request(uuid) from public, anon, authenticated;
grant execute on function public.reserve_trial_ai_request(uuid) to service_role;
grant select, insert, update on public.trial_ai_usage to service_role;
