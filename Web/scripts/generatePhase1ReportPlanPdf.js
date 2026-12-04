/**
 * Phase 1 reporting plan PDF: 5 main topics + approved cross-cutting suggestions.
 * Run: node scripts/generatePhase1ReportPlanPdf.js
 */
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { writeFileSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT = join(
  __dirname,
  '..',
  '..',
  'RideRoster_Phase1_Analytical_Report_Plan.pdf',
)

const BRAND = [0, 77, 109]
const MUTED = [100, 116, 139]
const SLATE = [15, 23, 42]
const GREEN = [22, 101, 52]
const AMBER = [146, 64, 14]

const mainTopics = [
  {
    priority: '1',
    title: 'Operations Health Overview',
    complexity: 'Low to medium',
    why: 'Gives administrators an immediate picture of how transport is performing without opening individual driver reports.',
    items: [
      'Total sessions',
      'Completed sessions',
      'Skipped, incomplete and cancelled sessions',
      'Overall completion rate',
      'Morning versus evening reliability',
      'Active versus idle staff',
      'Jobs with unusually high failure rates',
    ],
  },
  {
    priority: '2',
    title: 'Passenger Reliability / No-Show Analytics',
    complexity: 'Medium',
    why: 'Helps find recurring passenger problems instead of only seeing that a session was incomplete. Especially relevant for school transport.',
    items: [
      'Passengers who repeatedly miss pickups',
      'Missed / no-show reasons',
      'Missed pickup rates by school',
      'Passenger-level reliability',
      'Route-level missed pickup patterns',
      'Special-needs and wheelchair-related performance, where recorded',
    ],
  },
  {
    priority: '3',
    title: 'School / Client Performance',
    complexity: 'Low to medium',
    why: 'Helps evaluate service quality across school customers.',
    items: [
      'Sessions delivered per school',
      'Completion percentage per school',
      'Missed pickup rate per school',
      'Morning versus evening breakdown',
      'Busiest schools',
      'City and job-type breakdown',
    ],
  },
  {
    priority: '4',
    title: 'Compliance / Document Expiry',
    complexity: 'Low to medium',
    why: 'Helps identify operational risks before they affect transport services.',
    items: [
      'Documents expiring in 7, 14 and 30 days',
      'Already-expired documents',
      'Staff suspended because of missing / expired documents',
      'Vehicles taken off-road because of document issues',
      'Overall compliance readiness',
    ],
  },
  {
    priority: '5',
    title: 'SOS / Incident Analytics',
    complexity: 'Medium',
    why: 'Gives a consolidated safety view instead of checking SOS records one by one.',
    items: [
      'SOS incidents over time',
      'Active, resolved and cancelled incidents',
      'Average resolution time (estimated from available timestamps)',
      'Incidents by driver, PA and vehicle',
      'Repeat incidents',
      'Incident location mapping (coordinates available)',
    ],
  },
]

const suggestions = [
  {
    title: 'Compare with previous period',
    detail:
      'Show whether results are better or worse than the last month (or previous selected period). Helps non-technical users see progress quickly.',
  },
  {
    title: 'Names to act on',
    detail:
      'Show job, school, driver and PA names — not only totals — so the admin knows who to contact and what to fix.',
  },
  {
    title: 'Why the session failed',
    detail:
      'For skipped / incomplete sessions, show the existing session notes (for example auto-skip or auto-incomplete messages).',
  },
  {
    title: 'Leave context',
    detail:
      'Show who was on approved leave during the selected period, so low activity or idle staff is easier to understand.',
  },
  {
    title: 'Company vs private fleet filter',
    detail:
      'Let admins filter or split results by company fleet and private fleet, matching how the business already works.',
  },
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
    doc.text('RideRoster · Phase 1 Analytical Report Plan', 18, pageH - 8)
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

function sectionBanner(doc, y, label, rgb) {
  const pageW = doc.internal.pageSize.getWidth()
  const margin = 18
  const innerW = pageW - margin * 2
  doc.setFillColor(...rgb)
  doc.roundedRect(margin, y, innerW, 10, 2, 2, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.text(label, margin + 4, y + 6.5)
  return y + 16
}

function build() {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const pageW = doc.internal.pageSize.getWidth()
  const margin = 18
  const innerW = pageW - margin * 2
  let y = 0

  // Header
  doc.setFillColor(...BRAND)
  doc.rect(0, 0, pageW, 46, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  doc.text('Phase 1 — Analytical Report Plan', margin, 18)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  doc.text('RideRoster Admin Reports', margin, 28)
  doc.setFontSize(9)
  doc.text(
    `Prepared ${new Date().toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}`,
    margin,
    36,
  )
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.text('Proposal', pageW - margin, 18, { align: 'right' })

  y = 56
  doc.setTextColor(...SLATE)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text('How to read this document', margin, y)
  y += 6
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(...MUTED)
  y = wrapText(
    doc,
    'Part A = the 5 main report topics selected for the first development cycle. Part B = extra suggestions agreed to include with those reports so a normal (non-technical) user can understand results and take action. All items are based on data the system already stores.',
    margin,
    y,
    innerW,
    5,
  )

  y += 8
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Part', 'What it covers']],
    body: [
      ['A — Main topics (5)', 'The core reports to build first'],
      ['B — Suggestions (5)', 'Extra features to include across / with those reports'],
    ],
    styles: { font: 'helvetica', fontSize: 9, cellPadding: 2.8, textColor: SLATE },
    headStyles: { fillColor: BRAND, textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 55, fontStyle: 'bold' }, 1: { cellWidth: innerW - 55 } },
  })
  y = doc.lastAutoTable.finalY + 12

  // PART A
  y = ensureSpace(doc, y, 24)
  y = sectionBanner(doc, y, 'PART A — Five main report topics', GREEN)

  doc.setTextColor(...MUTED)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  y = wrapText(
    doc,
    'These are the high-value reporting capabilities prioritized for the first development cycle.',
    margin,
    y,
    innerW,
    4.5,
  )
  y += 6

  for (const topic of mainTopics) {
    y = ensureSpace(doc, y, 42)
    doc.setFillColor(240, 247, 250)
    doc.roundedRect(margin, y - 3.5, innerW, 9, 1.5, 1.5, 'F')
    doc.setTextColor(...BRAND)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.text(`Priority ${topic.priority}: ${topic.title}`, margin + 3, y + 2.5)
    y += 10

    doc.setTextColor(...MUTED)
    doc.setFont('helvetica', 'italic')
    doc.setFontSize(9)
    y = wrapText(doc, `Why: ${topic.why}`, margin, y, innerW, 4.5)
    y += 2
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(...MUTED)
    doc.setFontSize(8.5)
    y = wrapText(doc, `Development complexity: ${topic.complexity}`, margin, y, innerW, 4)
    y += 3

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.setTextColor(...SLATE)
    doc.text('What the client gets:', margin, y)
    y += 5

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9.5)
    for (const item of topic.items) {
      y = ensureSpace(doc, y, 10)
      doc.setTextColor(...BRAND)
      doc.text('•', margin, y)
      doc.setTextColor(...SLATE)
      y = wrapText(doc, item, margin + 5, y, innerW - 5, 4.5)
      y += 1.2
    }
    y += 6
  }

  // PART B
  y = ensureSpace(doc, y, 30)
  y = sectionBanner(doc, y, 'PART B — Agreed suggestions to include', AMBER)

  doc.setTextColor(...MUTED)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  y = wrapText(
    doc,
    'These are not separate reports. They should be built into the Phase 1 reports (especially Operations Health) so results are easy to understand and act on.',
    margin,
    y,
    innerW,
    4.5,
  )
  y += 6

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['#', 'Suggestion', 'What it adds for the user']],
    body: suggestions.map((s, i) => [String(i + 1), s.title, s.detail]),
    styles: { font: 'helvetica', fontSize: 9, cellPadding: 3, textColor: SLATE, valign: 'top' },
    headStyles: { fillColor: [180, 83, 9], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [255, 251, 235] },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 48, fontStyle: 'bold' },
      2: { cellWidth: innerW - 58 },
    },
  })
  y = doc.lastAutoTable.finalY + 10

  y = ensureSpace(doc, y, 40)
  doc.setTextColor(...SLATE)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text('Summary', margin, y)
  y += 6
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(...MUTED)
  y = wrapText(
    doc,
    'Build the 5 main topics in priority order (Operations Health → Passenger Reliability → School Performance → Compliance → SOS). Include the 5 suggestions so a normal user can compare periods, see names, understand failures, check leave, and filter by fleet.',
    margin,
    y,
    innerW,
    5,
  )

  addFooter(doc)
  writeFileSync(OUT, Buffer.from(doc.output('arraybuffer')))
  console.log(`Wrote ${OUT}`)
}

build()
