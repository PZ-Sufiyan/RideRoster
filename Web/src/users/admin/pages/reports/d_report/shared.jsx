import React, { useEffect, useMemo, useState } from 'react'
import {
  HiChevronLeft,
  HiChevronRight,
  HiSearch,
} from 'react-icons/hi'

export function KpiGrid({ children, cols = 'default' }) {
  const colClass =
    cols === '5'
      ? 'grid-cols-2 md:grid-cols-3 xl:grid-cols-5'
      : cols === '3'
        ? 'grid-cols-1 sm:grid-cols-3'
        : 'grid-cols-2 lg:grid-cols-4'
  return <div className={`grid ${colClass} gap-3`}>{children}</div>
}

export function KpiCard({ title, value, suffix = '', note }) {
  const display =
    value == null || value === ''
      ? '—'
      : typeof value === 'number'
        ? `${value.toLocaleString()}${suffix}`
        : value

  return (
    <div className="rounded-2xl border border-gray-100 bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <p className="text-[11px] font-semibold text-gray-500 leading-snug mb-2">{title}</p>
      <p className="text-[22px] font-bold text-gray-900 tracking-tight leading-none truncate" title={String(display)}>
        {display}
      </p>
      {note ? <p className="text-[10px] text-gray-400 mt-2 leading-snug line-clamp-2">{note}</p> : null}
    </div>
  )
}

export function SectionCard({ title, subtitle, icon, action, children, className = '' }) {
  return (
    <section
      className={`rounded-2xl border border-gray-100 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden ${className}`}
    >
      <header className="px-5 py-4 border-b border-gray-50 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex items-start gap-3">
          {icon ? (
            <div className="mt-0.5 w-8 h-8 rounded-lg bg-[#004D6D]/8 text-[#004D6D] flex items-center justify-center shrink-0">
              {icon}
            </div>
          ) : null}
          <div className="min-w-0">
            <h2 className="text-[15px] font-bold text-gray-900 tracking-tight">{title}</h2>
            {subtitle ? <p className="text-[12px] text-gray-400 font-medium mt-0.5">{subtitle}</p> : null}
          </div>
        </div>
        {action ? <div className="shrink-0 w-full sm:w-auto">{action}</div> : null}
      </header>
      <div className="p-5">{children}</div>
    </section>
  )
}

export function StatusPill({ status }) {
  const s = String(status || '').toLowerCase()
  let cls = 'bg-gray-100 text-gray-600'
  if (['completed', 'resolved', 'active', 'approved', 'valid'].includes(s)) cls = 'bg-emerald-50 text-emerald-700'
  if (['skipped', 'incomplete', 'expiring soon', 'pending', 'medium', 'idle'].includes(s)) {
    cls = 'bg-amber-50 text-amber-700'
  }
  if (['cancelled', 'canceled', 'expired', 'suspended', 'high', 'failed', 'missed'].includes(s)) {
    cls = 'bg-red-50 text-red-700'
  }
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide ${cls}`}>
      {status || '—'}
    </span>
  )
}

export function FleetPill({ fleet }) {
  const f = String(fleet || '').toLowerCase()
  const label = f === 'private' ? 'Private' : f === 'company' ? 'Company' : fleet || '—'
  const cls = f === 'private' ? 'bg-amber-50 text-amber-800' : 'bg-sky-50 text-sky-800'
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold ${cls}`}>{label}</span>
  )
}

