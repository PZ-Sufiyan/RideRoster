-- Run once: allow job_sessions.status values skipped and incomplete.
-- skipped    = session never started by scheduled start + 5 min (morning or evening)
-- incomplete = morning: started but not completed by morning_end + 10
--              evening: started but not completed by started_at + (morning duration) + 30

alter table public.job_sessions
  drop constraint if exists job_sessions_status_check;

alter table public.job_sessions
  add constraint job_sessions_status_check check (
    status = any (
      array[
        'pending'::text,
        'active'::text,
        'completed'::text,
        'cancelled'::text,
        'skipped'::text,
        'incomplete'::text
      ]
    )
  );
