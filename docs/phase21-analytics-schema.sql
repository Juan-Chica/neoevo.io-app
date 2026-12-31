-- PHASE 21 SCHEMA CANDIDATE — NOT APPLIED TO PRODUCTION.
-- Review and rehearse on NeoEvo Staging before generating/deploying a migration.
-- Do not run against production until Juan approves the database rollout.
begin;

create table public.neoevo_visitor_events (
  session_id uuid not null,
  surface text not null check (surface in ('office','accessible','booking')),
  event_name text not null,
  target text not null,
  received_at timestamptz not null default now(),
  primary key (session_id,surface,event_name,target),
  constraint neoevo_event_allowlist check (
    (event_name='visit' and target='page') or
    (event_name='location' and target in ('left','center','right','shelf','phone','showroom')) or
    (event_name='section' and target in ('home','services','packages','work','about','contact','booking','dashboard','demo')) or
    (event_name='tour' and target in ('started','completed','exited')) or
    (event_name='engagement' and target='automation_started') or
    (event_name='intent' and target in ('booking','contact','call','sms','email','whatsapp','messenger')) or
    (event_name='outbound' and target in ('portal','paintwork','nevodrive','instagram')) or
    (event_name='conversion' and target in ('booking_saved','message_sent'))
  )
);
create index neoevo_visitor_events_received_at_idx on public.neoevo_visitor_events(received_at);
alter table public.neoevo_visitor_events enable row level security;
revoke all on public.neoevo_visitor_events from public, anon, authenticated;
-- Explicit column privileges: neither client can choose receipt time. Only
-- anonymous writes are used; the browser does not attach an auth user token.
grant insert(session_id,surface,event_name,target) on public.neoevo_visitor_events to anon;
grant select on public.neoevo_visitor_events to authenticated;
create policy neoevo_anonymous_signal_insert on public.neoevo_visitor_events
  for insert to anon with check (true);
create policy neoevo_owner_report_read on public.neoevo_visitor_events
  for select to authenticated
  using ((select auth.jwt()->'app_metadata'->>'neoevo_analytics_admin') = 'true');

-- SECURITY INVOKER: never bypass RLS. Only the explicitly granted app_metadata
-- role is an analytics owner. Do not use user_metadata or all-auth access.
create function public.neoevo_visitor_report(p_days integer default 30)
returns jsonb
language plpgsql stable security invoker set search_path = ''
as $report$
declare
  end_day date := (now() at time zone 'UTC')::date;
  start_day date;
  result jsonb;
begin
  if coalesce(auth.jwt()->'app_metadata'->>'neoevo_analytics_admin','false') <> 'true' then
    raise exception 'Analytics owner access required' using errcode='42501';
  end if;
  if p_days is null or p_days not in (7,30,90) then
    raise exception 'Unsupported date range' using errcode='22023';
  end if;
  start_day := end_day - (p_days - 1);
  with events as materialized (
    select session_id,surface,event_name,target,(received_at at time zone 'UTC')::date as day
    from public.neoevo_visitor_events
    where received_at >= (start_day::timestamp at time zone 'UTC')
      and received_at < ((end_day+1)::timestamp at time zone 'UTC')
  ),
  /* Keep category names/targets in sync with analyticsModel.js. */
  allowed as (
    select k as event_name, jsonb_array_elements_text(v) as target
    from jsonb_each('{"location":["left","center","right","shelf","phone","showroom"],
      "section":["home","services","packages","work","about","contact","booking","dashboard","demo"],
      "tour":["started","completed","exited"],"engagement":["automation_started"],
      "intent":["booking","contact","call","sms","email","whatsapp","messenger"],
      "outbound":["portal","paintwork","nevodrive","instagram"],
      "conversion":["booking_saved","message_sent"]}'::jsonb) as x(k,v)
  ),
  grouped as (
    select event_name,target,count(distinct session_id) as sessions from events group by event_name,target
  ),
  category_groups as (
    select a.event_name,jsonb_object_agg(a.target,coalesce(g.sessions,0)) as counts
    from allowed a left join grouped g using(event_name,target) group by a.event_name
  ),
  surface_counts as (
    select s.surface,count(distinct e.session_id) as sessions
    from (values ('office'),('accessible'),('booking')) as s(surface)
    left join events e using(surface) group by s.surface
  ),
  daily_counts as (
    select day,count(distinct session_id) as sessions,
      count(distinct session_id) filter(where event_name='conversion') as converted
    from events group by day
  ),
  days as (select generate_series(start_day::timestamp,end_day::timestamp,interval '1 day')::date as day)
  select jsonb_build_object(
    'days',p_days,'from',start_day::text,'to',end_day::text,
    'totals',(select jsonb_build_object(
      'sessions',count(distinct session_id),
      'engaged',count(distinct session_id) filter(where event_name<>'visit'),
      'intent',count(distinct session_id) filter(where event_name in ('intent','conversion')),
      'converted',count(distinct session_id) filter(where event_name='conversion'),
      'bookings',count(distinct session_id) filter(where event_name='conversion' and target='booking_saved'),
      'messages',count(distinct session_id) filter(where event_name='conversion' and target='message_sent')
    ) from events),
    'categories',(select jsonb_object_agg(event_name,counts) from category_groups),
    'surfaces',(select jsonb_object_agg(surface,sessions) from surface_counts),
    'trend',(select jsonb_agg(jsonb_build_object('day',days.day::text,'sessions',coalesce(dc.sessions,0),'converted',coalesce(dc.converted,0)) order by days.day)
      from days left join daily_counts dc using(day))
  ) into result;
  return result;
end;
$report$;
revoke all on function public.neoevo_visitor_report(integer) from public, anon, authenticated;
grant execute on function public.neoevo_visitor_report(integer) to authenticated;
commit;
