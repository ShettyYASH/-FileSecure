import { AlertTriangle, CheckCircle2, Info } from 'lucide-react'

const handlingByType = {
  'empty-input':
    'No events or financial values are inferred. The page shows its empty state and keeps the editor available.',
  'empty-filings':
    'Treated the empty array as a valid dataset. No company events or chart values are invented.',
  'invalid-json':
    'Did not use partial or guessed data. Fix the JSON in the test-data drawer and apply it again.',
  'missing-filings':
    'The input was not analyzed because it does not contain a filings array.',
  'invalid-filings':
    'The input was not analyzed because filings must be an array.',
  'invalid-input':
    'Expected a JSON object or a filings array; no data was inferred.',
  'mixed-units':
    'Converted the supported units to ₹ lakhs before comparing years. The source values and units remain available.',
  'suspected-mislabeled-unit':
    'Kept the reported and likely corrected readings side by side. The chart toggle changes the FY 2023–24 plotted value; it does not overwrite the filing.',
  'duplicate-filing-id':
    'Kept the first occurrence of this filing ID after normalizing its date; the duplicate is excluded from analysis.',
  'revised-accounts':
    'Used the filing marked “Revised” for that financial year. The earlier account filing is excluded from financial totals.',
  'missing-financial-years':
    'Inserted an explicit null chart point. The year is shown as missing, not as zero revenue or profit.',
  'loan-date-conflict':
    'Preserved both source dates and flagged the impossible sequence; neither date was silently changed.',
  'late-accounts-filing':
    'Compared the earliest accounts filing with the stated 30 October dataset benchmark. This is a review flag, not a legal-deadline conclusion.',
  'missing-annual-returns':
    'Reported the absent financial years as missing. No annual return was inferred from other filings.',
  'invalid-account-financial-year':
    'Excluded the filing from the year-by-year financial chart because its financial year could not be validated.',
  'incomplete-account-values':
    'Kept the filing in the timeline, but missing or unsupported values are left null rather than guessed.',
  'invalid-filing-date':
    'Kept the event, marked its date unavailable, and sorted it after filings with valid dates.',
  'invalid-filing':
    'Skipped the malformed record so it cannot corrupt the timeline or financial totals.',
  'missing-filing-id':
    'Kept the filing but did not deduplicate it because there is no usable ID.',
}

function affectedReferences(issue) {
  const ids = issue.filingIds || [
    issue.filingId,
    issue.repaidFilingId,
    issue.registeredFilingId,
  ].filter(Boolean)

  if (ids.length > 0) {
    return ids.map((id) => `Filing ${id}`)
  }

  if (Array.isArray(issue.financialYears) && issue.financialYears.length > 0) {
    return issue.financialYears.map((year) => `FY ${year}`)
  }

  if (issue.financialYear) {
    return [`FY ${issue.financialYear}`]
  }

  if (
    ['empty-input', 'empty-filings', 'invalid-json', 'missing-filings', 'invalid-filings', 'invalid-input'].includes(issue.type)
  ) {
    return ['Input data']
  }

  return ['Across accounts filings']
}

function SeverityIcon({ severity }) {
  if (severity === 'error') {
    return <AlertTriangle aria-hidden="true" size={16} />
  }
  if (severity === 'warning') {
    return <AlertTriangle aria-hidden="true" size={16} />
  }
  return <Info aria-hidden="true" size={16} />
}

function IssueCard({ issue }) {
  const tone =
    issue.severity === 'error'
      ? 'border-rose-200 bg-rose-50 text-rose-800'
      : issue.severity === 'warning'
        ? 'border-amber-200 bg-amber-50 text-amber-900'
        : 'border-slate-200 bg-slate-50 text-slate-600'

  return (
    <article className="min-w-0 rounded-xl border border-slate-200/80 p-3.5 sm:p-4">
      <div className="flex min-w-0 items-start gap-2.5">
        <span
          className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border ${tone}`}
        >
          <SeverityIcon severity={issue.severity} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
            <h3 className="min-w-0 break-words text-sm font-semibold text-slate-900">
              {issue.title}
            </h3>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide ${tone}`}
            >
              {issue.severity === 'info' ? 'Handled' : 'Review'}
            </span>
          </div>
          <p className="mt-1 break-words text-xs leading-5 text-slate-600">
            {issue.message}
          </p>
          <div className="mt-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-500">
              Affected filing / year
            </p>
            <div className="mt-1 flex flex-wrap gap-1">
              {affectedReferences(issue).map((reference) => (
                <span
                  key={reference}
                  className="max-w-full break-all rounded-md bg-slate-100 px-1.5 py-1 font-mono text-[10px] text-slate-700"
                >
                  {reference}
                </span>
              ))}
            </div>
          </div>
          <div className="mt-3 rounded-lg bg-emerald-50/80 px-2.5 py-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-emerald-900">
              How it was handled
            </p>
            <p className="mt-0.5 break-words text-xs leading-5 text-emerald-950/80">
              {handlingByType[issue.type] || issue.message}
            </p>
          </div>
        </div>
      </div>
    </article>
  )
}

export default function DataQualityPanel({ issues }) {
  return (
    <section
      aria-labelledby="data-quality-heading"
      className="min-w-0 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-6"
    >
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-800">
            Transparent by design
          </p>
          <h2
            id="data-quality-heading"
            className="mt-1 text-lg font-semibold tracking-tight text-slate-950 sm:text-xl"
          >
            Data quality &amp; assumptions
          </h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            What looked unusual, where it appears, and what this page did about
            it.
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 tabular-nums">
          {issues.length} {issues.length === 1 ? 'check' : 'checks'}
        </span>
      </div>

      {issues.length > 0 ? (
        <div className="space-y-2.5">
          {issues.map((issue, index) => (
            <IssueCard
              key={`${issue.type}-${issue.filingId || issue.financialYear || index}-${index}`}
              issue={issue}
            />
          ))}
        </div>
      ) : (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-4">
          <CheckCircle2
            aria-hidden="true"
            size={18}
            className="mt-0.5 shrink-0 text-emerald-800"
          />
          <div>
            <p className="text-sm font-semibold text-emerald-950">
              No data quality flags found
            </p>
            <p className="mt-1 text-xs leading-5 text-emerald-900/80">
              The supplied filings passed the checks available in this view.
            </p>
          </div>
        </div>
      )}
    </section>
  )
}
