import React from 'react'
import { useAdminReport } from '../../../../hooks/useAdminReport'
import { ShimmerBlock } from '../../../../utils/Shimmer'
import { ReportFilters } from './d_report/shared'
import OperationsHealthTab from './d_report/OperationsHealthTab'
import PassengerReliabilityTab from './d_report/PassengerReliabilityTab'
import SchoolPerformanceTab from './d_report/SchoolPerformanceTab'
import ComplianceTab from './d_report/ComplianceTab'
import SosAnalyticsTab from './d_report/SosAnalyticsTab'

export const REPORT_TABS = [
  { id: 'operations', label: 'Operations Health' },
  { id: 'passengers', label: 'Passenger Reliability' },
  { id: 'schools', label: 'School Performance' },
  { id: 'sos', label: 'SOS / Incidents' },
  { id: 'compliance', label: 'Compliance' },
]

function ReportSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading report">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-gray-100 bg-white px-4 py-3.5">
            <ShimmerBlock className="h-3 w-20 mb-3" />
            <ShimmerBlock className="h-7 w-16" />
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-gray-100 bg-white p-5 space-y-3">
        <ShimmerBlock className="h-4 w-40" />
        <ShimmerBlock className="h-3 w-64" />
        <ShimmerBlock className="h-40 w-full rounded-xl" />
      </div>
      <div className="rounded-2xl border border-gray-100 bg-white p-5 space-y-3">
        <ShimmerBlock className="h-4 w-48" />
        {Array.from({ length: 5 }).map((_, i) => (
          <ShimmerBlock key={i} className="h-8 w-full rounded-lg" />
        ))}
      </div>
    </div>
  )
}

const AdminReport = () => {
  const {
    monthValue,
    periodLabel,
    setMonthValue,
    fleet,
    setFleet,
    activeTab,
    setActiveTab,
    data,
    companyName,
    loading,
    refreshing,
    periodReady,
    error,
    reload,
  } = useAdminReport()

  return (
    <div className="space-y-4 max-w-[1600px] mx-auto pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <h1 className="text-[24px] font-bold text-gray-900 tracking-tight">Reports</h1>
          <p className="text-gray-400 text-[12px] font-medium mt-0.5">
            {companyName || '—'}
            <span className="mx-1.5 text-gray-300">·</span>
            {periodLabel || monthValue}
            {refreshing ? (
              <span className="ml-2 text-[11px] text-gray-400">
                {periodReady ? 'Refreshing…' : 'Updating…'}
              </span>
            ) : null}
          </p>
        </div>
      </div>

      <ReportFilters
        monthValue={monthValue}
        onMonthChange={setMonthValue}
        fleet={fleet}
        onFleetChange={setFleet}
      />

      {error ? (
        <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-[13px] font-medium text-red-700">{error}</p>
          <button
            type="button"
            onClick={reload}
            className="px-3.5 py-2 rounded-xl bg-white border border-red-100 text-[12px] font-bold text-red-700 hover:bg-red-50"
          >
            Retry
          </button>
        </div>
      ) : null}

      <div className="rounded-2xl border border-gray-100 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-2 sm:p-2.5">
        <div className="flex flex-wrap gap-1.5">
          {REPORT_TABS.map((tab) => {
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-pressed={isActive}
                className={`px-3.5 py-2 rounded-xl text-[12px] font-bold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-[#004D6D] text-white shadow-sm'
                    : 'text-gray-500 hover:bg-gray-50 hover:text-[#004D6D]'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="pt-1">
        {data ? (
          <>
            {activeTab === 'operations' && <OperationsHealthTab data={data.operationsHealth} />}
            {activeTab === 'passengers' && (
              <PassengerReliabilityTab data={data.passengerReliability} />
            )}
            {activeTab === 'schools' && <SchoolPerformanceTab data={data.schoolPerformance} />}
            {activeTab === 'sos' && <SosAnalyticsTab data={data.sos} />}
            {activeTab === 'compliance' && <ComplianceTab data={data.compliance} />}
          </>
        ) : loading || !error ? (
          <ReportSkeleton />
        ) : (
          <p className="text-sm text-gray-400 py-12 text-center">Report could not be loaded.</p>
        )}
      </div>
    </div>
  )
}

export default AdminReport
