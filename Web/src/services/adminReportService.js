import { supabase } from '../lib/supabaseClient'
import { isDeletedStaffStatus, normalizeFleet } from '../utils/fleet'

function pad2(n) {
  return String(n).padStart(2, '0')
}

export function monthLabel(year, month) {
  const d = new Date(Number(year), Number(month) - 1, 1)
  return d.toLocaleString('default', { month: 'short', year: 'numeric' })
}

export function monthInputValue(year, month) {
  return `${year}-${pad2(month)}`
}

export function parseMonthInput(value) {
  const [y, m] = String(value || '').split('-').map(Number)
  if (!y || !m) {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() + 1 }
  }
  return { year: y, month: m }
}

const WEEKDAY_BY_JS_DAY = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
const ON_TIME_GRACE_MINUTES = 15
const IN_CHUNK = 100

const DRIVER_DOC_LABELS = {
  passport: 'Passport',
  driving_license_front: 'Driving Licence (Front)',
  driving_license_back: 'Driving Licence (Back)',
  taxi_badge_front: 'Taxi Badge (Front)',
  taxi_badge_back: 'Taxi Badge (Back)',
  dbs_certificate_front: 'DBS Certificate (Front)',
  dbs_certificate_back: 'DBS Certificate (Back)',
  safeguarding_certificate: 'Safeguarding Certificate',
  right_to_work: 'Right to Work',
}

const VEHICLE_DOC_LABELS = {
  mot_certificate: 'MOT Certificate',
  taxi_license_plate: 'Taxi Licence Plate',
  insurance_certificate: 'Insurance Certificate',
  v5_front: 'V5 (Front)',
  v5_inside: 'V5 (Inside)',
  vehicle_photo: 'Vehicle Photo',
}

const PA_DOC_LABELS = {
  passport: 'Passport',
  safeguarding_certificate: 'Safeguarding Certificate',
  background_check: 'Background Check',
  first_aid_certificate: 'First Aid Certificate',
  other_certificate: 'Other Certificate',
}

function monthDateRange(year, month) {
  const start = `${year}-${pad2(month)}-01`
  const lastDay = new Date(year, month, 0).getDate()
  const end = `${year}-${pad2(month)}-${pad2(lastDay)}`
  return { start, end }
}

function kpi(value, extra = {}) {
  return { value, ...extra }
}

function round1(n) {
  if (!Number.isFinite(n)) return 0
  return Math.round(n * 10) / 10
}

function pct(num, den) {
  if (!den) return 0
  return round1((num / den) * 100)
}

function titleCaseWords(raw) {
  const s = String(raw || '').trim()
  if (!s) return '—'
  return s
    .replace(/_/g, ' ')
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ')
}

function formatStaffStatus(raw) {
  const s = String(raw || '').trim().toLowerCase()
  if (!s) return '—'
  if (s === 'approve' || s === 'approved' || s === 'active') return 'Active'
  if (s === 'pending') return 'Pending'
  if (s === 'suspend' || s === 'suspended') return 'Suspended'
  if (s === 'reject' || s === 'rejected') return 'Rejected'
  if (s === 'deleted') return 'Deleted'
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function isSuspendedStatus(raw) {
  const s = String(raw || '').trim().toLowerCase()
  return s === 'suspend' || s === 'suspended'
}

function formatSessionStatus(raw) {
  const s = String(raw || '').trim().toLowerCase()
  if (s === 'completed') return 'Completed'
  if (s === 'skipped') return 'Skipped'
  if (s === 'incomplete') return 'Incomplete'
  if (s === 'cancelled' || s === 'canceled') return 'Cancelled'
  if (s === 'active') return 'Active'
  if (s === 'pending') return 'Pending'
  return titleCaseWords(s)
}

function formatDirection(raw) {
  const s = String(raw || '').trim().toLowerCase()
  if (s === 'inbound') return 'Evening'
  if (s === 'outbound') return 'Morning'
  return titleCaseWords(s)
}

function isFailedSessionStatus(status) {
  const s = String(status || '').toLowerCase()
  return s === 'skipped' || s === 'incomplete' || s === 'cancelled' || s === 'canceled'
}

function isCompletedSessionStatus(status) {
  return String(status || '').toLowerCase() === 'completed'
}

function isCancelledJob(status) {
  const s = String(status || '').toLowerCase()
  return s === 'cancelled' || s === 'canceled'
}

function personName(first, last) {
  return [first, last].filter(Boolean).join(' ').trim() || '—'
}

function formatDocLabel(documentType, source) {
  const key = String(documentType || '').trim()
  if (source === 'vehicle') return VEHICLE_DOC_LABELS[key] || titleCaseWords(key)
  if (source === 'pa') return PA_DOC_LABELS[key] || titleCaseWords(key)
  return DRIVER_DOC_LABELS[key] || titleCaseWords(key)
}

function daysBetweenInclusive(startYmd, endYmd) {
  const a = new Date(`${startYmd}T00:00:00`)
  const b = new Date(`${endYmd}T00:00:00`)
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 0
  return Math.max(1, Math.round((b - a) / 86400000) + 1)
}

function daysLeftFrom(expiryYmd, asOfYmd) {
  const a = new Date(`${asOfYmd}T00:00:00`)
  const b = new Date(`${expiryYmd}T00:00:00`)
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return null
  return Math.round((b - a) / 86400000)
}

function docBucket(daysLeft) {
  if (daysLeft == null) return 'unknown'
  if (daysLeft < 0) return 'expired'
  if (daysLeft <= 7) return '7'
  if (daysLeft <= 14) return '14'
  if (daysLeft <= 30) return '30'
  return 'ok'
}

function vehicleLabel(v) {
  if (!v) return '—'
  const plate = (v.taxi_license_plate_number || '').trim()
  const name = (v.name || [v.make, v.model].filter(Boolean).join(' ')).trim()
  if (plate && name) return `${plate} · ${name}`
  return plate || name || 'Vehicle'
}

function weekBuckets(year, month) {
  const lastDay = new Date(year, month, 0).getDate()
  const buckets = []
  let start = 1
  let i = 1
  while (start <= lastDay) {
    const end = Math.min(start + 6, lastDay)
    buckets.push({
      label: `Week ${i}`,
      startDay: start,
      endDay: end,
      morning: 0,
      evening: 0,
      count: 0,
    })
    start = end + 1
    i += 1
  }
  return buckets
}

function dayOfMonth(ymd) {
  const n = Number(String(ymd || '').slice(8, 10))
  return Number.isFinite(n) ? n : 0
}

function weekdayKeyForYmd(ymd) {
  const [y, m, d] = String(ymd || '').split('-').map(Number)
  if (!y || !m || !d) return null
  return WEEKDAY_BY_JS_DAY[new Date(y, m - 1, d).getDay()]
}

function chunkArray(arr, size = IN_CHUNK) {
  const out = []
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size))
  return out
}

