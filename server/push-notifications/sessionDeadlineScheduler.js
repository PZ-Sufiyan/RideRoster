import cron from 'node-cron'
import {
  formatTimeLabel,
  getDailyScheduleForJob,
  getZonedNow,
  hasRunOnDate,
  parseTimeToMinutes,
  startTimeForDirection,
} from './scheduleResolver.js'
import { isDateInSemester, resolveTimezone } from './timezone.js'

const DIRECTIONS = ['outbound', 'inbound']

/** Minutes after scheduled start before never-started → skipped + admin alert. */
export const START_SKIP_AFTER_MINUTES = 5
/** Minutes after morning_end before active morning session → incomplete. */
export const MORNING_INCOMPLETE_GRACE_MINUTES = 10
/** Extra minutes on top of morning duration for evening incomplete. */
export const EVENING_EXTRA_MINUTES = 30

export const SKIPPED_NOTE =
  'Auto-skipped: session not started within allowed window.'
export const MORNING_INCOMPLETE_NOTE =
  'Auto-marked incomplete: morning session not completed within allowed window.'
export const EVENING_INCOMPLETE_NOTE =
  'Auto-marked incomplete: evening session not completed within allowed duration.'

function formatDriverName(driver) {
  return [driver?.first_name, driver?.last_name].filter(Boolean).join(' ').trim() || 'Driver'
}

/** Visible notification label: job_name only. */
function formatJobName(job) {
  const name = String(job?.job_name || '').trim()
  return name || 'a job'
}

function directionLabel(direction) {
  return direction === 'outbound' ? 'morning' : 'evening'
}

function sessionWasStarted(session) {
  if (!session) return false
  if (session.started_at) return true
  const status = String(session.status || '').trim().toLowerCase()
  return status === 'active' || status === 'completed' || status === 'incomplete'
}

function isTerminalStatus(status) {
  const value = String(status || '').trim().toLowerCase()
  return (
    value === 'completed'
    || value === 'skipped'
    || value === 'incomplete'
    || value === 'cancelled'
  )
}

function eveningMaxDurationMinutes(job) {
  const start = parseTimeToMinutes(job.morning_start_time)
  const end = parseTimeToMinutes(job.morning_end_time)
  if (start == null || end == null) return null
  const morningDuration = end - start
  if (morningDuration <= 0) return null
  return morningDuration + EVENING_EXTRA_MINUTES
}

async function loadDriverTimezones(supabase, driverIds) {
  if (!driverIds.length) return new Map()

  const { data, error } = await supabase
    .from('device_push_tokens')
    .select('user_id, timezone, updated_at')
    .in('user_id', driverIds)
    .order('updated_at', { ascending: false })

  if (error) throw error

  const map = new Map()
  for (const row of data ?? []) {
    if (!map.has(row.user_id)) {
      map.set(row.user_id, resolveTimezone(row.timezone))
    }
  }
  return map
}

async function loadDriver(supabase, driverId) {
  if (!driverId) return null
  const { data, error } = await supabase
    .from('drivers')
    .select('id, first_name, last_name')
    .eq('id', driverId)
    .maybeSingle()
  if (error) throw error
  return data
}

async function claimNotification(supabase, record) {
  const { error } = await supabase
    .from('job_push_notifications_sent')
    .insert(record)

  if (error?.code === '23505') return false
  if (error) throw error
  return true
}

async function loadTodaySessions(supabase, jobId, sessionDate) {
  const { data, error } = await supabase
    .from('job_sessions')
    .select('id, direction, status, started_at, driver_id, pa_id, note')
    .eq('job_id', jobId)
    .eq('session_date', sessionDate)

  if (error) throw error
  return new Map((data ?? []).map((row) => [row.direction, row]))
}

