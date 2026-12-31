import { useCallback, useMemo, useRef, useState } from 'react'
import filingsData from './data/filings.json'
import AppHeader from './components/AppHeader.jsx'
import DataQualityPanel from './components/DataQualityPanel.jsx'
import ExecutiveSummary from './components/ExecutiveSummary.jsx'
import FilingTimeline from './components/FilingTimeline.jsx'
import RevenueProfitChart from './components/RevenueProfitChart.jsx'
import TestDataDrawer from './components/TestDataDrawer.jsx'
import { analyzeFilings } from './lib/analyzeFilings.js'
import { deriveCompanyMetrics } from './lib/deriveCompanyMetrics.js'
import { formatFromLakhs } from './lib/formatters.js'

const initialAnalysis = analyzeFilings(filingsData)

function buildStory(analysis, metrics, unit) {
  const firstYear = metrics.firstFinancial
  const latestYear = metrics.latestRevenue
  const firstProfit =
    typeof firstYear?.profitLakhs === 'number'
      ? firstYear.profitLakhs < 0
        ? `a loss of ${formatFromLakhs(Math.abs(firstYear.profitLakhs), unit)}`
        : `profit of ${formatFromLakhs(firstYear.profitLakhs, unit)}`
      : 'no usable profit figure'
  const firstSentence = firstYear
    ? `Incorporated in ${metrics.incorporationYear || 'an unknown year'}, ${analysis.company || 'the company'} reported ${formatFromLakhs(firstYear.revenueLakhs, unit)} in revenue and ${firstProfit} in its first accounts (FY ${firstYear.financialYear}).`
    : `${analysis.company || 'The company'} has no usable accounts in the supplied filings yet.`

  const firstLoss = analysis.financials.find(
    (year) => !year.isGap && typeof year.profitLakhs === 'number' && year.profitLakhs < 0,
  )
  const returnToProfit = firstLoss
    ? analysis.financials.find(
        (year) =>
          !year.isGap &&
          year.financialYear > firstLoss.financialYear &&
          typeof year.profitLakhs === 'number' &&
          year.profitLakhs > 0,
      )
    : null
  const recovery =
    firstLoss && returnToProfit
      ? `After a loss in FY ${firstLoss.financialYear}, it returned to profit in FY ${returnToProfit.financialYear}; `
      : firstLoss
        ? `After a loss in FY ${firstLoss.financialYear}, `
        : 'Most recently, '
  const secondSentence = latestYear
    ? `${recovery}its latest accounts for FY ${latestYear.financialYear} show ${formatFromLakhs(latestYear.revenueLakhs, unit)} in revenue and ${formatFromLakhs(metrics.latestProfit?.profitLakhs, unit)} in profit.`
    : 'The supplied filings do not include a usable latest revenue figure.'

  const shareAllotment =
    metrics.capitalRaisedLakhs === null
      ? 'No share-allotment proceeds were found'
      : `It raised ${formatFromLakhs(metrics.capitalRaisedLakhs, unit)} through share allotments`
  const unitConcern = analysis.issues.some(
    (issue) => issue.type === 'suspected-mislabeled-unit',
  )
    ? 'a revenue figure flagged for a possible unit error'
    : 'no suspected revenue-unit errors'
  const missingYears = analysis.issues
    .find((issue) => issue.type === 'missing-financial-years')
    ?.financialYears?.join(', ')
  const missingAccounts = missingYears
    ? `no accounts were found for FY ${missingYears}`
    : 'no missing financial years were identified'
  const thirdSentence = `${shareAllotment}; the record also contains a director change, ${missingAccounts}, and ${unitConcern}.`

  return [firstSentence, secondSentence, thirdSentence]
}

