import { RefreshCw, ShieldCheck } from 'lucide-react'

export default function AppHeader({
  unit,
  onUnitChange,
  onOpenTestData,
  announcement,
  testDataOpen,
  testDataButtonRef,
}) {
  return (
    <header className="border-b border-slate-200/80 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-6 lg:px-8">
        <a
          href="#top"
          className="flex min-h-11 min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700"
          aria-label="FileSure company story home"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-900 text-white">
            <ShieldCheck aria-hidden="true" size={19} strokeWidth={2} />
          </span>
          <span className="min-w-0">
            <span className="block text-base font-bold tracking-tight text-slate-950">
              FileSure
            </span>
            <span className="hidden text-[11px] leading-4 text-slate-500 sm:block">
              Company records, made clear
            </span>
          </span>
        </a>

        <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end sm:gap-3">
          <div
            className="inline-flex min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-1"
            role="group"
            aria-label="Display currency unit"
          >
            <button
              type="button"
              onClick={() => onUnitChange('lakhs')}
              aria-pressed={unit === 'lakhs'}
              className={`min-h-11 rounded-lg px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-700 ${
                unit === 'lakhs'
                  ? 'bg-white text-emerald-950 shadow-sm'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              ₹ Lakhs
            </button>
            <button
              type="button"
              onClick={() => onUnitChange('crores')}
              aria-pressed={unit === 'crores'}
              className={`min-h-11 rounded-lg px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-700 ${
                unit === 'crores'
                  ? 'bg-white text-emerald-950 shadow-sm'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              ₹ Crores
            </button>
          </div>

          <button
            type="button"
            ref={testDataButtonRef}
            onClick={onOpenTestData}
            aria-haspopup="dialog"
            aria-expanded={testDataOpen}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 sm:px-3.5"
            title="Open test data presets and JSON input"
          >
            <RefreshCw aria-hidden="true" size={15} />
            <span>Test data</span>
          </button>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </header>
  )
}
