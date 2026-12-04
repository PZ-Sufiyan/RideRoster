import React, { useMemo, useState } from 'react'
import { MdAssignment, MdEventBusy, MdPeople, MdWarning, MdWbSunny } from 'react-icons/md'
import {
  FleetPill,
  GroupedBars,
  KpiCard,
  KpiGrid,
  SearchInput,
  SectionCard,
  StatusPill,
  TabPanel,
  TablePager,
  useClientPagination,
} from './shared'

const SESSION_STATUS_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'Completed', label: 'Completed' },
  { id: 'Incomplete', label: 'Incomplete' },
  { id: 'Skipped', label: 'Skipped' },
  { id: 'Cancelled', label: 'Cancelled' },
]

export default function OperationsHealthTab({ data }) {
  const [staffSearch, setStaffSearch] = useState('')
  const [sessionSearch, setSessionSearch] = useState('')
  const [sessionStatus, setSessionStatus] = useState('all')
  const kpis = data.kpis
  const sessionRows = data.sessions || []

  const staffFiltered = useMemo(() => {
    const q = staffSearch.trim().toLowerCase()
    const rows = !q
      ? [...(data.staff || [])]
      : (data.staff || []).filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.role.toLowerCase().includes(q) ||
            String(s.status).toLowerCase().includes(q) ||
            String(s.fleet).toLowerCase().includes(q),
        )
    return rows.sort(
      (a, b) =>
        (Number(b.totalSessions) || 0) - (Number(a.totalSessions) || 0) ||
        (Number(b.completedSessions) || 0) - (Number(a.completedSessions) || 0) ||
        String(a.name).localeCompare(String(b.name)),
    )
  }, [data.staff, staffSearch])

  const sessionsFiltered = useMemo(() => {
    const q = sessionSearch.trim().toLowerCase()
    return sessionRows.filter((s) => {
      if (sessionStatus !== 'all' && s.status !== sessionStatus) return false
      if (!q) return true
      return (
        s.jobName.toLowerCase().includes(q) ||
        s.school.toLowerCase().includes(q) ||
        s.driverName.toLowerCase().includes(q) ||
        s.paName.toLowerCase().includes(q) ||
        s.status.toLowerCase().includes(q) ||
        String(s.note).toLowerCase().includes(q)
      )
    })
  }, [sessionRows, sessionSearch, sessionStatus])

  const staffPager = useClientPagination(staffFiltered, 6)
  const sessionsPager = useClientPagination(sessionsFiltered, 6)
  const jobsPager = useClientPagination(data.jobsAtRisk, 5)
  const leavePager = useClientPagination(data.leaveInPeriod, 5)

  return (
    <TabPanel>
      <KpiGrid>
        <KpiCard title="Total Sessions" value={kpis.totalSessions.value} />
        <KpiCard title="Completed" value={kpis.completedSessions.value} />
        <KpiCard title="Completion Rate" value={kpis.completionRate.value} suffix="%" />
        <KpiCard title="Skipped" value={kpis.skippedSessions.value} />
        <KpiCard title="Incomplete" value={kpis.incompleteSessions.value} />
        <KpiCard title="Cancelled" value={kpis.cancelledSessions.value} />
        <KpiCard title="Active Staff" value={kpis.activeStaff.value} />
        <KpiCard title="Idle Staff" value={kpis.idleStaff.value} />
      </KpiGrid>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <SectionCard
          className="xl:col-span-5"
          title="Morning vs Evening"
          subtitle="Reliability this period"
          icon={<MdWbSunny size={16} />}
        >
          <div className="grid grid-cols-2 gap-3 mb-5">
            <div className="rounded-xl bg-slate-50 px-3.5 py-3">
              <p className="text-[11px] font-semibold text-gray-500">Morning</p>
              <p className="text-[22px] font-bold text-gray-900 mt-1">
                {data.morningVsEvening.morning.reliability}%
              </p>
              <p className="text-[11px] text-gray-400 mt-1">
                {data.morningVsEvening.morning.completed} completed
              </p>
            </div>
            <div className="rounded-xl bg-amber-50/60 px-3.5 py-3">
              <p className="text-[11px] font-semibold text-gray-500">Evening</p>
              <p className="text-[22px] font-bold text-gray-900 mt-1">
                {data.morningVsEvening.evening.reliability}%
              </p>
              <p className="text-[11px] text-gray-400 mt-1">
                {data.morningVsEvening.evening.completed} completed
              </p>
            </div>
          </div>
          <GroupedBars
            items={data.morningVsEvening.byWeek}
            aKey="morning"
            bKey="evening"
            aLabel="Morning"
            bLabel="Evening"
          />
        </SectionCard>

        <SectionCard
          className="xl:col-span-7"
          title="Jobs with High Failure Rates"
          subtitle="Routes that need follow-up"
          icon={<MdWarning size={16} />}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[560px]">
              <thead>
                <tr>
                  <th className="px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-gray-400 border-b border-gray-100">
                    Job / School
                  </th>
                  <th className="px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-gray-400 border-b border-gray-100">
                    Staff
                  </th>
                  <th className="px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-gray-400 border-b border-gray-100">
                    Fleet
                  </th>
                  <th className="px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-gray-400 border-b border-gray-100 text-center">
                    Failed
                  </th>
                  <th className="px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-gray-400 border-b border-gray-100 text-center">
                    Rate
                  </th>
                </tr>
              </thead>
              <tbody>
                {jobsPager.pageRows.map((j) => (
                  <tr key={j.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-3 border-b border-gray-50">
                      <div className="text-[12px] font-bold text-gray-900">{j.jobName}</div>
                      <div className="text-[11px] text-gray-400 mt-0.5">{j.school}</div>
                    </td>
                    <td className="px-3 py-3 border-b border-gray-50">
                      <div className="text-[12px] font-semibold text-gray-800">{j.driverName}</div>
                      <div className="text-[11px] text-gray-400 mt-0.5">{j.paName}</div>
                    </td>
                    <td className="px-3 py-3 border-b border-gray-50">
                      <FleetPill fleet={j.fleet} />
                    </td>
                    <td className="px-3 py-3 border-b border-gray-50 text-center text-[12px] font-bold text-gray-800">
                      {j.failedSessions}/{j.totalSessions}
                    </td>
                    <td className="px-3 py-3 border-b border-gray-50 text-center">
                      <StatusPill status={`${j.failureRate}%`} />
                    </td>
                  </tr>
                ))}
                {(data.jobsAtRisk || []).length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-3 py-8 text-center text-sm text-gray-400">
                      No jobs with failed sessions this period.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <TablePager
            {...jobsPager}
            label="jobs"
            onPrev={() => jobsPager.setPage((p) => Math.max(1, p - 1))}
            onNext={() => jobsPager.setPage((p) => p + 1)}
          />
        </SectionCard>
      </div>

      <SectionCard
        title="Staff Activity"
        subtitle="Who is working vs idle this period"
        icon={<MdPeople size={16} />}
        action={<SearchInput value={staffSearch} onChange={setStaffSearch} placeholder="Search staff…" />}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[720px]">
            <thead>
              <tr>
                {['Name', 'Role', 'Fleet', 'Jobs', 'Sessions', 'Completed', 'Skip / Inc', 'Rate', 'Activity'].map(
                  (h, i) => (
                    <th
                      key={h}
                      className={`px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-gray-400 border-b border-gray-100 ${
                        i > 2 ? 'text-center' : ''
                      }`}
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {staffPager.pageRows.map((s) => (
                <tr key={`${s.role}-${s.id}`} className="hover:bg-slate-50/70">
                  <td className="px-3 py-3 border-b border-gray-50 text-[12px] font-bold text-gray-900">
                    {s.name}
                  </td>
                  <td className="px-3 py-3 border-b border-gray-50 text-[12px] text-gray-600">{s.role}</td>
                  <td className="px-3 py-3 border-b border-gray-50">
                    <FleetPill fleet={s.fleet} />
                  </td>
                  <td className="px-3 py-3 border-b border-gray-50 text-center text-[12px] font-bold">
                    {s.jobsAssigned}
                  </td>
                  <td className="px-3 py-3 border-b border-gray-50 text-center text-[12px] font-bold">
                    {s.totalSessions}
                  </td>
                  <td className="px-3 py-3 border-b border-gray-50 text-center text-[12px] font-bold">
                    {s.completedSessions}
                  </td>
                  <td className="px-3 py-3 border-b border-gray-50 text-center text-[12px] text-gray-600">
                    {s.skippedSessions} / {s.incompleteSessions}
                  </td>
                  <td className="px-3 py-3 border-b border-gray-50 text-center text-[12px] font-bold text-emerald-700">
                    {s.completionRate}%
                  </td>
                  <td className="px-3 py-3 border-b border-gray-50 text-center">
                    <StatusPill status={s.idle ? 'Idle' : 'Active'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <TablePager
          {...staffPager}
          label="staff"
          onPrev={() => staffPager.setPage((p) => Math.max(1, p - 1))}
          onNext={() => staffPager.setPage((p) => p + 1)}
        />
      </SectionCard>

      <SectionCard
        title="Session History"
        subtitle="All sessions this period — filter by status"
        icon={<MdAssignment size={16} />}
        action={
          <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
            <select
              value={sessionStatus}
              onChange={(e) => setSessionStatus(e.target.value)}
              className="px-3 py-2 border border-gray-200 rounded-xl text-[12px] font-medium bg-white focus:outline-none focus:ring-1 focus:ring-[#004D6D] cursor-pointer"
            >
              {SESSION_STATUS_FILTERS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
            <SearchInput value={sessionSearch} onChange={setSessionSearch} placeholder="Search sessions…" />
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr>
                {['Date', 'Job / School', 'Dir', 'Driver', 'PA', 'Status', 'Note'].map((h) => (
                  <th
                    key={h}
                    className="px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-gray-400 border-b border-gray-100"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sessionsPager.pageRows.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70 align-top">
                  <td className="px-3 py-3 border-b border-gray-50 text-[12px] font-semibold whitespace-nowrap">
                    {s.date}
                  </td>
                  <td className="px-3 py-3 border-b border-gray-50">
                    <div className="text-[12px] font-bold text-gray-900">{s.jobName}</div>
                    <div className="text-[11px] text-gray-400 mt-0.5">{s.school}</div>
                  </td>
                  <td className="px-3 py-3 border-b border-gray-50 text-[12px] text-gray-600">{s.direction}</td>
                  <td className="px-3 py-3 border-b border-gray-50 text-[12px] font-semibold">{s.driverName}</td>
                  <td className="px-3 py-3 border-b border-gray-50 text-[12px] text-gray-600">{s.paName}</td>
                  <td className="px-3 py-3 border-b border-gray-50">
                    <StatusPill status={s.status} />
                  </td>
                  <td className="px-3 py-3 border-b border-gray-50 text-[12px] text-gray-600 max-w-[260px]">
                    {s.note}
                  </td>
                </tr>
              ))}
              {sessionsFiltered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-3 py-8 text-center text-sm text-gray-400">
                    No sessions match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <TablePager
          {...sessionsPager}
          label="sessions"
          onPrev={() => sessionsPager.setPage((p) => Math.max(1, p - 1))}
          onNext={() => sessionsPager.setPage((p) => p + 1)}
        />
      </SectionCard>

      <SectionCard
        title="Leave Context"
        subtitle="Approved leave overlapping this period"
        icon={<MdEventBusy size={16} />}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr>
                {['Name', 'Role', 'Fleet', 'Type', 'Dates', 'Days', 'Status'].map((h, i) => (
                  <th
                    key={h}
                    className={`px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-gray-400 border-b border-gray-100 ${
                      i >= 5 ? 'text-center' : ''
                    }`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {leavePager.pageRows.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50/70">
                  <td className="px-3 py-3 border-b border-gray-50 text-[12px] font-bold text-gray-900">
                    {l.name}
                  </td>
                  <td className="px-3 py-3 border-b border-gray-50 text-[12px] text-gray-600">{l.role}</td>
                  <td className="px-3 py-3 border-b border-gray-50">
                    <FleetPill fleet={l.fleet} />
                  </td>
                  <td className="px-3 py-3 border-b border-gray-50 text-[12px] text-gray-700">{l.leaveType}</td>
                  <td className="px-3 py-3 border-b border-gray-50 text-[12px] text-gray-600">
                    {l.startDate} → {l.endDate}
                  </td>
                  <td className="px-3 py-3 border-b border-gray-50 text-center text-[12px] font-bold">{l.days}</td>
                  <td className="px-3 py-3 border-b border-gray-50 text-center">
                    <StatusPill status={l.status} />
                  </td>
                </tr>
              ))}
              {data.leaveInPeriod.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-3 py-8 text-center text-sm text-gray-400">
                    No approved leave overlapping this period / fleet filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <TablePager
          {...leavePager}
          label="leave requests"
          onPrev={() => leavePager.setPage((p) => Math.max(1, p - 1))}
          onNext={() => leavePager.setPage((p) => p + 1)}
        />
      </SectionCard>
    </TabPanel>
  )
}