async function fetchInChunks(table, select, idColumn, ids, extraEq = {}) {
  if (!ids.length) return []
  const rows = []
  for (const chunk of chunkArray(ids)) {
    let q = supabase.from(table).select(select).in(idColumn, chunk)
    for (const [k, v] of Object.entries(extraEq)) {
      q = q.eq(k, v)
    }
    const { data, error } = await q
    if (error) throw error
    rows.push(...(data || []))
  }
  return rows
}

function matchFleetValue(rowFleet, fleet) {
  if (!fleet || fleet === 'all') return true
  return normalizeFleet(rowFleet) === normalizeFleet(fleet)
}

/**
 * Filter a full report payload by fleet without refetching.
 * @param {object} data
 * @param {'all'|'company'|'private'} fleet
 */
export function filterReportByFleet(data, fleet = 'all') {
  if (!data) return data
  if (!fleet || fleet === 'all') {
    return { ...data, meta: { ...data.meta, fleet: 'all' } }
  }

  const ops = data.operationsHealth
  const staff = (ops.staff || []).filter((r) => matchFleetValue(r.fleet, fleet))
  const sessions = (ops.sessions || []).filter((r) => matchFleetValue(r.fleet, fleet))
  const jobsAtRisk = (ops.jobsAtRisk || []).filter((r) => matchFleetValue(r.fleet, fleet))
  const leaveInPeriod = (ops.leaveInPeriod || []).filter((r) => matchFleetValue(r.fleet, fleet))

  let totalSessions = 0
  let completedSessions = 0
  let skippedSessions = 0
  let incompleteSessions = 0
  let cancelledSessions = 0
  let morningTotal = 0
  let morningCompleted = 0
  let eveningTotal = 0
  let eveningCompleted = 0
  const byWeek = (ops.morningVsEvening?.byWeek || []).map((w) => ({
    ...w,
    morning: 0,
    evening: 0,
  }))

  for (const s of sessions) {
    totalSessions += 1
    const st = String(s.statusRaw || s.status || '').toLowerCase()
    if (st === 'completed' || s.status === 'Completed') completedSessions += 1
    if (st === 'skipped' || s.status === 'Skipped') skippedSessions += 1
    if (st === 'incomplete' || s.status === 'Incomplete') incompleteSessions += 1
    if (st === 'cancelled' || st === 'canceled' || s.status === 'Cancelled') cancelledSessions += 1

    const dir = String(s.direction || '').toLowerCase()
    const isEvening = dir === 'evening' || dir === 'inbound'
    if (isEvening) {
      eveningTotal += 1
      if (s.status === 'Completed' || st === 'completed') eveningCompleted += 1
    } else {
      morningTotal += 1
      if (s.status === 'Completed' || st === 'completed') morningCompleted += 1
    }

    const day = dayOfMonth(s.date)
    const week = byWeek.find((w) => day >= w.startDay && day <= w.endDay)
    if (week) {
      if (isEvening) week.evening += s.status === 'Completed' || st === 'completed' ? 1 : 0
      else week.morning += s.status === 'Completed' || st === 'completed' ? 1 : 0
    }
  }

  const activeStaff = staff.filter((s) => !s.idle).length
  const idleStaff = staff.filter((s) => s.idle).length

  const passengerStops = (data.passengerReliability._stops || []).filter((r) =>
    matchFleetValue(r.fleet, fleet),
  )
  const passengerReliability = buildPassengerReliability(passengerStops, data.passengerReliability._passengers)

  const schoolRows = (data.schoolPerformance._schoolRows || []).filter((r) =>
    matchFleetValue(r.fleet, fleet),
  )
  const schoolPerformance = buildSchoolPerformance(schoolRows)

  const complianceDocs = (data.compliance.documents || []).filter((r) => matchFleetValue(r.fleet, fleet))
  const suspendedStaff = (data.compliance.suspendedStaff || []).filter((r) =>
    matchFleetValue(r.fleet, fleet),
  )
  const vehiclesOffRoad = (data.compliance.vehiclesOffRoad || []).filter((r) =>
    matchFleetValue(r.fleet, fleet),
  )
  const compliance = {
    ...data.compliance,
    kpis: buildComplianceKpis(complianceDocs, suspendedStaff.length, vehiclesOffRoad.length),
    documents: complianceDocs,
    suspendedStaff,
    vehiclesOffRoad,
  }

  const sosIncidents = (data.sos.incidents || []).filter((r) => matchFleetValue(r.fleet, fleet))
  const sos = buildSosSection(sosIncidents)

  return {
    ...data,
    meta: { ...data.meta, fleet },
    operationsHealth: {
      ...ops,
      kpis: {
        totalSessions: kpi(totalSessions),
        completedSessions: kpi(completedSessions),
        skippedSessions: kpi(skippedSessions),
        incompleteSessions: kpi(incompleteSessions),
        cancelledSessions: kpi(cancelledSessions),
        completionRate: kpi(pct(completedSessions, totalSessions), { suffix: '%' }),
        activeStaff: kpi(activeStaff),
        idleStaff: kpi(idleStaff),
      },
      morningVsEvening: {
        morning: {
          completed: morningCompleted,
          reliability: pct(morningCompleted, morningTotal),
        },
        evening: {
          completed: eveningCompleted,
          reliability: pct(eveningCompleted, eveningTotal),
        },
        byWeek,
      },
      staff,
      jobsAtRisk,
      sessions,
      leaveInPeriod,
    },
    passengerReliability,
    schoolPerformance,
    compliance,
    sos,
  }
}

