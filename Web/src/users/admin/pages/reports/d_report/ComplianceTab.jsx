import React, { useMemo, useState } from 'react'
import { MdDirectionsCar, MdHealthAndSafety, MdPersonOff } from 'react-icons/md'
import {
  FleetPill,
  KpiCard,
  KpiGrid,
  SearchInput,
  SectionCard,
  StatusPill,
  TabPanel,
  TablePager,
  useClientPagination,
} from './shared'

const BUCKET_FILTERS = [
  { id: 'all', label: 'All' },
  { id: '7', label: '≤ 7 days' },
  { id: '14', label: '≤ 14 days' },
  { id: '30', label: '≤ 30 days' },
  { id: 'expired', label: 'Expired' },
]

const ENTITY_FILTERS = [
  { id: 'all', label: 'All types' },
  { id: 'Driver', label: 'Driver' },
  { id: 'PA', label: 'PA' },
  { id: 'Vehicle', label: 'Vehicle' },
]

const selectClass =
  'px-3 py-2 border border-gray-200 rounded-xl text-[12px] font-medium bg-white focus:outline-none focus:ring-1 focus:ring-[#004D6D] cursor-pointer'

export default function ComplianceTab({ data }) {
  const [search, setSearch] = useState('')
  const [bucket, setBucket] = useState('all')
  const [entityType, setEntityType] = useState('all')
  const kpis = data.kpis

  const docsFiltered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return data.documents.filter((d) => {
      if (entityType !== 'all' && d.entityType !== entityType) return false
      if (bucket === '7' && !(d.bucket === '7' || (d.daysLeft >= 0 && d.daysLeft <= 7))) return false
      if (bucket === '14' && !(d.daysLeft >= 0 && d.daysLeft <= 14)) return false
      if (bucket === '30' && !(d.daysLeft >= 0 && d.daysLeft <= 30)) return false
      if (bucket === 'expired' && d.bucket !== 'expired') return false
      if (!q) return true
      return (
        d.entityName.toLowerCase().includes(q) ||
        d.documentType.toLowerCase().includes(q) ||
        d.entityType.toLowerCase().includes(q) ||
        String(d.fleet).toLowerCase().includes(q)
      )
    })
  }, [data.documents, search, bucket, entityType])

  const docsPager = useClientPagination(docsFiltered, 8)
  const suspendedPager = useClientPagination(data.suspendedStaff, 6)
  const offRoadPager = useClientPagination(data.vehiclesOffRoad, 6)

  return (
    <TabPanel>
      <KpiGrid>
        <KpiCard title="Compliance Readiness" value={kpis.readinessPercent.value} suffix="%" />
        <KpiCard title="Expiring in 7 Days" value={kpis.expiringIn7.value} />
        <KpiCard title="Expiring in 14 Days" value={kpis.expiringIn14.value} />
        <KpiCard title="Expiring in 30 Days" value={kpis.expiringIn30.value} />
        <KpiCard title="Already Expired" value={kpis.alreadyExpired.value} />
        <KpiCard title="Staff Suspended (Docs)" value={kpis.staffSuspended.value} />
        <KpiCard title="Vehicles Off-road (Docs)" value={kpis.vehiclesOffRoad.value} />
      </KpiGrid>

      <SectionCard
        title="Document Expiry Register"
        subtitle="Current status as of today — not affected by the month filter"
        icon={<MdHealthAndSafety size={16} />}
        action={
          <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
            <select
              value={entityType}
              onChange={(e) => setEntityType(e.target.value)}
              className={selectClass}
              aria-label="Filter by entity type"
            >
              {ENTITY_FILTERS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
            <select
              value={bucket}
              onChange={(e) => setBucket(e.target.value)}
              className={selectClass}
              aria-label="Filter by expiry window"
            >
              {BUCKET_FILTERS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </select>
            <SearchInput value={search} onChange={setSearch} placeholder="Search documents…" />
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-50 text-gray-400 text-[11px] font-bold uppercase tracking-wider">
                <th className="px-2 py-3">Entity</th>
                <th className="px-2 py-3">Type</th>
                <th className="px-2 py-3">Document</th>
                <th className="px-2 py-3">Fleet</th>
                <th className="px-2 py-3">Expiry</th>
                <th className="px-2 py-3 text-center">Days</th>
                <th className="px-2 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {docsPager.pageRows.map((d) => (
                <tr key={d.id} className="hover:bg-gray-50/40">
                  <td className="px-2 py-3">
                    <div className="text-[12px] font-bold text-gray-900">{d.entityName}</div>
                    <div className="text-[11px] text-gray-400">{d.entityType}</div>
                  </td>
                  <td className="px-2 py-3 text-[12px] text-gray-600">{d.entityType}</td>
                  <td className="px-2 py-3 text-[12px] font-semibold text-gray-800">{d.documentType}</td>
                  <td className="px-2 py-3">
                    <FleetPill fleet={d.fleet} />
                  </td>
                  <td className="px-2 py-3 text-[12px] text-gray-600 whitespace-nowrap">{d.expiryDate}</td>
                  <td
                    className={`px-2 py-3 text-center text-[12px] font-bold whitespace-nowrap ${
                      d.daysLeft != null && d.daysLeft < 0 ? 'text-red-600' : 'text-gray-800'
                    }`}
                  >
                    {d.daysLeftLabel ||
                      (d.daysLeft == null
                        ? '—'
                        : d.daysLeft < 0
                          ? `${Math.abs(d.daysLeft)}d ago`
                          : d.daysLeft === 0
                            ? 'Today'
                            : d.daysLeft)}
                  </td>
                  <td className="px-2 py-3 text-center">
                    <StatusPill status={d.status} />
                  </td>
                </tr>
              ))}
              {docsFiltered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-2 py-8 text-center text-sm text-gray-400">
                    No documents match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <TablePager
          {...docsPager}
          label="documents"
          onPrev={() => docsPager.setPage((p) => Math.max(1, p - 1))}
          onNext={() => docsPager.setPage((p) => p + 1)}
        />
      </SectionCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SectionCard
          title="Staff Suspended for Documents"
          subtitle="Suspended staff with at least one expired document"
          icon={<MdPersonOff size={16} />}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-50 text-gray-400 text-[11px] font-bold uppercase tracking-wider">
                  <th className="px-2 py-3">Name</th>
                  <th className="px-2 py-3">Role</th>
                  <th className="px-2 py-3">Fleet</th>
                  <th className="px-2 py-3">Expired Document(s)</th>
                  <th className="px-2 py-3">Earliest Expiry</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {suspendedPager.pageRows.map((s) => (
                  <tr key={s.id} className="hover:bg-gray-50/40">
                    <td className="px-2 py-3 text-[13px] font-bold text-gray-900">{s.name}</td>
                    <td className="px-2 py-3 text-[12px] text-gray-600">{s.role}</td>
                    <td className="px-2 py-3">
                      <FleetPill fleet={s.fleet} />
                    </td>
                    <td className="px-2 py-3 text-[12px] font-semibold text-gray-800">{s.documentType}</td>
                    <td className="px-2 py-3 text-[12px] text-gray-600 whitespace-nowrap">{s.suspendedOn}</td>
                  </tr>
                ))}
                {data.suspendedStaff.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-2 py-8 text-center text-sm text-gray-400">
                      No suspended staff with expired documents for this fleet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <TablePager
            {...suspendedPager}
            label="staff"
            onPrev={() => suspendedPager.setPage((p) => Math.max(1, p - 1))}
            onNext={() => suspendedPager.setPage((p) => p + 1)}
          />
        </SectionCard>

        <SectionCard
          title="Vehicles Off-road for Documents"
          subtitle="Off-road vehicles with at least one expired document"
          icon={<MdDirectionsCar size={16} />}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-50 text-gray-400 text-[11px] font-bold uppercase tracking-wider">
                  <th className="px-2 py-3">Vehicle</th>
                  <th className="px-2 py-3">Fleet</th>
                  <th className="px-2 py-3">Expired Document(s)</th>
                  <th className="px-2 py-3">Linked Driver</th>
                  <th className="px-2 py-3">Earliest Expiry</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {offRoadPager.pageRows.map((v) => (
                  <tr key={v.id} className="hover:bg-gray-50/40">
                    <td className="px-2 py-3 text-[12px] font-bold text-gray-900">{v.label}</td>
                    <td className="px-2 py-3">
                      <FleetPill fleet={v.fleet} />
                    </td>
                    <td className="px-2 py-3 text-[12px] font-semibold text-gray-800">{v.documentType}</td>
                    <td className="px-2 py-3 text-[12px] text-gray-700">{v.linkedDriver}</td>
                    <td className="px-2 py-3 text-[12px] text-gray-600 whitespace-nowrap">{v.offRoadOn}</td>
                  </tr>
                ))}
                {data.vehiclesOffRoad.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-2 py-8 text-center text-sm text-gray-400">
                      No off-road vehicles with expired documents for this fleet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <TablePager
            {...offRoadPager}
            label="vehicles"
            onPrev={() => offRoadPager.setPage((p) => Math.max(1, p - 1))}
            onNext={() => offRoadPager.setPage((p) => p + 1)}
          />
        </SectionCard>
      </div>
    </TabPanel>
  )
}
