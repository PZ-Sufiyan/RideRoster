import React, { useMemo, useState } from 'react'
import { MdAccessible, MdPeople, MdReportProblem } from 'react-icons/md'
import {
  KpiCard,
  KpiGrid,
  SearchInput,
  SectionCard,
  StatusPill,
  TabPanel,
  TablePager,
  useClientPagination,
} from './shared'

export default function PassengerReliabilityTab({ data }) {
  const [search, setSearch] = useState('')
  const kpis = data.kpis

  const repeatsFiltered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return data.repeatMissengers
    return data.repeatMissengers.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.school.toLowerCase().includes(q) ||
        p.jobName.toLowerCase().includes(q) ||
        String(p.topReason).toLowerCase().includes(q),
    )
  }, [data.repeatMissengers, search])

  const repeatsPager = useClientPagination(repeatsFiltered, 6)
  const recentPager = useClientPagination(data.recentMisses, 6)

  return (
    <TabPanel>
      <KpiGrid>
        <KpiCard title="Passenger Stops" value={kpis.totalPassengerStops.value} />
        <KpiCard title="Missed Pickups" value={kpis.missedPickups.value} />
        <KpiCard title="Overall Miss Rate" value={kpis.missRate.value} suffix="%" />
        <KpiCard title="Wheelchair Miss Rate" value={kpis.wheelchairMissRate.value} suffix="%" />
      </KpiGrid>

      <SectionCard
        title="Passengers with Repeated Misses"
        subtitle="Passenger-level reliability — names to follow up"
        icon={<MdPeople size={16} />}
        action={<SearchInput value={search} onChange={setSearch} placeholder="Search passengers…" />}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-50 text-gray-400 text-[11px] font-bold uppercase tracking-wider">
                <th className="px-2 py-3">Passenger</th>
                <th className="px-2 py-3">School / Job</th>
                <th className="px-2 py-3 text-center">Wheelchair</th>
                <th className="px-2 py-3 text-center">Missed</th>
                <th className="px-2 py-3 text-center">Miss Rate</th>
                <th className="px-2 py-3">Top Reason</th>
                <th className="px-2 py-3">Last Missed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {repeatsPager.pageRows.map((p) => (
                <tr key={p.id} className="hover:bg-gray-50/40">
                  <td className="px-2 py-3 text-[13px] font-bold text-[#004D6D]">{p.name}</td>
                  <td className="px-2 py-3">
                    <div className="text-[12px] font-semibold text-gray-800">{p.school}</div>
                    <div className="text-[11px] text-gray-400">{p.jobName}</div>
                  </td>
                  <td className="px-2 py-3 text-center text-[12px] font-bold">
                    {p.wheelchairRequired ? 'Yes' : 'No'}
                  </td>
                  <td className="px-2 py-3 text-center text-[12px] font-bold text-red-600">
                    {p.missed}/{p.totalPickups}
                  </td>
                  <td className="px-2 py-3 text-center">
                    <StatusPill status={`${p.missRate}%`} />
                  </td>
                  <td className="px-2 py-3 text-[12px] text-gray-600">{p.topReason}</td>
                  <td className="px-2 py-3 text-[12px] text-gray-500 whitespace-nowrap">{p.lastMissedDate}</td>
                </tr>
              ))}
              {repeatsFiltered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-2 py-8 text-center text-sm text-gray-400">
                    No repeat missers for this period / fleet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <TablePager
          {...repeatsPager}
          label="passengers"
          onPrev={() => repeatsPager.setPage((p) => Math.max(1, p - 1))}
          onNext={() => repeatsPager.setPage((p) => p + 1)}
        />
      </SectionCard>

      <SectionCard
        title="Wheelchair / Special-needs Performance"
        subtitle="Where wheelchair_required is recorded"
        icon={<MdAccessible size={16} />}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-50 text-gray-400 text-[11px] font-bold uppercase tracking-wider">
                <th className="px-2 py-3">Segment</th>
                <th className="px-2 py-3 text-center">Passengers</th>
                <th className="px-2 py-3 text-center">Stops</th>
                <th className="px-2 py-3 text-center">Missed</th>
                <th className="px-2 py-3 text-center">Miss Rate</th>
                <th className="px-2 py-3 text-center">On-time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {data.wheelchairPerformance.map((w) => (
                <tr key={w.segment} className="hover:bg-gray-50/40">
                  <td className="px-2 py-3 text-[12px] font-bold text-gray-900">{w.segment}</td>
                  <td className="px-2 py-3 text-center text-[12px] font-bold">{w.passengers}</td>
                  <td className="px-2 py-3 text-center text-[12px] font-bold">{w.stops}</td>
                  <td className="px-2 py-3 text-center text-[12px] font-bold text-red-600">{w.missed}</td>
                  <td className="px-2 py-3 text-center text-[12px] font-bold">{w.missRate}%</td>
                  <td className="px-2 py-3 text-center text-[12px] font-bold text-green-600">{w.onTimeRate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <SectionCard
        title="Recent Missed Pickups"
        subtitle="Latest misses with passenger, school, staff and reason"
        icon={<MdReportProblem size={16} />}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-50 text-gray-400 text-[11px] font-bold uppercase tracking-wider">
                <th className="px-2 py-3">Date</th>
                <th className="px-2 py-3">Passenger</th>
                <th className="px-2 py-3">School / Job</th>
                <th className="px-2 py-3">Direction</th>
                <th className="px-2 py-3">Driver / PA</th>
                <th className="px-2 py-3">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {recentPager.pageRows.map((m) => (
                <tr key={m.id} className="hover:bg-gray-50/40">
                  <td className="px-2 py-3 text-[12px] font-semibold whitespace-nowrap">{m.date}</td>
                  <td className="px-2 py-3 text-[12px] font-bold text-[#004D6D]">{m.passengerName}</td>
                  <td className="px-2 py-3">
                    <div className="text-[12px] font-semibold text-gray-800">{m.school}</div>
                    <div className="text-[11px] text-gray-400">{m.jobName}</div>
                  </td>
                  <td className="px-2 py-3 text-[12px] text-gray-600">{m.direction}</td>
                  <td className="px-2 py-3 text-[12px] text-gray-700">
                    {m.driverName}
                    <div className="text-[11px] text-gray-400">{m.paName}</div>
                  </td>
                  <td className="px-2 py-3 text-[12px] text-gray-600">{m.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <TablePager
          {...recentPager}
          label="misses"
          onPrev={() => recentPager.setPage((p) => Math.max(1, p - 1))}
          onNext={() => recentPager.setPage((p) => p + 1)}
        />
      </SectionCard>
    </TabPanel>
  )
}
