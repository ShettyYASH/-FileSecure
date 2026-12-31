import { useState } from 'react'
import { CircleDollarSign, Landmark, TrendingUp, Users } from 'lucide-react'

const iconByType = {
  revenue: TrendingUp,
  profit: CircleDollarSign,
  capital: Landmark,
  directors: Users,
}

function KpiCard({ label, value, detail, type }) {
  const Icon = iconByType[type]
  const isLongDetail = type === 'directors' && detail.length > 90

  return (
    <article className="min-w-0 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 text-xs font-medium leading-5 text-slate-500 sm:text-sm">
          {label}
        </p>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800">
          <Icon aria-hidden="true" size={17} strokeWidth={1.8} />
        </span>
      </div>
      <p className="mt-3 break-words text-[1.65rem] font-semibold leading-none tracking-tight text-slate-950 tabular-nums sm:text-3xl">
        {value}
      </p>
      {isLongDetail ? (
        <details className="mt-2 min-w-0 text-[11px] leading-4 text-slate-500 sm:text-xs">
          <summary className="min-h-11 cursor-pointer rounded py-3 text-emerald-900 underline decoration-emerald-300 underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
            Show all director names
          </summary>
          <p className="mt-2 break-words">{detail}</p>
        </details>
      ) : (
        <p className="mt-2 min-h-5 break-words text-[11px] leading-4 text-slate-500 sm:text-xs">
          {detail}
        </p>
      )}
    </article>
  )
}

function StorySentence({ sentence }) {
  const [expanded, setExpanded] = useState(false)
  const shouldTruncate = sentence.length > 240

  return (
    <div className="min-w-0">
      <p className={shouldTruncate && !expanded ? 'line-clamp-3 break-words' : 'break-words'}>
        {sentence}
      </p>
      {shouldTruncate ? (
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          className="mt-1 min-h-11 rounded-lg px-2 text-left text-xs font-semibold text-emerald-900 underline decoration-emerald-300 underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          {expanded ? 'Show less' : 'Read full sentence'}
        </button>
      ) : null}
    </div>
  )
}

export default function ExecutiveSummary({
  company,
  incorporationYear,
  kpis,
  story,
  note,
}) {
  const [showFullCompanyName, setShowFullCompanyName] = useState(false)
  const isLongCompanyName = typeof company === 'string' && company.length > 76

  return (
    <section aria-labelledby="company-heading" className="space-y-5">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-900">
            Company story
          </span>
          <span className="text-xs text-slate-500">A one-minute read</span>
          {note ? (
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-medium text-amber-900">
              Fictional test record
            </span>
          ) : null}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1
              id="company-heading"
              className={`max-w-3xl break-words text-3xl font-semibold leading-tight tracking-[-0.04em] text-slate-950 sm:text-4xl ${
                isLongCompanyName && !showFullCompanyName ? 'line-clamp-2' : ''
              }`}
            >
              {company || 'Company records'}
            </h1>
            {isLongCompanyName ? (
              <button
                type="button"
                onClick={() => setShowFullCompanyName(!showFullCompanyName)}
                aria-expanded={showFullCompanyName}
                aria-controls="company-heading"
                className="mt-1 min-h-11 rounded-lg px-2 text-left text-xs font-semibold text-emerald-900 underline decoration-emerald-300 underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                {showFullCompanyName ? 'Hide full legal name' : 'Read full legal name'}
              </button>
            ) : null}
            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600">
              <span>Private company</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span>
                Incorporated {incorporationYear || 'year not available'}
              </span>
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600">
            <span className="size-1.5 rounded-full bg-emerald-600" />
            MCA-style filings
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-emerald-100 bg-[#f0f7f3] px-4 py-4 sm:px-5 sm:py-5">
        <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-900/70">
          The short version
        </p>
        <div className="max-w-4xl space-y-1.5 text-sm leading-6 text-slate-700 sm:text-[15px]">
          {story.map((sentence, index) => (
            <StorySentence key={`${index}-${sentence.slice(0, 24)}`} sentence={sentence} />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <KpiCard key={kpi.label} {...kpi} />
        ))}
      </div>
    </section>
  )
}
