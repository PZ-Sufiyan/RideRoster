/**
 * One-off: generate RideRoster Admin Analytical Report Suggestions PDF.
 * Run: node scripts/generateAnalyticalReportSuggestionsPdf.js
 */
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { writeFileSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT = join(__dirname, '..', '..', 'RideRoster_Admin_Analytical_Report_Suggestions.pdf')

const BRAND = [0, 77, 109]
const MUTED = [100, 116, 139]
const SLATE = [15, 23, 42]

const sections = [
  {
    title: '1. Operations Health Overview (Company-Level)',
    why: 'Gives admins a clear month snapshot before drilling into staff detail.',
    items: [
      'Session completion rate (completed vs skipped / incomplete / cancelled)',
      'Reliability score trend week-over-week and month-over-month',
      'Morning vs evening reliability (quality, not only volume)',
      'Active vs idle staff (assigned but zero sessions)',
      'Jobs at risk (high skip / incomplete rate)',
    ],
  },
  {
    title: '2. Passenger Reliability / No-Show Analytics',
    why: 'Highest-value report for school transport; uses job_session_passengers.',
    items: [
      'Missed / no-show rate by passenger, school, job, and route',
      'Top missed reasons breakdown',
      'Passengers with repeated misses',
      'On-time pickup vs scheduled pickup_time',
      'Special-needs / wheelchair route performance (where flagged)',
    ],
  },
  {
    title: '3. School / Client Performance',
    why: 'Helps explain delivery quality to councils and schools.',
    items: [
      'Sessions delivered per school (client_school_name)',
      'Completion % and miss rate per school',
      'Morning vs evening load by school',
      'Busiest schools vs under-served schools',
      'Breakdown by city and job_type',
    ],
  },
  {
    title: '4. Driver & PA Performance Scorecards',
    why: 'Upgrade current count-based reports into true performance analytics.',
    items: [
      'Completion %, skip %, and incomplete %',
      'Average session duration (started_at → completed_at)',
      'Late starts vs job morning/evening time windows',
      'Consistency metrics (active days, streaks, gaps)',
      'Workload balance (overloaded vs underused staff)',
      'Private vs company fleet comparison',
      'Leaderboards and a “needs attention” list',
    ],
  },
  {
    title: '5. Payroll / Cost Analytics',
    why: 'Practical for finance; uses job_driver_pay_history and job pay fields.',
    items: [
      'Estimated private-fleet payout by driver / PA / job / month',
      'Company-wide payroll estimate',
      'Cost per school and cost per completed session',
      'Rate-change history impact',
      'Highest-cost routes',
    ],
  },
  {
    title: '6. Leave & Coverage Impact',
    why: 'Go beyond request counts into real operational impact.',
    items: [
      'Leave days (calendar days, not just request count)',
      'Leave by type',
      'Coverage gaps when leave overlaps assigned jobs/sessions',
      'Sessions skipped/incomplete during leave windows',
      'Peak leave periods',
    ],
  },
  {
    title: '7. Fleet & Vehicle Utilization',
    why: 'Shows whether vehicles are productive or sitting unused / off-road.',
    items: [
      'Active / off-road / inactive mix',
      'Company vs private utilization',
      'Vehicles with low or high session usage',
      'Unassigned / underused vehicles',
      'Capacity vs passengers served (incl. wheelchair capacity)',
    ],
  },
  {
    title: '8. Vehicle Safety Checklist Analytics',
    why: 'Uses vehicle_safety_checks already synced from the mobile app.',
    items: [
      'Checklist completion rate',
      'Fail-item trends over time',
      'Vehicles with repeated fails',
      'Incomplete checklists before sessions',
      'Safety compliance by fleet and driver',
    ],
  },
  {
    title: '9. Compliance / Document Expiry Report',
    why: 'Immediate risk view for admins using existing expiry / suspend flows.',
    items: [
      'Documents expiring in 7 / 14 / 30 days',
      'Already expired documents',
      'Staff suspended due to documents',
      'Vehicles auto off-road due to documents',
      'Company compliance readiness %',
    ],
  },
  {
    title: '10. SOS / Incident Analytics',
    why: 'Currently missing from reports; critical for safety oversight.',
    items: [
      'SOS count over time',
      'Active vs resolved vs cancelled',
      'Average resolution time',
      'Incidents by driver / PA / vehicle / area',
      'Repeat-incident staff or vehicles',
      'Map heatmap of SOS locations',
    ],
  },
  {
    title: '11. Job Lifecycle Funnel',
    why: 'Shows how work moves from planned to delivered (or cancelled).',
    items: [
      'Upcoming → active → completed → cancelled funnel',
      'Driver acceptance / rejection / reassignment rates',
      'Time-to-assign and time-to-start',
      'Cancelled jobs volume',
      'Semester progress (% of expected sessions delivered)',
    ],
  },
  {
    title: '12. Route / Schedule Exception Analytics',
    why: 'Uses passenger_schedules exceptions already in the schema.',
    items: [
      'Skip / alternative location / extra day frequency',
      'Jobs with unstable schedules',
      'Extra-day demand trends',
      'Impact of exceptions on missed pickups',
    ],
  },
  {
    title: '13. Time & SLA Analytics',
    why: 'Turns timestamps into service-level insight.',
    items: [
      'Late start rate',
      'Overtime / long sessions',
      'Dwell time from first pickup to last dropoff',
      'Sessions finished after evening window',
      'Peak delay days and routes',
    ],
  },
  {
    title: '14. Trend & Comparison Views',
    why: 'Makes reports feel analytical instead of static monthly snapshots.',
    items: [
      'Month vs previous month',
      'Same month last year (when history exists)',
      'Custom date ranges (week / quarter / semester)',
      'Filters: fleet, school, job type',
      'Target vs actual (expected sessions vs delivered)',
    ],
  },
  {
    title: '15. Executive Summary for Non-Technical Users',
    why: 'Helps a normal admin understand the month in under 30 seconds.',
    items: [
      'What went well',
      'What needs attention',
      'Top 3 risks (compliance, SOS, misses, low completion)',
      'Recommended actions',
    ],
  },
]

const priority = [
  ['1', 'Session reliability + skipped/incomplete reasons (company + staff)'],
  ['2', 'Passenger miss / no-show analytics'],
  ['3', 'School performance breakdown'],
  ['4', 'Compliance / document expiry readiness'],
  ['5', 'SOS / safety incident report'],
  ['6', 'Payroll / cost rollup'],
  ['7', 'Leave coverage impact'],
  ['8', 'Vehicle utilization + safety checklist quality'],
]

function addFooter(doc) {
  const pageCount = doc.getNumberOfPages()
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i)
    const pageW = doc.internal.pageSize.getWidth()
    const pageH = doc.internal.pageSize.getHeight()
    doc.setDrawColor(226, 232, 240)
    doc.setLineWidth(0.3)
    doc.line(18, pageH - 14, pageW - 18, pageH - 14)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(...MUTED)
    doc.text('RideRoster · Admin Analytical Report Suggestions', 18, pageH - 8)
    doc.text(`Page ${i} of ${pageCount}`, pageW - 18, pageH - 8, { align: 'right' })
  }
}

