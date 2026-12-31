import { useState } from 'react'
import {
  Banknote,
  Building2,
  FileText,
  Landmark,
  Share2,
  UserMinus,
  UserPlus,
} from 'lucide-react'
import { normalizeFilingId, toLakhs } from '../lib/analyzeFilings.js'
import { formatFilingDate, formatFromLakhs } from '../lib/formatters.js'

function formName(filing) {
  return typeof filing.form === 'string' ? filing.form.trim().toLowerCase() : ''
}

function iconForFiling(filing) {
  const form = formName(filing)
  const iconProps = {
    'aria-hidden': true,
    size: 11,
    strokeWidth: 2.3,
  }
  if (form === 'incorporation') return <Building2 {...iconProps} />
  if (form === 'director joined') return <UserPlus {...iconProps} />
  if (form === 'director left') return <UserMinus {...iconProps} />
  if (form === 'share allotment') return <Share2 {...iconProps} />
  if (form.startsWith('loan')) return <Landmark {...iconProps} />
  if (form === 'accounts') return <Banknote {...iconProps} />
  return <FileText {...iconProps} />
}

function titleForFiling(filing) {
  const form = formName(filing)
  if (form === 'incorporation') return 'Company incorporated'
  if (form === 'accounts') {
    return (
      typeof filing.note === 'string' &&
      filing.note.toLowerCase().includes('revised')
    )
      ? 'Revised accounts filed'
      : 'Accounts filed'
  }
  if (form.includes('annual return')) return 'Annual return filed'
  if (form === 'share allotment') return 'Shares allotted'
  if (form === 'loan registered') return 'Loan registered'
  if (form === 'loan repaid') return 'Loan marked as repaid'
  if (form === 'director joined') return 'Director joined'
  if (form === 'director left') return 'Director left'
  return filing.form || 'Filing recorded'
}

function getDescription(
  filing,
  financials,
  unit,
  useCorrected,
  conflictIssue,
) {
  const form = formName(filing)

  if (form === 'incorporation') {
    const directors = Array.isArray(filing.directors)
      ? filing.directors.join(' and ')
      : 'Director details not listed'
    const capitalLakhs = toLakhs(filing.capital_inr, 'rupees')
    return `Started with ${directors}. Initial capital: ${formatFromLakhs(capitalLakhs, unit)}.`
  }

  if (form === 'accounts') {
    const financialYear = financials.find(
      (year) => year.financialYear === filing.financial_year,
    )
    const isSelected = financialYear?.sourceFilingId === filing.id

    if (!isSelected) {
      const revenueLakhs = toLakhs(filing.revenue, filing.unit)
      const profitLakhs = toLakhs(filing.profit, filing.unit)
      const replacementId = financialYear?.sourceFilingId
      return `Earlier version: revenue ${formatFromLakhs(revenueLakhs, unit)}, profit ${formatFromLakhs(profitLakhs, unit)}.${replacementId ? ` Superseded by filing ${replacementId}.` : ''}`
    }

    const revenueLakhs =
      useCorrected && financialYear.correctedRevenueLakhs !== null
        ? financialYear.correctedRevenueLakhs
        : financialYear.revenueLakhs
    const profitLakhs =
      useCorrected && financialYear.correctedProfitLakhs !== null
        ? financialYear.correctedProfitLakhs
        : financialYear.profitLakhs
    const correctionNote = financialYear.unitCorrection
      ? useCorrected
        ? ' The unit is likely crores, so corrected values are shown; use the chart toggle to compare the filing as labeled.'
        : ' The filing is labeled lakhs, but the revenue is flagged as a possible unit error.'
      : ''
    return `FY ${filing.financial_year}: revenue ${formatFromLakhs(revenueLakhs, unit)}, profit ${formatFromLakhs(profitLakhs, unit)}.${correctionNote}`
  }

  if (form.includes('annual return')) {
    return typeof filing.shareholders === 'number'
      ? `${filing.shareholders} shareholders were listed for FY ${filing.financial_year}.`
      : `Annual return filed for FY ${filing.financial_year || 'not specified'}.`
  }

  if (form === 'share allotment') {
    const raisedLakhs = toLakhs(filing.raised_inr, 'rupees')
    const shareText =
      typeof filing.shares === 'number'
        ? ` ${filing.shares.toLocaleString('en-IN')} shares were allotted.`
        : ''
    return `Raised ${formatFromLakhs(raisedLakhs, unit)} through a share allotment.${shareText}`
  }

  if (form === 'loan registered' || form === 'loan repaid') {
    const amountLakhs = toLakhs(filing.amount_inr, 'rupees')
    const status =
      form === 'loan registered' ? 'was registered' : 'was marked as repaid'
    const otherFilingId =
      conflictIssue?.filingIds?.find((filingId) => filingId !== filing.id)
    const conflictText = conflictIssue
      ? form === 'loan repaid'
        ? ` Date conflict: this repayment is dated ${conflictIssue.monthsBefore} months before registration.`
        : ` Date conflict: the matched repayment (${otherFilingId}) is dated earlier.`
      : ''
    return `A ${formatFromLakhs(amountLakhs, unit)} loan from ${filing.lender || 'a lender'} ${status}.${conflictText}`
  }

  if (form === 'director joined') {
    return `${filing.name || 'A new director'} joined the board.`
  }
  if (form === 'director left') {
    return `${filing.name || 'A director'} left the board.`
  }

  return `A ${filing.form || 'company'} filing was recorded.`
}