function App() {
  const [analysis, setAnalysis] = useState(initialAnalysis)
  const [inputText, setInputText] = useState(() =>
    JSON.stringify(filingsData, null, 2),
  )
  const [datasetVersion, setDatasetVersion] = useState(0)
  const [isTestDataOpen, setIsTestDataOpen] = useState(false)
  const testDataButtonRef = useRef(null)
  const [unit, setUnit] = useState('lakhs')
  const [useCorrected, setUseCorrected] = useState(true)
  const [announcement, setAnnouncement] = useState('')
  const metrics = useMemo(() => deriveCompanyMetrics(analysis), [analysis])
  const closeTestData = useCallback(() => setIsTestDataOpen(false), [])

  const kpis = [
    {
      label: 'Latest revenue',
      value: formatFromLakhs(metrics.latestRevenue?.revenueLakhs, unit),
      detail: metrics.latestRevenue
        ? `FY ${metrics.latestRevenue.financialYear}`
        : 'No revenue filed',
      type: 'revenue',
    },
    {
      label: 'Latest profit',
      value: formatFromLakhs(metrics.latestProfit?.profitLakhs, unit),
      detail: metrics.latestProfit
        ? `FY ${metrics.latestProfit.financialYear}`
        : 'No profit figure filed',
      type: 'profit',
    },
    {
      label: 'Total capital raised',
      value: formatFromLakhs(metrics.capitalRaisedLakhs, unit),
      detail: `${metrics.capitalFilingCount} share-allotment ${metrics.capitalFilingCount === 1 ? 'filing' : 'filings'}`,
      type: 'capital',
    },
    {
      label: 'Active directors',
      value: String(metrics.activeDirectors.length),
      detail: metrics.activeDirectors.length
        ? metrics.activeDirectors.join(', ')
        : 'No active directors identified',
      type: 'directors',
    },
  ]

  const story = buildStory(analysis, metrics, unit)

  function applyInput(value, label) {
    setInputText(value)
    setAnalysis(analyzeFilings(value))
    setDatasetVersion((version) => version + 1)
    setUnit('lakhs')
    setUseCorrected(true)
    setAnnouncement(`${label} applied. Values are shown in lakhs.`)
    setIsTestDataOpen(false)
  }

  const isEmptyInput = analysis.issues.some((issue) =>
    ['empty-input', 'empty-filings'].includes(issue.type),
  )

  return (
    <div id="top" className="min-h-screen bg-[#f7f8f6] text-slate-900">
      <AppHeader
        unit={unit}
        onUnitChange={setUnit}
        onOpenTestData={() => setIsTestDataOpen(true)}
        announcement={announcement}
        testDataOpen={isTestDataOpen}
        testDataButtonRef={testDataButtonRef}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:space-y-7 sm:px-6 sm:py-8 lg:px-8">
        {isEmptyInput ? (
          <div
            role="status"
            className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 sm:flex-row sm:items-center sm:justify-between"
          >
            <p>
              No filings to show yet. Paste JSON or choose a preset to explore
              the company story.
            </p>
            <button
              type="button"
              onClick={() => setIsTestDataOpen(true)}
              className="min-h-11 w-fit shrink-0 rounded-lg px-2 font-semibold text-emerald-900 underline decoration-emerald-300 underline-offset-2"
            >
              Open test data
            </button>
          </div>
        ) : !analysis.valid ? (
          <div
            role="alert"
            className="flex flex-col gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900 sm:flex-row sm:items-center sm:justify-between"
          >
            <p>
              Filings could not be read: {analysis.error || 'Invalid input.'}
            </p>
            <button
              type="button"
              onClick={() => setIsTestDataOpen(true)}
              className="min-h-11 w-fit shrink-0 rounded-lg px-2 font-semibold underline decoration-rose-300 underline-offset-2"
            >
              Edit JSON
            </button>
          </div>
        ) : null}

        <ExecutiveSummary
          company={analysis.company}
          incorporationYear={metrics.incorporationYear}
          kpis={kpis}
          story={story}
          note={analysis.note}
        />

        <RevenueProfitChart
          financials={analysis.financials}
          unit={unit}
          useCorrected={useCorrected}
          onCorrectionChange={setUseCorrected}
        />

        <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1.08fr)_minmax(350px,0.92fr)]">
          <FilingTimeline
            key={datasetVersion}
            filings={analysis.filings}
            financials={analysis.financials}
            issues={analysis.issues}
            unit={unit}
            useCorrected={useCorrected}
          />
          <DataQualityPanel issues={analysis.issues} />
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 text-[11px] leading-5 text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>FileSure company story · This company and every figure are made up.</p>
          <p>Figures are illustrative, not legal, tax, or investment advice.</p>
        </div>
      </footer>

      <TestDataDrawer
        open={isTestDataOpen}
        value={inputText}
        onChange={setInputText}
        onApply={applyInput}
        onClose={closeTestData}
        returnFocusRef={testDataButtonRef}
      />
    </div>
  )
}

export default App