function ensureSpace(doc, y, needed = 28) {
  const pageH = doc.internal.pageSize.getHeight()
  if (y + needed > pageH - 20) {
    doc.addPage()
    return 20
  }
  return y
}

function wrapText(doc, text, x, y, maxW, lineH = 5) {
  const lines = doc.splitTextToSize(text, maxW)
  doc.text(lines, x, y)
  return y + lines.length * lineH
}

function build() {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const pageW = doc.internal.pageSize.getWidth()
  const margin = 18
  const innerW = pageW - margin * 2
  let y = 0

  // Cover header
  doc.setFillColor(...BRAND)
  doc.rect(0, 0, pageW, 48, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(20)
  doc.text('Admin Analytical Report Suggestions', margin, 20)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  doc.text('RideRoster · Web Admin Portal', margin, 30)
  doc.setFontSize(9)
  doc.text(
    `Prepared ${new Date().toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}`,
    margin,
    38,
  )
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.text('Proposal Document', pageW - margin, 20, { align: 'right' })

  y = 58
  doc.setTextColor(...SLATE)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  doc.text('Purpose', margin, y)
  y += 7
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(...MUTED)
  y = wrapText(
    doc,
    'This document recommends analytical report capabilities for the RideRoster admin Reports page. Current reports are basic monthly staff/session volume views. The suggestions below are grounded in data already available in Supabase schemas and the mobile app (jobs, sessions, passenger stops, pay, leave, SOS, safety checks, documents, fleet).',
    margin,
    y,
    innerW,
    5,
  )

  y += 6
  doc.setTextColor(...SLATE)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  doc.text('Current state (baseline)', margin, y)
  y += 6
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(...MUTED)
  const baseline = [
    'Monthly Performance Report: jobs, roster counts, sessions, morning/evening, top 5 staff, PDF export',
    'Driver Performance: completion %, morning/evening, skipped/incomplete, pay (private) or leave count (company)',
    'PA Performance: same pattern as driver report with PA attribution and PA pay',
    'Gap: little use of passenger stop outcomes, SOS, compliance, safety checks, school-level analytics, or SLA timing',
  ]
  for (const line of baseline) {
    y = ensureSpace(doc, y, 12)
    doc.setFillColor(...BRAND)
    doc.circle(margin + 1.2, y - 1.2, 0.9, 'F')
    y = wrapText(doc, line, margin + 5, y, innerW - 5, 5)
    y += 2
  }

  y += 4
  y = ensureSpace(doc, y, 40)
  doc.setTextColor(...SLATE)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  doc.text('Highest-priority recommendations (best ROI)', margin, y)
  y += 4

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Priority', 'Report focus']],
    body: priority,
    styles: { font: 'helvetica', fontSize: 9, cellPadding: 2.5, textColor: SLATE },
    headStyles: { fillColor: BRAND, textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: { 0: { cellWidth: 22, halign: 'center' }, 1: { cellWidth: innerW - 22 } },
  })
  y = doc.lastAutoTable.finalY + 10

  for (const section of sections) {
    y = ensureSpace(doc, y, 36)
    doc.setFillColor(240, 247, 250)
    doc.roundedRect(margin, y - 4, innerW, 8, 1.5, 1.5, 'F')
    doc.setTextColor(...BRAND)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.text(section.title, margin + 3, y + 1.5)
    y += 10

    doc.setTextColor(...MUTED)
    doc.setFont('helvetica', 'italic')
    doc.setFontSize(9)
    y = wrapText(doc, `Why it matters: ${section.why}`, margin, y, innerW, 4.5)
    y += 3

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9.5)
    doc.setTextColor(...SLATE)
    for (const item of section.items) {
      y = ensureSpace(doc, y, 12)
      doc.setTextColor(...BRAND)
      doc.text('•', margin, y)
      doc.setTextColor(...SLATE)
      y = wrapText(doc, item, margin + 5, y, innerW - 5, 4.5)
      y += 1.5
    }
    y += 5
  }

  y = ensureSpace(doc, y, 40)
  doc.setTextColor(...SLATE)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  doc.text('Out of scope for now', margin, y)
  y += 7
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(...MUTED)
  y = wrapText(
    doc,
    'Do not promise trip mileage, fuel, or distance-based cost analytics yet. The mobile app uses proximity for UX, but trip distance / odometer is not persisted as first-class reportable data.',
    margin,
    y,
    innerW,
    5,
  )

  y += 8
  y = ensureSpace(doc, y, 35)
  doc.setTextColor(...SLATE)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  doc.text('Suggested next step', margin, y)
  y += 7
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(...MUTED)
  wrapText(
    doc,
    'Implement reports in priority order, starting with Operations Health + Passenger Reliability + School Performance, then Compliance and SOS. Keep PDF exports for each major report so admins can share with non-technical stakeholders.',
    margin,
    y,
    innerW,
    5,
  )

  addFooter(doc)
  const buf = Buffer.from(doc.output('arraybuffer'))
  writeFileSync(OUT, buf)
  console.log(`Wrote ${OUT}`)
}

build()
