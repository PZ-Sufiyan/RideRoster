import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react'
import { supabase } from '../lib/supabaseClient'
import { getCompanyAdminById, getCompanyById } from '../services/companyService'
import {
  filterReportByFleet,
  getAdminReport,
  monthInputValue,
  monthLabel,
} from '../services/adminReportService'

/** @type {{
  key: string | null,
  year: number | null,
  month: number | null,
  fleet: string,
  activeTab: string,
  companyId: string | null,
  companyName: string,
  data: object | null,
  error: string | null,
  isFetching: boolean,
}} */
let store = {
  key: null,
  year: null,
  month: null,
  fleet: 'all',
  activeTab: 'operations',
  companyId: null,
  companyName: '',
  data: null,
  error: null,
  isFetching: false,
}
let fetchPromise = null
let fetchKey = null
const listeners = new Set()

function emit() {
  listeners.forEach((l) => l())
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getSnapshot() {
  return store
}

function reportKey({ year, month }) {
  return `${year}-${month}`
}

function defaultMonth() {
  const now = new Date()
  return { year: now.getFullYear(), month: now.getMonth() + 1 }
}

async function fetchAdminReport({ year, month, background = false } = {}) {
  const key = reportKey({ year, month })
  if (fetchPromise && fetchKey === key) return fetchPromise

  const hasAnyCache = store.data !== null

  store = {
    ...store,
    year,
    month,
    isFetching: true,
    // Keep previous payload visible while loading another month (compliance stays up too).
    data: store.data,
    ...(background || hasAnyCache ? {} : { error: null }),
  }
  emit()

  fetchKey = key
  const runKey = key
  fetchPromise = (async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      const uid = session?.user?.id
      if (!uid) {
        throw Object.assign(new Error('Not authenticated.'), { code: 'AUTH' })
      }

      const admin = await getCompanyAdminById(uid)
      const companyId = admin?.company_id
      if (!companyId) {
        throw Object.assign(new Error('No company linked to your account.'), { code: 'NO_COMPANY' })
      }

      const [company, data] = await Promise.all([
        getCompanyById(companyId),
        getAdminReport(companyId, { year, month }),
      ])

      if (fetchKey !== runKey) return

      store = {
        ...store,
        key,
        year,
        month,
        companyId,
        companyName: company?.company_name || data?.meta?.companyName || '',
        data: {
          ...data,
          meta: {
            ...data.meta,
            companyName: company?.company_name || data?.meta?.companyName || '',
          },
        },
        error: null,
        isFetching: false,
      }
    } catch (e) {
      if (fetchKey !== runKey) return
      const msg = e?.message || 'Could not load report.'
      if (store.data !== null && background) {
        store = { ...store, year, month, isFetching: false }
      } else if (store.data !== null) {
        // Keep stale tabs visible; surface error for retry.
        store = { ...store, year, month, error: msg, isFetching: false }
      } else {
        store = {
          ...store,
          key,
          year,
          month,
          companyId: store.companyId,
          companyName: store.companyName,
          data: null,
          error: msg,
          isFetching: false,
        }
      }
    } finally {
      if (fetchKey === runKey) {
        fetchPromise = null
        fetchKey = null
      }
      emit()
    }
  })()

  return fetchPromise
}

/** Clear cached report (e.g. on logout). */
export function clearAdminReportCache() {
  store = {
    key: null,
    year: null,
    month: null,
    fleet: 'all',
    activeTab: 'operations',
    companyId: null,
    companyName: '',
    data: null,
    error: null,
    isFetching: false,
  }
  fetchPromise = null
  fetchKey = null
  emit()
}

/** Force the next visit to fetch fresh data for the current key. */
export function invalidateAdminReportCache() {
  store = { ...store, data: null, error: null }
  fetchPromise = null
  fetchKey = null
  emit()
}

/**
 * Monthly admin report.
 * Cached by month (module store) — revisit shows data immediately and refreshes in background.
 * Fleet / active tab are also kept so filters survive navigation.
 */
export function useAdminReport() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot)

  const year = snapshot.year ?? defaultMonth().year
  const month = snapshot.month ?? defaultMonth().month
  const fleet = snapshot.fleet || 'all'
  const activeTab = snapshot.activeTab || 'operations'
  const key = reportKey({ year, month })
  const periodReady = snapshot.key === key && snapshot.data !== null
  const hasCache = snapshot.data !== null

  useEffect(() => {
    fetchAdminReport({
      year,
      month,
      background: store.data !== null,
    })
  }, [year, month, key])

  const setMonth = useCallback((nextYear, nextMonth) => {
    const y = Number(nextYear)
    const m = Number(nextMonth)
    if (!y || !m) return
    store = { ...store, year: y, month: m }
    emit()
  }, [])

  const setMonthValue = useCallback(
    (value) => {
      const [y, m] = String(value || '').split('-').map(Number)
      if (!y || !m) return
      setMonth(y, m)
    },
    [setMonth],
  )

  const setFleet = useCallback((nextFleet) => {
    store = { ...store, fleet: nextFleet || 'all' }
    emit()
  }, [])

  const setActiveTab = useCallback((tabId) => {
    store = { ...store, activeTab: tabId || 'operations' }
    emit()
  }, [])

  const reload = useCallback(
    () => fetchAdminReport({ year, month, background: false }),
    [year, month],
  )

  const data = useMemo(() => {
    if (!snapshot.data) return null
    return filterReportByFleet(snapshot.data, fleet)
  }, [snapshot.data, fleet])

  return {
    year,
    month,
    monthValue: monthInputValue(year, month),
    periodLabel: monthLabel(year, month),
    fleet,
    activeTab,
    setMonth,
    setMonthValue,
    setFleet,
    setActiveTab,
    companyId: snapshot.companyId,
    companyName: data?.meta?.companyName || snapshot.companyName || '',
    data,
    // First visit only — never blank the UI when switching months.
    loading: !hasCache && snapshot.error === null,
    refreshing: snapshot.isFetching && hasCache,
    periodReady,
    error: hasCache || snapshot.error ? snapshot.error : null,
    reload,
  }
}
