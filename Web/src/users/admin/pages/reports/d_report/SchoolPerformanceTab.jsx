import React, { useMemo, useState } from 'react'
import { MdSchool, MdTrendingUp } from 'react-icons/md'
import {
  GroupedBars,
  KpiCard,
  KpiGrid,
  SearchInput,
  SectionCard,
  SimpleBars,
  StatusPill,
  TabPanel,
  TablePager,
  useClientPagination,
} from './shared'

export default function SchoolPerformanceTab({ data }) {
  const [search, setSearch] = useState('')
  const kpis = data.kpis

  const schoolsFiltered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return data.schools
    return data.schools.filter(
      (s) =>
        s.school.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.jobType.toLowerCase().includes(q),
    )
  }, [data.schools, search])

  const schoolPager = useClientPagination(schoolsFiltered, 6)

  return (
    <TabPanel>
      <KpiGrid cols="5">
        <KpiCard title="Schools Served" value={kpis.schoolsServed.value} />
        <KpiCard title="Sessions Delivered" value={kpis.sessionsDelivered.value} />
        <KpiCard title="Avg Completion" value={kpis.avgCompletionRate.value} suffix="%" />
        <KpiCard title="Avg Miss Rate" value={kpis.avgMissRate.value} suffix="%" />
        <KpiCard title="Busiest School" value={kpis.busiestSchool.value} note={kpis.busiestSchool.meta} />
      </KpiGrid>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <SectionCard
          className="lg:col-span-5"
          title="Busiest Schools"
          subtitle="Sessions delivered this period"
          icon={<MdTrendingUp size={16} />}
        >
          <SimpleBars
            items={data.busiest.map((s) => ({
              label: s.school.split(' ')[0],
              value: s.sessionsDelivered,
            }))}
          />
        </SectionCard>

        <SectionCard
          className="lg:col-span-7"
          title="Morning vs Evening by School"
          subtitle="Session volume split"
          icon={<MdSchool size={16} />}
        >
          <GroupedBars
            items={data.morningVsEvening.map((s) => ({
              ...s,
              label: s.school.split(' ')[0],
            }))}
            aKey="morning"
            bKey="evening"
            aLabel="Morning"
            bLabel="Evening"
          />
        </SectionCard>
      </div>

      <SectionCard
        title="School Performance Table"
        subtitle="Sessions, completion, misses, city and job type"
        icon={<MdSchool size={16} />}
        action={<SearchInput value={search} onChange={setSearch} placeholder="Search schools…" />}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-50 text-gray-400 text-[11px] font-bold uppercase tracking-wider">
                <th className="px-2 py-3">School</th>
                <th className="px-2 py-3">City</th>
                <th className="px-2 py-3">Job Type</th>
                <th className="px-2 py-3 text-center">Jobs</th>
                <th className="px-2 py-3 text-center">Sessions</th>
                <th className="px-2 py-3 text-center">Completion</th>
                <th className="px-2 py-3 text-center">Miss Rate</th>
                <th className="px-2 py-3 text-center">Morning</th>
                <th className="px-2 py-3 text-center">Evening</th>
                <th className="px-2 py-3 text-center">Passengers</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {schoolPager.pageRows.map((s) => (
                <tr key={s.school} className="hover:bg-gray-50/40">
                  <td className="px-2 py-3 text-[13px] font-bold text-[#004D6D]">{s.school}</td>
                  <td className="px-2 py-3 text-[12px] text-gray-600">{s.city}</td>
                  <td className="px-2 py-3 text-[12px] text-gray-600">{s.jobType}</td>
                  <td className="px-2 py-3 text-center text-[12px] font-bold">{s.jobs}</td>
                  <td className="px-2 py-3 text-center text-[12px] font-bold">{s.sessionsDelivered}</td>
                  <td className="px-2 py-3 text-center text-[12px] font-bold text-green-600">
                    {s.completionRate}%
                  </td>
                  <td className="px-2 py-3 text-center">
                    <StatusPill status={`${s.missRate}%`} />
                  </td>
                  <td className="px-2 py-3 text-center text-[12px]">{s.morningSessions}</td>
                  <td className="px-2 py-3 text-center text-[12px]">{s.eveningSessions}</td>
                  <td className="px-2 py-3 text-center text-[12px] font-bold">{s.passengers}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <TablePager
          {...schoolPager}
          label="schools"
          onPrev={() => schoolPager.setPage((p) => Math.max(1, p - 1))}
          onNext={() => schoolPager.setPage((p) => p + 1)}
        />
      </SectionCard>
    </TabPanel>
  )
}
