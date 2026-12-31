import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Info } from 'lucide-react'
import { formatAxisValue, formatMoney } from '../lib/formatters.js'

function toDisplayUnit(valueInLakhs, unit) {
  if (typeof valueInLakhs !== 'number' || !Number.isFinite(valueInLakhs)) {
    return null
  }
  return unit === 'crores' ? valueInLakhs / 100 : valueInLakhs
}

function ChartTooltip({ active, payload, label, unit }) {
  if (!active || !payload?.length) {
    return null
  }

  return (
    <div className="min-w-36 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
      <p className="mb-2 text-xs font-semibold text-slate-800">
        FY {label?.replace('-', '–')}
      </p>
      <div className="space-y-1.5">
        {payload.map((item) => (
          <div
            key={item.dataKey}
            className="flex items-center justify-between gap-4 text-xs"
          >
            <span className="flex items-center gap-1.5 text-slate-600">
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              {item.name}
            </span>
            <span className="font-semibold text-slate-900 tabular-nums">
              {formatMoney(item.value, unit)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function chartValue(financialYear, kind, useCorrected, unit) {
  const rawValue =
    kind === 'revenue'
      ? financialYear.revenueLakhs
      : financialYear.profitLakhs
  const correctedValue =
    kind === 'revenue'
      ? financialYear.correctedRevenueLakhs
      : financialYear.correctedProfitLakhs

  return toDisplayUnit(
    useCorrected && correctedValue !== null ? correctedValue : rawValue,
    unit,
  )
}

export default function RevenueProfitChart({
  financials,
  unit,
  useCorrected,
  onCorrectionChange,
}) {
  const chartData = financials.map((financialYear) => ({
    financialYear: financialYear.financialYear,
    revenue: chartValue(financialYear, 'revenue', useCorrected, unit),
    profit: chartValue(financialYear, 'profit', useCorrected, unit),
  }))
  const hasCorrection = financials.some(
    (financialYear) => financialYear.correctedRevenueLakhs !== null,
  )

  return (
    <section
      aria-labelledby="financial-chart-heading"
      className="min-w-0 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-800">
            Financial performance
          </p>
          <h2
            id="financial-chart-heading"
            className="mt-1 text-lg font-semibold tracking-tight text-slate-950 sm:text-xl"
          >
            Revenue &amp; profit
          </h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            FY ticks show the starting year (FY16 = 2016–17). Profit uses the
            right-hand scale.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-x-4 gap-y-2 text-xs font-medium text-slate-600">
          <span className="inline-flex items-center gap-2">
            <span className="h-0.5 w-4 rounded-full bg-emerald-800" />
            Revenue
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-0.5 w-4 rounded-full bg-amber-600" />
            Profit
          </span>
        </div>
      </div>

      {chartData.length > 0 ? (
        <div
          className="mt-5 h-[265px] w-full min-w-0 sm:h-[310px]"
          aria-label={`Line chart of company revenue and profit in ${unit} by financial year`}
        >
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <LineChart
              accessibilityLayer
              data={chartData}
              margin={{ top: 8, right: 0, bottom: 0, left: -18 }}
            >
              <CartesianGrid
                stroke="#e8ece9"
                strokeDasharray="3 5"
                vertical={false}
              />
              <XAxis
                dataKey="financialYear"
                axisLine={{ stroke: '#dce3df' }}
                tickLine={false}
                tick={{ fill: '#64746c', fontSize: 10 }}
                tickFormatter={(year) => `FY${year.slice(2, 4)}`}
                interval={0}
                height={34}
                padding={{ left: 8, right: 8 }}
              />
              <YAxis
                yAxisId="revenue"
                orientation="left"
                axisLine={false}
                tickLine={false}
                width={51}
                tick={{ fill: '#64746c', fontSize: 10 }}
                tickFormatter={(value) => formatAxisValue(value, unit)}
                domain={[0, 'auto']}
              />
              <YAxis
                yAxisId="profit"
                orientation="right"
                axisLine={false}
                tickLine={false}
                width={46}
                tick={{ fill: '#64746c', fontSize: 10 }}
                tickFormatter={(value) => formatAxisValue(value, unit)}
                domain={['auto', 'auto']}
              />
              <Tooltip
                content={<ChartTooltip unit={unit} />}
                cursor={{ stroke: '#b7c8be', strokeDasharray: '3 3' }}
              />
              <Line
                yAxisId="revenue"
                name="Revenue"
                dataKey="revenue"
                type="monotone"
                stroke="#176b54"
                strokeWidth={2.5}
                dot={{ r: 3, fill: '#176b54', strokeWidth: 0 }}
                activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }}
                connectNulls={false}
                isAnimationActive={false}
              />
              <Line
                yAxisId="profit"
                name="Profit"
                dataKey="profit"
                type="monotone"
                stroke="#c27b22"
                strokeWidth={2.25}
                dot={{ r: 3, fill: '#c27b22', strokeWidth: 0 }}
                activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }}
                connectNulls={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="mt-5 flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-5 text-center text-sm text-slate-500">
          Financial-year accounts are not available to chart.
        </div>
      )}

      <div className="mt-3 flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-xs leading-5 text-slate-600">
        <Info
          aria-hidden="true"
          size={15}
          className="mt-0.5 shrink-0 text-slate-500"
        />
        <p>
          The break at FY 2020–21 is intentional: no accounts were found for
          that year. The axes use separate scales so profit remains readable.
        </p>
      </div>

      {hasCorrection ? (
        <div className="mt-4 border-t border-slate-100 pt-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-800">
                FY 2023–24 unit assumption
              </p>
              <p className="mt-0.5 text-[11px] leading-4 text-slate-500">
                Choose which reading to plot; the filing itself is unchanged.
              </p>
            </div>
            <div
              className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1"
              role="group"
              aria-label="FY 2023–24 revenue assumption"
            >
              <button
                type="button"
                aria-pressed={useCorrected}
                onClick={() => onCorrectionChange(true)}
                className={`min-h-11 rounded-lg px-2 py-1.5 text-[11px] font-semibold leading-4 transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-700 sm:px-3 ${
                  useCorrected
                    ? 'bg-white text-emerald-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                Corrected (₹8.91 Cr)
              </button>
              <button
                type="button"
                aria-pressed={!useCorrected}
                onClick={() => onCorrectionChange(false)}
                className={`min-h-11 rounded-lg px-2 py-1.5 text-[11px] font-semibold leading-4 transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-700 sm:px-3 ${
                  !useCorrected
                    ? 'bg-white text-amber-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                Raw (₹8.91 L)
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}