function buildPassengerReliability(stops, passengerMeta = new Map()) {
  const totalPassengerStops = stops.length
  const missedStops = stops.filter((s) => s.isMissed)
  const missedPickups = missedStops.length
  const missRate = pct(missedPickups, totalPassengerStops)

  const byPassenger = new Map()
  for (const s of stops) {
    if (!byPassenger.has(s.passengerId)) {
      const meta = passengerMeta.get(s.passengerId) || {}
      byPassenger.set(s.passengerId, {
        id: s.passengerId,
        name: s.passengerName,
        school: s.school,
        jobName: s.jobName,
        wheelchairRequired: Boolean(meta.wheelchairRequired ?? s.wheelchairRequired),
        totalPickups: 0,
        missed: 0,
        reasons: new Map(),
        lastMissedDate: null,
      })
    }
    const row = byPassenger.get(s.passengerId)
    row.totalPickups += 1
    if (s.isMissed) {
      row.missed += 1
      const reason = (s.reason || '').trim() || '—'
      row.reasons.set(reason, (row.reasons.get(reason) || 0) + 1)
      if (!row.lastMissedDate || s.date > row.lastMissedDate) row.lastMissedDate = s.date
      if (s.school && s.school !== '—') row.school = s.school
      if (s.jobName && s.jobName !== '—') row.jobName = s.jobName
    }
  }

  const repeatMissengers = [...byPassenger.values()]
    .filter((p) => p.missed >= 2)
    .map((p) => {
      let topReason = '—'
      let topCount = 0
      for (const [reason, count] of p.reasons.entries()) {
        if (count > topCount) {
          topCount = count
          topReason = reason
        }
      }
      return {
        id: p.id,
        name: p.name,
        school: p.school || '—',
        jobName: p.jobName || '—',
        wheelchairRequired: p.wheelchairRequired,
        totalPickups: p.totalPickups,
        missed: p.missed,
        missRate: pct(p.missed, p.totalPickups),
        lastMissedDate: p.lastMissedDate || '—',
        topReason,
      }
    })
    .sort((a, b) => b.missed - a.missed || b.missRate - a.missRate)

  const segments = [
    { key: true, segment: 'Wheelchair required' },
    { key: false, segment: 'No wheelchair' },
  ].map(({ key, segment }) => {
    const segStops = stops.filter((s) => Boolean(s.wheelchairRequired) === key)
    const passengers = new Set(segStops.map((s) => s.passengerId)).size
    const missed = segStops.filter((s) => s.isMissed).length
    const timed = segStops.filter((s) => s.onTime != null)
    const onTimeCount = timed.filter((s) => s.onTime).length
    return {
      segment,
      passengers,
      stops: segStops.length,
      missed,
      missRate: pct(missed, segStops.length),
      onTimeRate: pct(onTimeCount, timed.length),
    }
  })

  const wcStops = stops.filter((s) => s.wheelchairRequired)
  const wcMissed = wcStops.filter((s) => s.isMissed).length

  const recentMisses = missedStops
    .slice()
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .slice(0, 40)
    .map((m) => ({
      id: m.id,
      date: m.date,
      passengerName: m.passengerName,
      school: m.school,
      jobName: m.jobName,
      direction: m.direction,
      reason: m.reason || '—',
      driverName: m.driverName,
      paName: m.paName,
    }))

  return {
    kpis: {
      totalPassengerStops: kpi(totalPassengerStops),
      missedPickups: kpi(missedPickups),
      missRate: kpi(missRate, { suffix: '%' }),
      repeatMissengers: kpi(repeatMissengers.length),
      wheelchairMissRate: kpi(pct(wcMissed, wcStops.length), { suffix: '%' }),
    },
    repeatMissengers,
    wheelchairPerformance: segments,
    recentMisses,
    _stops: stops,
    _passengers: passengerMeta,
  }
}

function buildSchoolPerformance(schoolSessionRows) {
  const bySchool = new Map()

  for (const row of schoolSessionRows) {
    const key = row.school || '—'
    if (!bySchool.has(key)) {
      bySchool.set(key, {
        school: key,
        city: row.city || '—',
        jobType: row.jobType || '—',
        jobIds: new Set(),
        sessionsDelivered: 0,
        completed: 0,
        morningSessions: 0,
        eveningSessions: 0,
        passengerIds: new Set(),
        stopCount: 0,
        missedStops: 0,
      })
    }
    const s = bySchool.get(key)
    if (row.jobId) s.jobIds.add(row.jobId)
    s.sessionsDelivered += 1
    if (row.completed) s.completed += 1
    if (row.direction === 'Evening') s.eveningSessions += 1
    else s.morningSessions += 1
    for (const pid of row.passengerIds || []) s.passengerIds.add(pid)
    s.stopCount += row.stopCount || 0
    s.missedStops += row.missedStops || 0
    if (row.city && row.city !== '—') s.city = row.city
    if (row.jobType && row.jobType !== '—') s.jobType = row.jobType
  }

  const schools = [...bySchool.values()]
    .map((s) => ({
      school: s.school,
      city: s.city,
      jobType: s.jobType,
      jobs: s.jobIds.size,
      sessionsDelivered: s.sessionsDelivered,
      completionRate: pct(s.completed, s.sessionsDelivered),
      missRate: pct(s.missedStops, s.stopCount),
      morningSessions: s.morningSessions,
      eveningSessions: s.eveningSessions,
      passengers: s.passengerIds.size,
    }))
    .sort((a, b) => b.sessionsDelivered - a.sessionsDelivered)

  const busiest = schools.slice(0, 5)
  const avgCompletionRate = schools.length
    ? round1(schools.reduce((sum, s) => sum + s.completionRate, 0) / schools.length)
    : 0
  const avgMissRate = schools.length
    ? round1(schools.reduce((sum, s) => sum + s.missRate, 0) / schools.length)
    : 0
  const top = busiest[0]

  return {
    kpis: {
      schoolsServed: kpi(schools.length),
      sessionsDelivered: kpi(schools.reduce((sum, s) => sum + s.sessionsDelivered, 0)),
      avgCompletionRate: kpi(avgCompletionRate, { suffix: '%' }),
      avgMissRate: kpi(avgMissRate, { suffix: '%' }),
      busiestSchool: {
        value: top?.school || '—',
        meta: top ? `${top.sessionsDelivered} sessions` : undefined,
      },
    },
    schools,
    busiest,
    morningVsEvening: schools.map((s) => ({
      school: s.school,
      morning: s.morningSessions,
      evening: s.eveningSessions,
    })),
    _schoolRows: schoolSessionRows,
  }
}