async function upsertSkippedSession(supabase, {
  job,
  direction,
  sessionDate,
  existing,
}) {
  const nowIso = new Date().toISOString()
  const row = {
    job_id: job.id,
    session_date: sessionDate,
    direction,
    status: 'skipped',
    driver_id: job.assigned_driver_id,
    note: SKIPPED_NOTE,
    updated_at: nowIso,
  }
  if (job.assigned_pa_id) row.pa_id = job.assigned_pa_id

  if (existing?.id) {
    const { error } = await supabase
      .from('job_sessions')
      .update({
        status: 'skipped',
        note: SKIPPED_NOTE,
        updated_at: nowIso,
        ...(job.assigned_pa_id && !existing.pa_id
          ? { pa_id: job.assigned_pa_id }
          : {}),
        ...(!existing.driver_id && job.assigned_driver_id
          ? { driver_id: job.assigned_driver_id }
          : {}),
      })
      .eq('id', existing.id)
    if (error) throw error
    return existing.id
  }

  const { data, error } = await supabase
    .from('job_sessions')
    .upsert(row, { onConflict: 'job_id,session_date,direction' })
    .select('id')
    .single()
  if (error) throw error
  return data?.id
}

async function markSessionIncomplete(supabase, { sessionId, note }) {
  if (!sessionId) return
  const { error } = await supabase
    .from('job_sessions')
    .update({
      status: 'incomplete',
      note,
      updated_at: new Date().toISOString(),
    })
    .eq('id', sessionId)
  if (error) throw error
}

async function notifyAdminSessionNotStarted(supabase, {
  job,
  direction,
  sessionDate,
  sessionId,
}) {
  if (!job.company_id || !job.assigned_driver_id) return null

  const claimed = await claimNotification(supabase, {
    job_id: job.id,
    driver_id: job.assigned_driver_id,
    run_date: sessionDate,
    direction,
    notification_type: 'session_not_started',
  })
  if (!claimed) return null

  const driver = await loadDriver(supabase, job.assigned_driver_id)
  const driverName = formatDriverName(driver)
  const jobName = formatJobName(job)
  const route = directionLabel(direction)
  const scheduledStart = formatTimeLabel(startTimeForDirection(job, direction))
  const title = 'Job not started'
  const body = `${driverName} did not start ${jobName} (${route} session). Scheduled ${scheduledStart}`

  const insertRow = {
    company_id: job.company_id,
    job_id: job.id,
    driver_id: job.assigned_driver_id,
    actor_id: null,
    event_type: 'session_not_started',
    title,
    body,
    payload: {
      event: 'session_not_started',
      direction,
      session_date: sessionDate,
      session_id: sessionId || null,
      driver_name: driverName,
      job_name: jobName,
      scheduled_start: scheduledStart,
    },
  }
  if (job.assigned_pa_id) insertRow.pa_id = job.assigned_pa_id

  const { data, error } = await supabase
    .from('job_event_notifications')
    .insert(insertRow)
    .select('id')
    .single()

  if (error) {
    console.warn('session_not_started portal notification failed:', error.message)
    return null
  }
  return data
}

