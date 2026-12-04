import React, { useMemo, useState } from 'react'
import { MdPeople, MdRepeat, MdSos, MdDirectionsCar } from 'react-icons/md'
import {
  FleetPill,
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

function formatWhen(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  } catch {
    return iso
  }
}

export default function SosAnalyticsTab({ data }) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const kpis = data.kpis

  const incidentsFiltered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return data.incidents.filter((i) => {
      if (statusFilter !== 'all' && i.status !== statusFilter) return false
      if (!q) return true
      return (
        i.driverName.toLowerCase().includes(q) ||
        i.paName.toLowerCase().includes(q) ||
        i.vehicleLabel.toLowerCase().includes(q) ||
        String(i.notes).toLowerCase().includes(q) ||
        i.status.toLowerCase().includes(q)
      )
    })
  }, [data.incidents, search, statusFilter])

  const incidentPager = useClientPagination(incidentsFiltered, 6)

  return (
    <TabPanel>
      <KpiGrid cols="5">
        <KpiCard title="Total Incidents" value={kpis.totalIncidents.value} />
        <KpiCard title="Active" value={kpis.active.value} />
        <KpiCard title="Resolved" value={kpis.resolved.value} />
        <KpiCard title="Cancelled" value={kpis.cancelled.value} />
        <KpiCard title="Repeat Entities" value={kpis.repeatEntities.value} />
      </KpiGrid>

      <SectionCard
        title="Incidents Over Time"
        subtitle="Weekly trend this period"
        icon={<MdSos size={16} />}
      >
        <SimpleBars
          items={data.trend.map((t) => ({ label: t.label, value: t.count }))}
          color="bg-red-500"
        />
      </SectionCard>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <SectionCard title="By Driver" icon={<MdPeople size={16} />}>
          <div className="space-y-2">
            {(data.byDriver || []).map((d) => (
              <div
                key={d.name}
                className="flex items-center justify-between rounded-xl border border-gray-50 px-3 py-2.5"
              >
                <div>
                  <div className="text-[13px] font-bold text-gray-900">{d.name}</div>
                  <div className="text-[11px] text-gray-400">{d.active} active</div>
                </div>
                <div className="text-[16px] font-bold text-gray-900">{d.count}</div>
              </div>
            ))}
            {(data.byDriver || []).length === 0 && (
              <p className="text-sm text-gray-400 py-4 text-center">No driver incidents.</p>
            )}
          </div>
        </SectionCard>

        <SectionCard title="By PA" icon={<MdPeople size={16} />}>
          <div className="space-y-2">
            {(data.byPa || []).map((d) => (
              <div
                key={d.name}
                className="flex items-center justify-between rounded-xl border border-gray-50 px-3 py-2.5"
              >
                <div>
                  <div className="text-[13px] font-bold text-gray-900">{d.name}</div>
                  <div className="text-[11px] text-gray-400">{d.active} active</div>
                </div>
                <div className="text-[16px] font-bold text-gray-900">{d.count}</div>
              </div>
            ))}
            {(data.byPa || []).length === 0 && (
              <p className="text-sm text-gray-400 py-4 text-center">No PA incidents.</p>
            )}
          </div>
        </SectionCard>

        <SectionCard
          title="Incidents by Vehicle"
          subtitle="How many SOS alerts linked to each vehicle"
          icon={<MdDirectionsCar size={16} />}
        >
          <div className="space-y-2">
            {(data.byVehicle || []).map((d) => (
              <div
                key={d.label}
                className="flex items-center justify-between rounded-xl border border-gray-50 px-3 py-2.5 gap-2"
              >
                <div className="min-w-0">
                  <div className="text-[12px] font-bold text-gray-900 truncate">{d.label}</div>
                  <div className="text-[11px] text-gray-400">{d.active} active</div>
                </div>
                <div className="text-[16px] font-bold text-gray-900 shrink-0">{d.count}</div>
              </div>
            ))}
            {(data.byVehicle || []).length === 0 && (
              <p className="text-sm text-gray-400 py-4 text-center">No vehicle incidents.</p>
            )}
          </div>
        </SectionCard>
      </div>

      <SectionCard
        title="Repeat Incidents"
        subtitle="Drivers / vehicles with more than one SOS this period"
        icon={<MdRepeat size={16} />}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-50 text-gray-400 text-[11px] font-bold uppercase tracking-wider">
                <th className="px-2 py-3">Entity Type</th>
                <th className="px-2 py-3">Name</th>
                <th className="px-2 py-3 text-center">Incidents</th>
                <th className="px-2 py-3">Last Incident</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {data.repeats.map((r) => (
                <tr key={`${r.entityType}-${r.name}`} className="hover:bg-gray-50/40">
                  <td className="px-2 py-3 text-[12px] font-semibold text-gray-600">{r.entityType}</td>
                  <td className="px-2 py-3 text-[13px] font-bold text-gray-900">{r.name}</td>
                  <td className="px-2 py-3 text-center text-[12px] font-bold text-red-600">{r.incidents}</td>
                  <td className="px-2 py-3 text-[12px] text-gray-600">{formatWhen(r.lastIncidentAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <SectionCard
        title="Incident Log"
        subtitle="Full incident list with staff, vehicle, location and notes"
        icon={<MdSos size={16} />}
        action={
          <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2.5 border border-gray-200 rounded-xl text-[12px] font-medium bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="resolved">Resolved</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <SearchInput value={search} onChange={setSearch} placeholder="Search incidents…" />
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-50 text-gray-400 text-[11px] font-bold uppercase tracking-wider">
                <th className="px-2 py-3">Created</th>
                <th className="px-2 py-3">Status</th>
                <th className="px-2 py-3">Driver / PA</th>
                <th className="px-2 py-3">Vehicle</th>
                <th className="px-2 py-3 text-center">Pax</th>
                <th className="px-2 py-3">Location</th>
                <th className="px-2 py-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {incidentPager.pageRows.map((i) => (
                <tr key={i.id} className="hover:bg-gray-50/40 align-top">
                  <td className="px-2 py-3 text-[11px] font-semibold text-gray-700 whitespace-nowrap">
                    {formatWhen(i.createdAt)}
                  </td>
                  <td className="px-2 py-3">
                    <StatusPill status={i.status} />
                  </td>
                  <td className="px-2 py-3 text-[12px] text-gray-800">
                    <div className="font-bold">{i.driverName}</div>
                    <div className="text-[11px] text-gray-400">{i.paName}</div>
                  </td>
                  <td className="px-2 py-3">
                    <div className="text-[12px] font-semibold text-gray-800">{i.vehicleLabel}</div>
                    <div className="mt-1">
                      <FleetPill fleet={i.fleet} />
                    </div>
                  </td>
                  <td className="px-2 py-3 text-center text-[12px] font-bold">{i.passengerCount}</td>
                  <td className="px-2 py-3 text-[11px] text-gray-500 whitespace-nowrap">
                    {Number(i.latitude || 0).toFixed(4)}, {Number(i.longitude || 0).toFixed(4)}
                  </td>
                  <td className="px-2 py-3 text-[12px] text-gray-600 max-w-[220px]">{i.notes}</td>
                </tr>
              ))}
              {incidentsFiltered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-2 py-8 text-center text-sm text-gray-400">
                    No incidents match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <TablePager
          {...incidentPager}
          label="incidents"
          onPrev={() => incidentPager.setPage((p) => Math.max(1, p - 1))}
          onNext={() => incidentPager.setPage((p) => p + 1)}
        />
      </SectionCard>
    </TabPanel>
  )
}