export function SimpleBars({ items, valueKey = 'value', labelKey = 'label', color = 'bg-[#004D6D]', height = 'h-44' }) {
  const max = Math.max(1, ...items.map((i) => Number(i[valueKey] || 0)))
  if (!items.length) {
    return <p className="text-sm text-gray-400 py-10 text-center">No data for this period.</p>
  }
  return (
    <div className={`${height} flex items-end justify-between gap-3 px-1 relative`}>
      <div className="absolute inset-0 bottom-9 flex flex-col justify-between pointer-events-none">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="border-b border-gray-50 w-full h-0" />
        ))}
      </div>
      {items.map((item) => {
        const v = Number(item[valueKey] || 0)
        return (
          <div key={item[labelKey]} className="flex-1 flex flex-col items-center gap-2 relative z-10 min-w-0">
            <div className="text-[10px] font-bold text-gray-400">{v}</div>
            <div
              className={`w-full max-w-[32px] rounded-t-md ${color}`}
              style={{ height: `${(v / max) * 100}%`, minHeight: v ? 6 : 0 }}
              title={`${item[labelKey]}: ${v}`}
            />
            <div className="text-[10px] font-semibold text-gray-500 truncate w-full text-center">
              {item[labelKey]}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function GroupedBars({
  items,
  aKey,
  bKey,
  aLabel,
  bLabel,
  aColor = 'bg-[#004D6D]',
  bColor = 'bg-amber-500',
}) {
  if (!items?.length) {
    return <p className="text-sm text-gray-400 py-10 text-center">No data for this period.</p>
  }
  const max = Math.max(1, ...items.flatMap((i) => [Number(i[aKey] || 0), Number(i[bKey] || 0)]))
  return (
    <div>
      <div className="flex items-center justify-end gap-4 mb-4">
        <div className="flex items-center gap-1.5">
          <div className={`w-2.5 h-2.5 rounded-sm ${aColor}`} />
          <span className="text-[11px] font-semibold text-gray-500">{aLabel}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className={`w-2.5 h-2.5 rounded-sm ${bColor}`} />
          <span className="text-[11px] font-semibold text-gray-500">{bLabel}</span>
        </div>
      </div>
      <div className="h-48 flex items-end justify-around gap-2 relative">
        <div className="absolute inset-0 bottom-9 flex flex-col justify-between pointer-events-none">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="border-b border-gray-50 w-full h-0" />
          ))}
        </div>
        {items.map((item) => (
          <div
            key={item.label || item.school}
            className="flex flex-col items-center gap-2 flex-1 relative z-10 min-w-0"
          >
            <div className="flex items-end gap-1 h-36 w-full justify-center">
              <div
                className={`w-6 ${aColor} rounded-t-md`}
                style={{
                  height: `${(Number(item[aKey] || 0) / max) * 100}%`,
                  minHeight: item[aKey] ? 4 : 0,
                }}
                title={`${aLabel}: ${item[aKey]}`}
              />
              <div
                className={`w-6 ${bColor} rounded-t-md`}
                style={{
                  height: `${(Number(item[bKey] || 0) / max) * 100}%`,
                  minHeight: item[bKey] ? 4 : 0,
                }}
                title={`${bLabel}: ${item[bKey]}`}
              />
            </div>
            <div className="text-[10px] font-semibold text-gray-500 truncate w-full text-center">
              {item.label || item.school}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function SearchInput({ value, onChange, placeholder = 'Search…' }) {
  return (
    <div className="relative w-full sm:w-64">
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-xl text-[12px] font-medium focus:outline-none focus:ring-1 focus:ring-[#004D6D] focus:border-[#004D6D]"
      />
      <HiSearch className="absolute left-3 top-2.5 text-gray-400" size={15} />
    </div>
  )
}

export function useClientPagination(rows, pageSize = 8) {
  const [page, setPage] = useState(1)
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const pageRows = useMemo(
    () => rows.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [rows, currentPage, pageSize],
  )
  const rangeStart = rows.length === 0 ? 0 : (currentPage - 1) * pageSize + 1
  const rangeEnd = Math.min(currentPage * pageSize, rows.length)

  useEffect(() => {
    setPage(1)
  }, [rows])

  return { pageRows, currentPage, totalPages, setPage, rangeStart, rangeEnd, total: rows.length }
}

export function TablePager({
  currentPage,
  totalPages,
  rangeStart,
  rangeEnd,
  total,
  onPrev,
  onNext,
  label = 'rows',
}) {
  return (
    <div className="mt-3 pt-3 border-t border-gray-50 flex items-center justify-between gap-3">
      <span className="text-[11px] font-semibold text-gray-400">
        {total === 0 ? `0 ${label}` : `${rangeStart}–${rangeEnd} of ${total}`}
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={onPrev}
          className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-100 text-gray-400 hover:bg-gray-50 disabled:opacity-35"
        >
          <HiChevronLeft size={16} />
        </button>
        <span className="px-2 text-[12px] font-bold text-gray-600 tabular-nums">
          {currentPage}/{totalPages}
        </span>
        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={onNext}
          className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-100 text-gray-400 hover:bg-gray-50 disabled:opacity-35"
        >
          <HiChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}

export function ReportFilters({
  monthValue,
  onMonthChange,
  fleet,
  onFleetChange,
}) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] px-4 py-3.5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-gray-500">Month</label>
          <input
            type="month"
            value={monthValue}
            onChange={(e) => onMonthChange(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-xl text-[12px] font-medium focus:outline-none focus:ring-1 focus:ring-[#004D6D]"
          />
        </div>
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-gray-500">Fleet</label>
          <select
            value={fleet}
            onChange={(e) => onFleetChange(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-xl text-[12px] font-medium focus:outline-none focus:ring-1 focus:ring-[#004D6D] bg-white cursor-pointer"
          >
            <option value="all">All fleets</option>
            <option value="company">Company fleet</option>
            <option value="private">Private fleet</option>
          </select>
        </div>
      </div>
    </div>
  )
}

export function TabPanel({ children }) {
  return <div className="space-y-4">{children}</div>
}
