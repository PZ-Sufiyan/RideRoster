import { supabase } from '../lib/supabaseClient'
import { supabaseAdmin } from '../lib/supabaseAdmin'
import { getCompanyAdminById } from './companyService'
import { getSubAdminById } from './subAdminService'
import {
  createUserNotification,
  NOTIFICATION_TYPE_JOB_COMPLETED,
  NOTIFICATION_TYPE_JOB_REMOVED,
} from './userNotificationService'

export const PORTAL_JOB_EVENT = {
  DRIVER_ASSIGNED: 'job_driver_assigned',
  DRIVER_REMOVED: 'job_driver_removed',
  PA_ASSIGNED: 'job_pa_assigned',
  PA_REMOVED: 'job_pa_removed',
  JOB_COMPLETED: 'job_completed',
  SESSION_NOT_STARTED: 'session_not_started',
}

function formatDriverName(driver) {
  return [driver?.first_name, driver?.last_name].filter(Boolean).join(' ').trim() || 'Driver'
}

/** Visible notification label: job_name only. */
function formatJobName(job) {
  const name = String(job?.job_name || '').trim()
  return name || 'a job'
}

async function getActor() {
  const {
    data: { session },
  } = await supabase.auth.getSession()
  const uid = session?.user?.id || null
  if (!uid) return { actorId: null, actorName: 'Admin' }

  const admin = await getCompanyAdminById(uid)
  if (admin?.company_id) {
    return { actorId: uid, actorName: admin.full_name || 'Admin' }
  }

  const sub = await getSubAdminById(uid)
  if (sub?.company_id) {
    return { actorId: uid, actorName: sub.name || 'Admin' }
  }

  return { actorId: uid, actorName: 'Admin' }
}

async function loadDriver(driverId) {
  if (!driverId) return null
  const { data, error } = await supabaseAdmin
    .from('drivers')
    .select('id, first_name, last_name, fleet')
    .eq('id', driverId)
    .maybeSingle()
  if (error) throw error
  return data
}

async function loadPa(paId) {
  if (!paId) return null
  const { data, error } = await supabaseAdmin
    .from('passenger_assistant')
    .select('id, first_name, surname, fleet')
    .eq('id', paId)
    .maybeSingle()
  if (error) throw error
  return data
}

function formatPaName(pa) {
  return [pa?.first_name, pa?.surname].filter(Boolean).join(' ').trim() || 'Passenger Assistant'
}

async function insertPortalEvent({
  companyId,
  jobId,
  driverId = null,
  paId = null,
  eventType,
  title,
  body,
  payload = {},
}) {
  if (!companyId || !jobId) return null
  const { actorId } = await getActor()
  const row = {
    company_id: companyId,
    job_id: jobId,
    driver_id: driverId || null,
    actor_id: actorId,
    event_type: eventType,
    title,
    body,
    payload,
  }
  if (paId) row.pa_id = paId
  const { data, error } = await supabaseAdmin
    .from('job_event_notifications')
    .insert(row)
    .select()
    .single()
  if (error) throw error
  return data
}

function warn(label, err) {
  console.warn(`${label}:`, err?.message || err)
}

/**
 * Portal notification when a company driver is directly assigned (auto-accepted).
 */
export async function notifyPortalCompanyDriverAssigned({ job, driverId, driver = null }) {
  try {
    if (!job?.id || !job?.company_id || !driverId) return null

    const driverRow = driver?.id ? driver : await loadDriver(driverId)
    if (!driverRow?.id) return null

    const { actorName } = await getActor()
    const driverName = formatDriverName(driverRow)
    const jobName = formatJobName(job)

    return insertPortalEvent({
      companyId: job.company_id,
      jobId: job.id,
      driverId: driverRow.id,
      eventType: PORTAL_JOB_EVENT.DRIVER_ASSIGNED,
      title: 'Driver Assigned:',
      body: `${actorName} assigned ${driverName} to ${jobName}.`,
      payload: {
        event: PORTAL_JOB_EVENT.DRIVER_ASSIGNED,
        actor_name: actorName,
        driver_name: driverName,
        job_name: jobName,
      },
    })
  } catch (err) {
    warn('Company driver assignment portal notification failed', err)
    return null
  }
}

/**
 * Manual driver removal: portal event for admins/sub-admins + driver in-app/push.
 */
export async function notifyManualDriverJobRemoval({
  job,
  driverId,
  driver = null,
}) {
  try {
    if (!job?.id || !driverId) return null

    const driverRow = driver?.id ? driver : await loadDriver(driverId)
    if (!driverRow?.id) return null

    const { actorName } = await getActor()
    const driverName = formatDriverName(driverRow)
    const jobName = formatJobName(job)
    const payload = {
      event: PORTAL_JOB_EVENT.DRIVER_REMOVED,
      actor_name: actorName,
      driver_name: driverName,
      job_id: job.id,
      job_name: jobName,
    }

    if (job.company_id) {
      await insertPortalEvent({
        companyId: job.company_id,
        jobId: job.id,
        driverId: driverRow.id,
        eventType: PORTAL_JOB_EVENT.DRIVER_REMOVED,
        title: 'Driver Removed:',
        body: `${actorName} removed ${driverName} from ${jobName}.`,
        payload,
      })
    }

    await createUserNotification({
      userId: driverRow.id,
      companyId: job.company_id ?? null,
      notificationType: NOTIFICATION_TYPE_JOB_REMOVED,
      title: 'Removed from Job',
      body: `You have been removed from ${jobName}.`,
      referenceId: job.id,
      sendPush: true,
      payload,
    })

    return true
  } catch (err) {
    warn('Manual driver job removal notification failed', err)
    return null
  }
}

