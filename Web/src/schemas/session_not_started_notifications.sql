-- Session deadline automation: portal event when a run is not started by start+5,
-- and allow claim rows for session_not_started in job_push_notifications_sent.
-- Run in Supabase SQL Editor (safe to re-run).

-- ── Portal job events ─────────────────────────────────────────────────────────

do $$
declare
  r record;
begin
  for r in
    select conname
    from pg_constraint
    where conrelid = 'public.job_event_notifications'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%event_type%'
  loop
    execute format('alter table public.job_event_notifications drop constraint if exists %I', r.conname);
  end loop;
end $$;

alter table public.job_event_notifications
  add constraint job_event_notifications_event_type_check check (
    event_type in (
      'job_driver_assigned',
      'job_driver_removed',
      'job_pa_assigned',
      'job_pa_removed',
      'job_completed',
      'session_not_started'
    )
  );

-- ── Push claim / dedupe table ─────────────────────────────────────────────────

do $$
declare
  r record;
begin
  for r in
    select conname
    from pg_constraint
    where conrelid = 'public.job_push_notifications_sent'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%notification_type%'
  loop
    execute format('alter table public.job_push_notifications_sent drop constraint if exists %I', r.conname);
  end loop;
end $$;

alter table public.job_push_notifications_sent
  add constraint job_push_notifications_sent_notification_type_check check (
    notification_type in (
      'reminder_30',
      'job_start',
      'session_not_started'
    )
  );