async function processJobSessionDeadlines({ supabase, job, timeZone }) {
  const summary = {
    checked: 0,
    skipped: 0,
    incomplete: 0,
    notified: 0,
  }
  const today = getZonedNow(timeZone)

  if (!isDateInSemester(job, today.date)) {
    return summary
  }

  const sessionMap = await loadTodaySessions(supabase, job.id, today.date)

  for (const direction of DIRECTIONS) {
    summary.checked += 1

    const schedule = await getDailyScheduleForJob(
      supabase,
      job.id,
      today.date,
      direction,
      timeZone,
    )

    if (!hasRunOnDate(job, direction, schedule)) continue

    const startTime = startTimeForDirection(job, direction)
    const startMinutes = parseTimeToMinutes(startTime)
    if (startMinutes == null) continue

    const session = sessionMap.get(direction) || null
    const pastStartSkip =
      today.minutesOfDay > startMinutes + START_SKIP_AFTER_MINUTES

    // Never started → skipped + admin notification (once).
    if (pastStartSkip) {
      const status = String(session?.status || '').trim().toLowerCase()
      const alreadySkipped = status === 'skipped'
      const neverStarted = !session || (
        !isTerminalStatus(session.status) && !sessionWasStarted(session)
      )

      if (alreadySkipped || neverStarted) {
        let sessionId = session?.id || null
        if (neverStarted) {
          sessionId = await upsertSkippedSession(supabase, {
            job,
            direction,
            sessionDate: today.date,
            existing: session,
          })
          summary.skipped += 1
          sessionMap.set(direction, {
            ...(session || {}),
            id: sessionId,
            status: 'skipped',
            started_at: null,
            driver_id: job.assigned_driver_id,
            pa_id: job.assigned_pa_id || session?.pa_id || null,
          })
        }

        const notified = await notifyAdminSessionNotStarted(supabase, {
          job,
          direction,
          sessionDate: today.date,
          sessionId,
        })
        if (notified) summary.notified += 1
      }
    }

    // Started but not finished → incomplete.
    const latest = sessionMap.get(direction) || session
    if (!latest || String(latest.status || '').trim().toLowerCase() !== 'active') {
      continue
    }

    if (direction === 'outbound') {
      const endMinutes = parseTimeToMinutes(job.morning_end_time)
      if (endMinutes == null) continue
      if (today.minutesOfDay <= endMinutes + MORNING_INCOMPLETE_GRACE_MINUTES) {
        continue
      }
      await markSessionIncomplete(supabase, {
        sessionId: latest.id,
        note: MORNING_INCOMPLETE_NOTE,
      })
      summary.incomplete += 1
      continue
    }

    const maxDuration = eveningMaxDurationMinutes(job)
    if (maxDuration == null || !latest.started_at) continue
    const startedAtMs = Date.parse(latest.started_at)
    if (Number.isNaN(startedAtMs)) continue
    const deadlineMs = startedAtMs + maxDuration * 60 * 1000
    if (Date.now() <= deadlineMs) continue

    await markSessionIncomplete(supabase, {
      sessionId: latest.id,
      note: EVENING_INCOMPLETE_NOTE,
    })
    summary.incomplete += 1
  }

  return summary
}

export async function runSessionDeadlineTick(supabase) {
  const { data: jobs, error } = await supabase
    .from('jobs')
    .select(
      'id, company_id, job_name, client_school_name, internal_job_id, '
      + 'assigned_driver_id, assigned_pa_id, driver_approval_status, '
      + 'status, semester_start, semester_end, has_outbound, has_inbound, '
      + 'morning_start_time, morning_end_time, evening_start_time',
    )
    .not('assigned_driver_id', 'is', null)
    .eq('driver_approval_status', 'accepted')
    .neq('status', 'cancelled')
    .neq('status', 'canceled')
    .neq('status', 'completed')

  if (error) throw error

  const driverIds = [...new Set((jobs ?? []).map((job) => job.assigned_driver_id))]
  const driverTimezones = await loadDriverTimezones(supabase, driverIds)

  const totals = {
    jobs: jobs?.length ?? 0,
    skipped: 0,
    incomplete: 0,
    notified: 0,
  }

  for (const job of jobs ?? []) {
    try {
      const timeZone = driverTimezones.get(job.assigned_driver_id)
        ?? resolveTimezone(null)

      const result = await processJobSessionDeadlines({
        supabase,
        job,
        timeZone,
      })
      totals.skipped += result.skipped
      totals.incomplete += result.incomplete
      totals.notified += result.notified
    } catch (err) {
      console.error('session deadline job failed', {
        jobId: job.id,
        error: err instanceof Error ? err.message : err,
      })
    }
  }

  if (totals.skipped > 0 || totals.incomplete > 0 || totals.notified > 0) {
    console.info('session deadline tick', {
      utcAt: new Date().toISOString(),
      ...totals,
    })
  }

  return totals
}

export function startSessionDeadlineScheduler(supabase) {
  const enabled = (process.env.SESSION_DEADLINE_SCHEDULER_ENABLED ?? 'true')
    .toLowerCase() !== 'false'
  if (!enabled) {
    console.info('session deadline scheduler disabled (SESSION_DEADLINE_SCHEDULER_ENABLED=false)')
    return
  }

  const fallbackTz = resolveTimezone(null)
  console.info(
    `session deadline scheduler enabled (per-driver timezone, fallback=${fallbackTz}, every minute)`,
  )

  cron.schedule('* * * * *', async () => {
    try {
      await runSessionDeadlineTick(supabase)
    } catch (error) {
      console.error(
        'session deadline tick failed:',
        error instanceof Error ? error.message : error,
      )
    }
  })
}