/**
 * Portal notification when a PA is assigned to a job.
 */
export async function notifyPortalPaAssigned({ job, paId, pa = null }) {
  try {
    if (!job?.id || !job?.company_id || !paId) return null

    const paRow = pa?.id ? pa : await loadPa(paId)
    if (!paRow?.id) return null

    const { actorName } = await getActor()
    const paName = formatPaName(paRow)
    const jobName = formatJobName(job)

    return insertPortalEvent({
      companyId: job.company_id,
      jobId: job.id,
      paId: paRow.id,
      eventType: PORTAL_JOB_EVENT.PA_ASSIGNED,
      title: 'PA Assigned:',
      body: `${actorName} assigned ${paName} to ${jobName}.`,
      payload: {
        event: PORTAL_JOB_EVENT.PA_ASSIGNED,
        actor_name: actorName,
        pa_name: paName,
        job_name: jobName,
      },
    })
  } catch (err) {
    warn('PA assignment portal notification failed', err)
    return null
  }
}

/**
 * Manual PA removal: portal event for admins/sub-admins + PA in-app/push.
 */
export async function notifyManualPaJobRemoval({
  job,
  paId,
  pa = null,
}) {
  try {
    if (!job?.id || !paId) return null

    const paRow = pa?.id ? pa : await loadPa(paId)
    if (!paRow?.id) return null

    const { actorName } = await getActor()
    const paName = formatPaName(paRow)
    const jobName = formatJobName(job)
    const payload = {
      event: PORTAL_JOB_EVENT.PA_REMOVED,
      actor_name: actorName,
      pa_name: paName,
      job_id: job.id,
      job_name: jobName,
    }

    if (job.company_id) {
      await insertPortalEvent({
        companyId: job.company_id,
        jobId: job.id,
        paId: paRow.id,
        eventType: PORTAL_JOB_EVENT.PA_REMOVED,
        title: 'PA Removed:',
        body: `${actorName} removed ${paName} from ${jobName}.`,
        payload,
      })
    }

    await createUserNotification({
      userId: paRow.id,
      companyId: job.company_id ?? null,
      notificationType: NOTIFICATION_TYPE_JOB_REMOVED,
      title: 'Removed from Job',
      body: `You have been removed from ${jobName}.`,
      referenceId: job.id,
      sendPush: true,
      payload,
    })

    return true
  } catch (err) {
    warn('Manual PA job removal notification failed', err)
    return null
  }
}

/**
 * Job completed: in-app portal notice for admins (no portal push) +
 * in-app + push for the released driver.
 */
export async function notifyJobCompletedDriverReleased({
  job,
  driverId,
  driver = null,
}) {
  try {
    if (!job?.id || !driverId) return null

    const driverRow = driver?.id ? driver : await loadDriver(driverId)
    if (!driverRow?.id) return null

    const driverName = formatDriverName(driverRow)
    const jobName = formatJobName(job)
    const payload = {
      event: PORTAL_JOB_EVENT.JOB_COMPLETED,
      driver_name: driverName,
      job_id: job.id,
      job_name: jobName,
    }

    if (job.company_id) {
      try {
        await insertPortalEvent({
          companyId: job.company_id,
          jobId: job.id,
          driverId: driverRow.id,
          eventType: PORTAL_JOB_EVENT.JOB_COMPLETED,
          title: 'Job Completed:',
          body: `${jobName} is completed. ${driverName} is now available for other jobs.`,
          payload,
        })
      } catch (portalErr) {
        warn('Job completed portal notification failed', portalErr)
      }
    }

    try {
      await createUserNotification({
        userId: driverRow.id,
        companyId: job.company_id ?? null,
        notificationType: NOTIFICATION_TYPE_JOB_COMPLETED,
        title: 'Job Completed',
        body: `${jobName} is completed. You are now available for other jobs.`,
        referenceId: job.id,
        sendPush: true,
        payload,
      })
    } catch (driverErr) {
      warn('Job completed driver notification failed', driverErr)
    }

    return true
  } catch (err) {
    warn('Job completed driver release notification failed', err)
    return null
  }
}

/**
 * Job completed: in-app portal notice for admins (no portal push) +
 * in-app + push for the released PA.
 */
export async function notifyJobCompletedPaReleased({
  job,
  paId,
  pa = null,
}) {
  try {
    if (!job?.id || !paId) return null

    const paRow = pa?.id ? pa : await loadPa(paId)
    if (!paRow?.id) return null

    const paName = formatPaName(paRow)
    const jobName = formatJobName(job)
    const payload = {
      event: PORTAL_JOB_EVENT.JOB_COMPLETED,
      pa_name: paName,
      job_id: job.id,
      job_name: jobName,
    }

    if (job.company_id) {
      try {
        await insertPortalEvent({
          companyId: job.company_id,
          jobId: job.id,
          paId: paRow.id,
          eventType: PORTAL_JOB_EVENT.JOB_COMPLETED,
          title: 'Job Completed:',
          body: `${jobName} is completed. ${paName} is now available for other jobs.`,
          payload,
        })
      } catch (portalErr) {
        warn('Job completed PA portal notification failed', portalErr)
      }
    }

    try {
      await createUserNotification({
        userId: paRow.id,
        companyId: job.company_id ?? null,
        notificationType: NOTIFICATION_TYPE_JOB_COMPLETED,
        title: 'Job Completed',
        body: `${jobName} is completed. You are now available for other jobs.`,
        referenceId: job.id,
        sendPush: true,
        payload,
      })
    } catch (paErr) {
      warn('Job completed PA notification failed', paErr)
    }

    return true
  } catch (err) {
    warn('Job completed PA release notification failed', err)
    return null
  }
}