function groupByFilingYear(filings) {
  const groups = new Map()
  filings.forEach((filing, index) => {
    const year = filing.filed?.slice(0, 4) || 'Date unavailable'
    if (!groups.has(year)) {
      groups.set(year, [])
    }
    groups.get(year).push({ filing, index })
  })

  return [...groups.entries()].map(([year, events]) => ({ year, events }))
}

function uniqueTimelineFilings(filings) {
  const seenFilingIds = new Set()
  return filings.filter((filing) => {
    const id = normalizeFilingId(filing.id)
    if (!id) {
      return true
    }
    if (seenFilingIds.has(id)) {
      return false
    }
    seenFilingIds.add(id)
    return true
  })
}

function FilingEvent({
  filing,
  financials,
  unit,
  useCorrected,
  issues,
}) {
  const [descriptionExpanded, setDescriptionExpanded] = useState(false)
  const conflictIssue = issues.find(
    (issue) =>
      issue.type === 'loan-date-conflict' &&
      issue.filingIds?.includes(filing.id),
  )
  const lateIssue = issues.find(
    (issue) =>
      issue.type === 'late-accounts-filing' &&
      issue.filingId === filing.id,
  )
  const financialYear = financials.find(
    (year) => year.financialYear === filing.financial_year,
  )
  const superseded =
    formName(filing) === 'accounts' &&
    financialYear?.sourceFilingId &&
    financialYear.sourceFilingId !== filing.id
  const description = getDescription(
    filing,
    financials,
    unit,
    useCorrected,
    conflictIssue,
  )
  const isLongDescription = description.length > 180

  return (
    <article className="relative min-w-0 rounded-xl border border-slate-200/80 bg-white p-3.5 sm:p-4">
      <span className="absolute -left-[27px] top-4 flex size-5 items-center justify-center rounded-full border-[3px] border-white bg-emerald-100 text-emerald-900 ring-1 ring-emerald-200">
        {iconForFiling(filing)}
      </span>
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="break-words text-sm font-semibold text-slate-900">
              {titleForFiling(filing)}
            </h3>
            {typeof filing.note === 'string' &&
            filing.note.toLowerCase().includes('revised') ? (
              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-800">
                Revised
              </span>
            ) : null}
            {superseded ? (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                Superseded
              </span>
            ) : null}
            {lateIssue ? (
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                Late vs. benchmark
              </span>
            ) : null}
            {conflictIssue ? (
              <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-800">
                Date conflict
              </span>
            ) : null}
          </div>
          <p
            className={`mt-1.5 break-words text-xs leading-5 text-slate-600 ${
              isLongDescription && !descriptionExpanded ? 'line-clamp-3' : ''
            }`}
          >
            {description}
          </p>
          {isLongDescription ? (
            <button
              type="button"
              onClick={() => setDescriptionExpanded(!descriptionExpanded)}
              aria-expanded={descriptionExpanded}
              className="mt-1 min-h-11 rounded-lg px-2 text-left text-[11px] font-semibold text-emerald-900 underline decoration-emerald-300 underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              {descriptionExpanded ? 'Show less' : 'Read full filing note'}
            </button>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-2 text-[10px] text-slate-500 sm:flex-col sm:items-end sm:gap-1">
          <time dateTime={filing.filed || undefined}>
            {formatFilingDate(filing.filed)}
          </time>
          <span className="font-mono text-slate-400">{filing.id || 'No ID'}</span>
        </div>
      </div>
    </article>
  )
}

function TimelinePagination({ start, end, total, page, totalPages, onPageChange }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2.5">
      <p className="text-[11px] text-slate-600 tabular-nums">
        Showing {start + 1}–{end} of {total} filings
        <span className="ml-1.5 text-slate-400">
          · Page {page + 1} of {totalPages}
        </span>
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page === 0}
          className="min-h-11 rounded-lg border border-slate-200 bg-white px-3 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Previous
        </button>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page + 1 >= totalPages}
          className="min-h-11 rounded-lg border border-slate-200 bg-white px-3 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  )
}