function buildComplianceKpis(documents, staffSuspended, vehiclesOffRoadCount) {
  // Readiness = dated docs still valid ÷ all dated docs (expired count against readiness).
  const withExpiry = documents.filter((d) => d.daysLeft != null)
  const valid = withExpiry.filter((d) => d.daysLeft >= 0)
  return {
    readinessPercent: kpi(pct(valid.length, withExpiry.length), { suffix: '%' }),
    expiringIn7: kpi(documents.filter((d) => d.daysLeft >= 0 && d.daysLeft <= 7).length),
    expiringIn14: kpi(documents.filter((d) => d.daysLeft >= 0 && d.daysLeft <= 14).length),
    expiringIn30: kpi(documents.filter((d) => d.daysLeft >= 0 && d.daysLeft <= 30).length),
    alreadyExpired: kpi(documents.filter((d) => d.bucket === 'expired').length),
    staffSuspended: kpi(staffSuspended),
    vehiclesOffRoad: kpi(vehiclesOffRoadCount),
  }
}

function formatDaysLeftLabel(daysLeft) {
  if (daysLeft == null) return '—'
  if (daysLeft < 0) return `${Math.abs(daysLeft)}d ago`
  if (daysLeft === 0) return 'Today'
  return String(daysLeft)
}

function expiredDocsForEntity(documents, entityType, entityId) {
  return documents.filter(
    (d) => d.entityType === entityType && d.entityId === entityId && d.bucket === 'expired',
  )
}

function buildSosSection(incidents) {
  const byDriver = new Map()
  const byPa = new Map()
  const byVehicle = new Map()
  const trendSeed = []

  for (const i of incidents) {
    if (i.driverName && i.driverName !== '—') {
      if (!byDriver.has(i.driverName)) byDriver.set(i.driverName, { name: i.driverName, count: 0, active: 0 })
      const d = byDriver.get(i.driverName)
      d.count += 1
      if (i.status === 'active') d.active += 1
    }
    if (i.paName && i.paName !== '—') {
      if (!byPa.has(i.paName)) byPa.set(i.paName, { name: i.paName, count: 0, active: 0 })
      const p = byPa.get(i.paName)
      p.count += 1
      if (i.status === 'active') p.active += 1
    }
    if (i.vehicleLabel && i.vehicleLabel !== '—') {
      if (!byVehicle.has(i.vehicleLabel)) {
        byVehicle.set(i.vehicleLabel, { label: i.vehicleLabel, count: 0, active: 0 })
      }
      const v = byVehicle.get(i.vehicleLabel)
      v.count += 1
      if (i.status === 'active') v.active += 1
    }
  }

  const repeats = []
  for (const d of byDriver.values()) {
    if (d.count > 1) {
      const last = incidents
        .filter((i) => i.driverName === d.name)
        .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0]
      repeats.push({
        entityType: 'Driver',
        name: d.name,
        incidents: d.count,
        lastIncidentAt: last?.createdAt || null,
      })
    }
  }
  for (const v of byVehicle.values()) {
    if (v.count > 1) {
      const last = incidents
        .filter((i) => i.vehicleLabel === v.label)
        .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0]
      repeats.push({
        entityType: 'Vehicle',
        name: v.label,
        incidents: v.count,
        lastIncidentAt: last?.createdAt || null,
      })
    }
  }
  repeats.sort((a, b) => b.incidents - a.incidents)

  // Trend weeks derived from incident createdAt day-of-month when period known via meta on first pass
  const trendMap = new Map()
  for (const i of incidents) {
    const day = dayOfMonth(String(i.createdAt || '').slice(0, 10))
    if (!day) continue
    const weekIndex = Math.ceil(day / 7)
    const label = `Week ${weekIndex}`
    trendMap.set(label, (trendMap.get(label) || 0) + 1)
  }
  const trend = [...trendMap.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => Number(a.label.replace(/\D/g, '')) - Number(b.label.replace(/\D/g, '')))

  if (!trend.length) {
    for (let w = 1; w <= 4; w++) trendSeed.push({ label: `Week ${w}`, count: 0 })
  }

  return {
    kpis: {
      totalIncidents: kpi(incidents.length),
      active: kpi(incidents.filter((i) => i.status === 'active').length),
      resolved: kpi(incidents.filter((i) => i.status === 'resolved').length),
      cancelled: kpi(incidents.filter((i) => i.status === 'cancelled').length),
      repeatEntities: kpi(repeats.length),
    },
    trend: trend.length ? trend : trendSeed,
    byDriver: [...byDriver.values()].sort((a, b) => b.count - a.count),
    byPa: [...byPa.values()].sort((a, b) => b.count - a.count),
    byVehicle: [...byVehicle.values()].sort((a, b) => b.count - a.count),
    repeats,
    incidents,
  }
}

/**
 * Build the full admin report for a company/month (all fleets).
 * Use filterReportByFleet() for company/private views.
 */