export default function FilingTimeline({
  filings,
  financials,
  issues,
  unit,
  useCorrected,
}) {
  const [page, setPage] = useState(0)
  const pageSize = 20
  const uniqueFilings = uniqueTimelineFilings(filings)
  const totalPages = Math.ceil(uniqueFilings.length / pageSize)

  const start = page * pageSize
  const visibleFilings = uniqueFilings.slice(start, start + pageSize)
  const groups = groupByFilingYear(visibleFilings)
  const pagination =
    uniqueFilings.length > pageSize ? (
      <TimelinePagination
        start={start}
        end={Math.min(start + pageSize, uniqueFilings.length)}
        total={uniqueFilings.length}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
      />
    ) : null

  return (
    <section
      aria-labelledby="timeline-heading"
      className="min-w-0 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-6"
    >
      <div className="mb-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-800">
          Filings, translated
        </p>
        <h2
          id="timeline-heading"
          className="mt-1 text-lg font-semibold tracking-tight text-slate-950 sm:text-xl"
        >
          Year-by-year story
        </h2>
        <p className="mt-1 text-xs leading-5 text-slate-500">
          Events are ordered by filing date, not by their position in the source
          file.
        </p>
      </div>

      {pagination}

      {groups.length > 0 ? (
        <div className="mt-4 space-y-6">
          {groups.map(({ year, events }) => (
            <div
              key={year}
              className="grid min-w-0 gap-2 sm:grid-cols-[76px_minmax(0,1fr)] sm:gap-4"
            >
              <div className="flex items-center gap-2 sm:block sm:pt-1">
                <span className="text-sm font-bold tracking-tight text-slate-800 tabular-nums">
                  {year}
                </span>
                <span className="text-[10px] text-slate-400">
                  {events.length} {events.length === 1 ? 'filing' : 'filings'}
                </span>
              </div>
              <div className="relative min-w-0 space-y-2.5 border-l border-slate-200 pl-5">
                {events.map(({ filing, index }) => (
                  <FilingEvent
                    key={`${filing.id || filing.form || 'filing'}-${filing.filed || index}-${index}`}
                    filing={filing}
                    financials={financials}
                    issues={issues}
                    unit={unit}
                    useCorrected={useCorrected}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
          No filing events yet. Load test data or add a JSON file to see a
          company timeline.
        </div>
      )}

      {pagination ? <div className="mt-4">{pagination}</div> : null}
    </section>
  )
}