export async function getAdminReport(companyId, { year, month } = {}) {
  if (!companyId) throw new Error('company_id is required')
  const y = Number(year)
  const m = Number(month)
  if (!y || !m) throw new Error('year and month are required')

  const { start, end } = monthDateRange(y, m)
  const periodLabel = monthLabel(y, m)
  const today = new Date()
  // Compliance is always live (today) — month filter only applies to ops/passenger/school/SOS.
  const complianceAsOf = `${today.getFullYear()}-${pad2(today.getMonth() + 1)}-${pad2(today.getDate())}`

  const [
    companyRes,
    driversRes,
    pasRes,
    vehiclesRes,
    jobsRes,
    sessionsRes,
    driverDocsRes,
    vehicleDocsRes,
    paDocsRes,
    sosRes,
  ] = await Promise.all([
    supabase.from('companies').select('id, company_name').eq('id', companyId).maybeSingle(),
    supabase
      .from('drivers')
      .select('id, first_name, last_name, status, fleet')
      .eq('company_id', companyId),
    supabase
      .from('passenger_assistant')
      .select('id, first_name, surname, status, fleet')
      .eq('company_id', companyId),
    supabase
      .from('vehicles')
      .select(
        'id, name, make, model, taxi_license_plate_number, fleet, status, driver_id, updated_at',
      )
      .eq('company_id', companyId),
    supabase
      .from('jobs')
      .select(
        'id, job_name, job_type, client_school_name, city, status, assigned_driver_id, assigned_pa_id, semester_start, semester_end',
      )
      .eq('company_id', companyId),
    supabase
      .from('job_sessions')
      .select(
        `
        id,
        session_date,
        direction,
        status,
        note,
        driver_id,
        pa_id,
        job_id,
        jobs!inner (
          id,
          company_id,
          job_name,
          job_type,
          client_school_name,
          city,
          status,
          assigned_driver_id,
          assigned_pa_id
        )
      `,
      )
      .eq('jobs.company_id', companyId)
      .gte('session_date', start)
      .lte('session_date', end)
      .order('session_date', { ascending: false }),
    supabase
      .from('driver_documents')
      .select('id, driver_id, document_type, expiry_date')
      .eq('company_id', companyId)
      .not('expiry_date', 'is', null),
    supabase
      .from('vehicle_documents')
      .select('id, vehicle_id, document_type, expiry_date')
      .eq('company_id', companyId)
      .not('expiry_date', 'is', null),
    supabase
      .from('passenger_assistant_documents')
      .select('id, passenger_assistant_id, document_type, expiry_date')
      .not('expiry_date', 'is', null),
    supabase
      .from('sos')
      .select(
        'id, vehicle_id, company_id, driver_id, passenger_assistant_id, longitude, latitude, number_of_passenger, notes, status, created_at',
      )
      .eq('company_id', companyId)
      .gte('created_at', `${start}T00:00:00`)
      .lte('created_at', `${end}T23:59:59.999`)
      .order('created_at', { ascending: false }),
  ])

  if (companyRes.error) throw companyRes.error
  if (driversRes.error) throw driversRes.error
  if (pasRes.error) throw pasRes.error
  if (vehiclesRes.error) throw vehiclesRes.error
  if (jobsRes.error) throw jobsRes.error
  if (sessionsRes.error) throw sessionsRes.error
  if (driverDocsRes.error) throw driverDocsRes.error
  if (vehicleDocsRes.error) throw vehicleDocsRes.error
  if (paDocsRes.error) throw paDocsRes.error
  if (sosRes.error) throw sosRes.error

  const drivers = (driversRes.data || []).filter((d) => !isDeletedStaffStatus(d.status))
  const pas = (pasRes.data || []).filter((p) => !isDeletedStaffStatus(p.status))
  const vehicles = vehiclesRes.data || []
  const jobs = (jobsRes.data || []).filter((j) => !isCancelledJob(j.status))
  const sessions = (sessionsRes.data || []).filter((s) => !isCancelledJob(s.jobs?.status))

  const driverById = new Map(drivers.map((d) => [d.id, d]))
  const paById = new Map(pas.map((p) => [p.id, p]))
  const vehicleById = new Map(vehicles.map((v) => [v.id, v]))
  const jobById = new Map(jobs.map((j) => [j.id, j]))

  const staffIds = [...drivers.map((d) => d.id), ...pas.map((p) => p.id)]
  let leaveRows = []
  if (staffIds.length) {
    const leaveParts = []
    for (const chunk of chunkArray(staffIds)) {
      const { data, error } = await supabase
        .from('leave_requests')
        .select('id, user_id, user_role, leave_type, start_date, end_date, status')
        .in('user_id', chunk)
        .eq('status', 'approved')
        .lte('start_date', end)
        .gte('end_date', start)
      if (error) throw error
      leaveParts.push(...(data || []))
    }
    leaveRows = leaveParts
  }

  const sessionIds = sessions.map((s) => s.id)
  const stopRows = sessionIds.length
    ? await fetchInChunks(
        'job_session_passengers',
        'id, session_id, passenger_id, status, missed_reason, picked_up_at',
        'session_id',
        sessionIds,
      )
    : []

  const passengerIds = [...new Set(stopRows.map((r) => r.passenger_id).filter(Boolean))]
  const passengers = passengerIds.length
    ? await fetchInChunks(
        'passenger',
        'id, first_name, surname, wheelchair_required',
        'id',
        passengerIds,
      )
    : []
  const passengerById = new Map(passengers.map((p) => [p.id, p]))

  const jobIdsFromSessions = [...new Set(sessions.map((s) => s.job_id).filter(Boolean))]
  const schedules = jobIdsFromSessions.length
    ? await fetchInChunks(
        'passenger_schedules',
        'job_id, passenger_id, weekday, direction, pickup_time, exception_date',
        'job_id',
        jobIdsFromSessions,
      )
    : []

  const scheduleIndex = new Map()
  for (const row of schedules) {
    if (row.exception_date) continue
    const key = `${row.job_id}|${row.passenger_id}|${row.weekday}|${row.direction}`
    scheduleIndex.set(key, row)
  }

  // ── Staff activity ───────────────────────────────────────────────
  const staffStats = new Map()
  const ensureStaff = (id, role, person) => {
    if (!id || !person) return null
    if (!staffStats.has(id)) {
      staffStats.set(id, {
        id,
        name: role === 'PA' ? personName(person.first_name, person.surname) : personName(person.first_name, person.last_name),
        role,
        fleet: normalizeFleet(person.fleet),
        status: formatStaffStatus(person.status),
        jobsAssigned: new Set(),
        totalSessions: 0,
        completedSessions: 0,
        skippedSessions: 0,
        incompleteSessions: 0,
        cancelledSessions: 0,
        morningCompleted: 0,
        eveningCompleted: 0,
      })
    }
    return staffStats.get(id)
  }

  for (const d of drivers) ensureStaff(d.id, 'Driver', d)
  for (const p of pas) ensureStaff(p.id, 'PA', p)

  for (const j of jobs) {
    if (j.assigned_driver_id && staffStats.has(j.assigned_driver_id)) {
      staffStats.get(j.assigned_driver_id).jobsAssigned.add(j.id)
    }
    if (j.assigned_pa_id && staffStats.has(j.assigned_pa_id)) {
      staffStats.get(j.assigned_pa_id).jobsAssigned.add(j.id)
    }
  }

  const sessionFleetOf = (s) => {
    const driver = s.driver_id ? driverById.get(s.driver_id) : null
    const pa = s.pa_id ? paById.get(s.pa_id) : null
    const assignedDriver = s.jobs?.assigned_driver_id
      ? driverById.get(s.jobs.assigned_driver_id)
      : null
    return normalizeFleet(driver?.fleet || assignedDriver?.fleet || pa?.fleet || 'company')
  }

  const sessionRows = []
  const jobSessionAgg = new Map()
  const weekBars = weekBuckets(y, m)

  let totalSessions = 0
  let completedSessions = 0
  let skippedSessions = 0
  let incompleteSessions = 0
  let cancelledSessions = 0
  let morningTotal = 0
  let morningCompleted = 0
  let eveningTotal = 0
  let eveningCompleted = 0

  for (const s of sessions) {
    const statusRaw = String(s.status || '').toLowerCase()
    const directionLabel = formatDirection(s.direction)
    const isEvening = String(s.direction || '').toLowerCase() === 'inbound'
    const fleet = sessionFleetOf(s)
    const driver = s.driver_id
      ? driverById.get(s.driver_id)
      : s.jobs?.assigned_driver_id
        ? driverById.get(s.jobs.assigned_driver_id)
        : null
    const pa = s.pa_id
      ? paById.get(s.pa_id)
      : s.jobs?.assigned_pa_id
        ? paById.get(s.jobs.assigned_pa_id)
        : null
    const job = s.jobs || jobById.get(s.job_id) || {}

    totalSessions += 1
    if (isCompletedSessionStatus(statusRaw)) completedSessions += 1
    if (statusRaw === 'skipped') skippedSessions += 1
    if (statusRaw === 'incomplete') incompleteSessions += 1
    if (statusRaw === 'cancelled' || statusRaw === 'canceled') cancelledSessions += 1

    if (isEvening) {
      eveningTotal += 1
      if (isCompletedSessionStatus(statusRaw)) eveningCompleted += 1
    } else {
      morningTotal += 1
      if (isCompletedSessionStatus(statusRaw)) morningCompleted += 1
    }

    const day = dayOfMonth(s.session_date)
    const week = weekBars.find((w) => day >= w.startDay && day <= w.endDay)
    if (week && isCompletedSessionStatus(statusRaw)) {
      if (isEvening) week.evening += 1
      else week.morning += 1
    }

    const bump = (staffId, role, person) => {
      const row = ensureStaff(staffId, role, person)
      if (!row) return
      row.totalSessions += 1
      row.jobsAssigned.add(s.job_id)
      if (isCompletedSessionStatus(statusRaw)) {
        row.completedSessions += 1
        if (isEvening) row.eveningCompleted += 1
        else row.morningCompleted += 1
      }
      if (statusRaw === 'skipped') row.skippedSessions += 1
      if (statusRaw === 'incomplete') row.incompleteSessions += 1
      if (statusRaw === 'cancelled' || statusRaw === 'canceled') row.cancelledSessions += 1
    }
    if (s.driver_id && driverById.has(s.driver_id)) bump(s.driver_id, 'Driver', driverById.get(s.driver_id))
    if (s.pa_id && paById.has(s.pa_id)) bump(s.pa_id, 'PA', paById.get(s.pa_id))

    if (!jobSessionAgg.has(s.job_id)) {
      jobSessionAgg.set(s.job_id, {
        id: s.job_id,
        jobName: job.job_name || '—',
        school: job.client_school_name || '—',
        city: job.city || '—',
        jobType: job.job_type || '—',
        driverName: driver ? personName(driver.first_name, driver.last_name) : '—',
        paName: pa ? personName(pa.first_name, pa.surname) : '—',
        fleet,
        totalSessions: 0,
        failedSessions: 0,
        completedSessions: 0,
      })
    }
    const agg = jobSessionAgg.get(s.job_id)
    agg.totalSessions += 1
    if (isFailedSessionStatus(statusRaw)) agg.failedSessions += 1
    if (isCompletedSessionStatus(statusRaw)) agg.completedSessions += 1
    if (driver) agg.driverName = personName(driver.first_name, driver.last_name)
    if (pa) agg.paName = personName(pa.first_name, pa.surname)
    agg.fleet = fleet

    sessionRows.push({
      id: s.id,
      date: s.session_date,
      jobName: job.job_name || '—',
      school: job.client_school_name || '—',
      direction: directionLabel,
      status: formatSessionStatus(statusRaw),
      statusRaw,
      driverName: driver ? personName(driver.first_name, driver.last_name) : '—',
      paName: pa ? personName(pa.first_name, pa.surname) : '—',
      fleet,
      note: (s.note || '').trim() || '—',
      jobId: s.job_id,
      city: job.city || '—',
      jobType: job.job_type || '—',
    })
  }

  const staff = [...staffStats.values()].map((s) => {
    const jobsAssigned = s.jobsAssigned.size
    const completionRate = pct(s.completedSessions, s.totalSessions)
    const idle = s.completedSessions === 0
    return {
      id: s.id,
      name: s.name,
      role: s.role,
      fleet: s.fleet,
      status: s.status,
      jobsAssigned,
      totalSessions: s.totalSessions,
      completedSessions: s.completedSessions,
      skippedSessions: s.skippedSessions,
      incompleteSessions: s.incompleteSessions,
      cancelledSessions: s.cancelledSessions,
      morningCompleted: s.morningCompleted,
      eveningCompleted: s.eveningCompleted,
      completionRate,
      idle,
    }
  })

  const jobsAtRisk = [...jobSessionAgg.values()]
    .filter((j) => j.failedSessions > 0 && j.totalSessions > 0)
    .map((j) => ({
      ...j,
      failureRate: pct(j.failedSessions, j.totalSessions),
      completionRate: pct(j.completedSessions, j.totalSessions),
    }))
    .sort((a, b) => b.failureRate - a.failureRate || b.failedSessions - a.failedSessions)

  const leaveInPeriod = leaveRows
    .map((lv) => {
      const driver = driverById.get(lv.user_id)
      const pa = paById.get(lv.user_id)
      const role =
        String(lv.user_role || '').toLowerCase() === 'passenger_assistant' || pa
          ? 'PA'
          : 'Driver'
      const person = role === 'PA' ? pa : driver
      if (!person) return null
      return {
        id: lv.id,
        name:
          role === 'PA'
            ? personName(person.first_name, person.surname)
            : personName(person.first_name, person.last_name),
        role,
        fleet: normalizeFleet(person.fleet),
        leaveType: titleCaseWords(lv.leave_type),
        startDate: lv.start_date,
        endDate: lv.end_date,
        days: daysBetweenInclusive(lv.start_date, lv.end_date),
        status: titleCaseWords(lv.status),
      }
    })
    .filter(Boolean)
    .sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)))

  const operationsHealth = {
    kpis: {
      totalSessions: kpi(totalSessions),
      completedSessions: kpi(completedSessions),
      skippedSessions: kpi(skippedSessions),
      incompleteSessions: kpi(incompleteSessions),
      cancelledSessions: kpi(cancelledSessions),
      completionRate: kpi(pct(completedSessions, totalSessions), { suffix: '%' }),
      activeStaff: kpi(staff.filter((s) => !s.idle).length),
      idleStaff: kpi(staff.filter((s) => s.idle).length),
    },
    morningVsEvening: {
      morning: {
        completed: morningCompleted,
        reliability: pct(morningCompleted, morningTotal),
      },
      evening: {
        completed: eveningCompleted,
        reliability: pct(eveningCompleted, eveningTotal),
      },
      byWeek: weekBars,
    },
    staff,
    jobsAtRisk,
    sessions: sessionRows,
    leaveInPeriod,
  }

  // ── Passenger reliability ────────────────────────────────────────
  const sessionById = new Map(sessions.map((s) => [s.id, s]))
  const passengerMeta = new Map(
    passengers.map((p) => [
      p.id,
      {
        wheelchairRequired: Boolean(p.wheelchair_required),
        name: personName(p.first_name, p.surname),
      },
    ]),
  )

  const stopPayload = []
  for (const stop of stopRows) {
    const session = sessionById.get(stop.session_id)
    if (!session) continue
    const job = session.jobs || jobById.get(session.job_id) || {}
    const pax = passengerById.get(stop.passenger_id)
    const driver = session.driver_id ? driverById.get(session.driver_id) : null
    const pa = session.pa_id ? paById.get(session.pa_id) : null
    const status = String(stop.status || '').toLowerCase()
    const isMissed = status === 'missed'
    const wheelchairRequired = Boolean(pax?.wheelchair_required)

    let onTime = null
    if (stop.picked_up_at) {
      const weekday = weekdayKeyForYmd(session.session_date)
      const sched = weekday
        ? scheduleIndex.get(`${session.job_id}|${stop.passenger_id}|${weekday}|${session.direction}`)
        : null
      if (sched?.pickup_time) {
        const picked = new Date(stop.picked_up_at)
        const [hh, mm, ss] = String(sched.pickup_time).split(':').map(Number)
        const scheduled = new Date(
          Number(String(session.session_date).slice(0, 4)),
          Number(String(session.session_date).slice(5, 7)) - 1,
          Number(String(session.session_date).slice(8, 10)),
          hh || 0,
          mm || 0,
          ss || 0,
        )
        const diffMin = (picked.getTime() - scheduled.getTime()) / 60000
        onTime = diffMin <= ON_TIME_GRACE_MINUTES
      }
    }

    stopPayload.push({
      id: stop.id,
      passengerId: stop.passenger_id,
      passengerName: pax ? personName(pax.first_name, pax.surname) : '—',
      school: job.client_school_name || '—',
      jobName: job.job_name || '—',
      date: session.session_date,
      direction: formatDirection(session.direction),
      reason: (stop.missed_reason || '').trim() || (isMissed ? '—' : ''),
      driverName: driver ? personName(driver.first_name, driver.last_name) : '—',
      paName: pa ? personName(pa.first_name, pa.surname) : '—',
      fleet: sessionFleetOf(session),
      wheelchairRequired,
      isMissed,
      onTime,
    })
  }

  const passengerReliability = buildPassengerReliability(stopPayload, passengerMeta)

  // ── School performance ───────────────────────────────────────────
  const stopsBySession = new Map()
  for (const stop of stopRows) {
    if (!stopsBySession.has(stop.session_id)) {
      stopsBySession.set(stop.session_id, { passengerIds: new Set(), stopCount: 0, missedStops: 0 })
    }
    const bag = stopsBySession.get(stop.session_id)
    bag.passengerIds.add(stop.passenger_id)
    bag.stopCount += 1
    if (String(stop.status || '').toLowerCase() === 'missed') bag.missedStops += 1
  }

  const schoolSessionRows = sessionRows.map((s) => {
    const bag = stopsBySession.get(s.id) || { passengerIds: new Set(), stopCount: 0, missedStops: 0 }
    return {
      school: s.school,
      city: s.city,
      jobType: s.jobType,
      jobId: s.jobId,
      fleet: s.fleet,
      completed: s.status === 'Completed',
      direction: s.direction,
      passengerIds: [...bag.passengerIds],
      stopCount: bag.stopCount,
      missedStops: bag.missedStops,
    }
  })
  const schoolPerformance = buildSchoolPerformance(schoolSessionRows)

  // ── Compliance ───────────────────────────────────────────────────
  const paIdSet = new Set(pas.map((p) => p.id))
  const documents = []

  for (const doc of driverDocsRes.data || []) {
    const driver = driverById.get(doc.driver_id)
    if (!driver) continue
    const daysLeft = daysLeftFrom(doc.expiry_date, complianceAsOf)
    const bucket = docBucket(daysLeft)
    documents.push({
      id: doc.id,
      entityType: 'Driver',
      entityName: personName(driver.first_name, driver.last_name),
      fleet: normalizeFleet(driver.fleet),
      documentType: formatDocLabel(doc.document_type, 'driver'),
      expiryDate: doc.expiry_date,
      daysLeft,
      daysLeftLabel: formatDaysLeftLabel(daysLeft),
      bucket,
      status: bucket === 'expired' ? 'Expired' : daysLeft != null && daysLeft <= 30 ? 'Expiring soon' : 'Valid',
      entityId: driver.id,
    })
  }

  for (const doc of paDocsRes.data || []) {
    if (!paIdSet.has(doc.passenger_assistant_id)) continue
    const pa = paById.get(doc.passenger_assistant_id)
    if (!pa) continue
    const daysLeft = daysLeftFrom(doc.expiry_date, complianceAsOf)
    const bucket = docBucket(daysLeft)
    documents.push({
      id: doc.id,
      entityType: 'PA',
      entityName: personName(pa.first_name, pa.surname),
      fleet: normalizeFleet(pa.fleet),
      documentType: formatDocLabel(doc.document_type, 'pa'),
      expiryDate: doc.expiry_date,
      daysLeft,
      daysLeftLabel: formatDaysLeftLabel(daysLeft),
      bucket,
      status: bucket === 'expired' ? 'Expired' : daysLeft != null && daysLeft <= 30 ? 'Expiring soon' : 'Valid',
      entityId: pa.id,
    })
  }

  for (const doc of vehicleDocsRes.data || []) {
    const vehicle = vehicleById.get(doc.vehicle_id)
    if (!vehicle) continue
    const daysLeft = daysLeftFrom(doc.expiry_date, complianceAsOf)
    const bucket = docBucket(daysLeft)
    documents.push({
      id: doc.id,
      entityType: 'Vehicle',
      entityName: vehicleLabel(vehicle),
      fleet: normalizeFleet(vehicle.fleet),
      documentType: formatDocLabel(doc.document_type, 'vehicle'),
      expiryDate: doc.expiry_date,
      daysLeft,
      daysLeftLabel: formatDaysLeftLabel(daysLeft),
      bucket,
      status: bucket === 'expired' ? 'Expired' : daysLeft != null && daysLeft <= 30 ? 'Expiring soon' : 'Valid',
      entityId: vehicle.id,
    })
  }

  documents.sort((a, b) => (a.daysLeft ?? 9999) - (b.daysLeft ?? 9999))

  // Only staff/vehicles that are suspended/off-road AND have at least one expired document.
  const suspendedStaff = [
    ...drivers
      .filter((d) => isSuspendedStatus(d.status))
      .map((d) => {
        const expiredDocs = expiredDocsForEntity(documents, 'Driver', d.id)
        if (!expiredDocs.length) return null
        const worst = expiredDocs.reduce((a, b) => (a.daysLeft < b.daysLeft ? a : b))
        return {
          id: d.id,
          name: personName(d.first_name, d.last_name),
          role: 'Driver',
          fleet: normalizeFleet(d.fleet),
          documentType: expiredDocs.map((x) => x.documentType).join(', '),
          suspendedOn: worst.expiryDate,
          expiredCount: expiredDocs.length,
        }
      })
      .filter(Boolean),
    ...pas
      .filter((p) => isSuspendedStatus(p.status))
      .map((p) => {
        const expiredDocs = expiredDocsForEntity(documents, 'PA', p.id)
        if (!expiredDocs.length) return null
        const worst = expiredDocs.reduce((a, b) => (a.daysLeft < b.daysLeft ? a : b))
        return {
          id: p.id,
          name: personName(p.first_name, p.surname),
          role: 'PA',
          fleet: normalizeFleet(p.fleet),
          documentType: expiredDocs.map((x) => x.documentType).join(', '),
          suspendedOn: worst.expiryDate,
          expiredCount: expiredDocs.length,
        }
      })
      .filter(Boolean),
  ]

  const vehiclesOffRoad = vehicles
    .filter((v) => String(v.status || '').toLowerCase() === 'off_road')
    .map((v) => {
      const expiredDocs = expiredDocsForEntity(documents, 'Vehicle', v.id)
      if (!expiredDocs.length) return null
      const worst = expiredDocs.reduce((a, b) => (a.daysLeft < b.daysLeft ? a : b))
      const linked = v.driver_id ? driverById.get(v.driver_id) : null
      return {
        id: v.id,
        label: vehicleLabel(v),
        fleet: normalizeFleet(v.fleet),
        documentType: expiredDocs.map((x) => x.documentType).join(', '),
        offRoadOn: worst.expiryDate,
        linkedDriver: linked ? personName(linked.first_name, linked.last_name) : 'Unassigned',
        expiredCount: expiredDocs.length,
      }
    })
    .filter(Boolean)

  const compliance = {
    kpis: buildComplianceKpis(documents, suspendedStaff.length, vehiclesOffRoad.length),
    documents,
    suspendedStaff,
    vehiclesOffRoad,
  }

  // ── SOS ──────────────────────────────────────────────────────────
  const sosIncidents = (sosRes.data || []).map((row) => {
    const vehicle = row.vehicle_id ? vehicleById.get(row.vehicle_id) : null
    const driver = row.driver_id ? driverById.get(row.driver_id) : null
    const pa = row.passenger_assistant_id ? paById.get(row.passenger_assistant_id) : null
    return {
      id: row.id,
      createdAt: row.created_at,
      status: String(row.status || '').toLowerCase(),
      driverName: driver ? personName(driver.first_name, driver.last_name) : '—',
      paName: pa ? personName(pa.first_name, pa.surname) : '—',
      vehicleLabel: vehicleLabel(vehicle),
      fleet: normalizeFleet(vehicle?.fleet || driver?.fleet || pa?.fleet || 'company'),
      passengerCount: Number(row.number_of_passenger) || 0,
      latitude: Number(row.latitude) || 0,
      longitude: Number(row.longitude) || 0,
      notes: (row.notes || '').trim() || '—',
    }
  })

  const sos = buildSosSection(sosIncidents)

  return {
    meta: {
      companyName: companyRes.data?.company_name || '',
      periodLabel,
      year: y,
      month: m,
      fleet: 'all',
      dataSource: 'supabase',
      generatedAt: new Date().toISOString(),
    },
    operationsHealth,
    passengerReliability,
    schoolPerformance,
    compliance,
    sos,
  }
}
