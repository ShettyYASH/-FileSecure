const UNIT_TO_LAKHS = {
  rupees: 1 / 100_000,
  lakhs: 1,
  crores: 100,
}

const EMPTY_RESULT = {
  company: null,
  note: null,
  filings: [],
  financials: [],
  annualReturnStatus: {
    filedYears: [],
    missingYears: [],
  },
  duplicatesRemoved: [],
  issues: [],
  valid: true,
  error: null,
}

function createResult(overrides = {}) {
  return {
    ...EMPTY_RESULT,
    annualReturnStatus: {
      filedYears: [],
      missingYears: [],
    },
    filings: [],
    financials: [],
    duplicatesRemoved: [],
    issues: [],
    ...overrides,
  }
}

function addIssue(result, type, severity, title, message, details = {}) {
  result.issues.push({ type, severity, title, message, ...details })
}

function toFiniteNumber(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null
  }

  if (typeof value === 'string' && value.trim() !== '') {
    const number = Number(value)
    return Number.isFinite(number) ? number : null
  }

  return null
}

function toNonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== ''
    ? value.trim()
    : null
}

function isValidCalendarDate(year, month, day) {
  if (year < 100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false
  }

  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

export function parseFilingDate(value) {
  if (typeof value !== 'string') {
    return null
  }

  const dateValue = value.trim()
  let year
  let month
  let day
  let match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateValue)

  if (match) {
    year = Number(match[1])
    month = Number(match[2])
    day = Number(match[3])
  } else {
    match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dateValue)
    if (!match) {
      return null
    }

    day = Number(match[1])
    month = Number(match[2])
    year = Number(match[3])
  }

  if (!isValidCalendarDate(year, month, day)) {
    return null
  }

  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function toLakhs(value, unit) {
  const amount = toFiniteNumber(value)
  const normalizedUnit =
    typeof unit === 'string' ? unit.trim().toLowerCase() : ''
  const multiplier = UNIT_TO_LAKHS[normalizedUnit]

  if (amount === null || multiplier === undefined) {
    return null
  }

  return normalizedUnit === 'rupees' ? amount / 100_000 : amount * multiplier
}

export function lakhsToCrores(valueInLakhs) {
  const amount = toFiniteNumber(valueInLakhs)
  return amount === null ? null : amount / 100
}

export function formatLakhsAsCrores(valueInLakhs, maximumFractionDigits = 2) {
  const crores = lakhsToCrores(valueInLakhs)
  if (crores === null) {
    return '—'
  }

  const digits =
    Number.isInteger(maximumFractionDigits) && maximumFractionDigits >= 0
      ? Math.min(maximumFractionDigits, 20)
      : 2
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: digits,
  }).format(crores)

  return `₹${formatted} Cr`
}

function parseFinancialYear(value) {
  const financialYear = toNonEmptyString(value)
  const match = financialYear && /^(\d{4})-(\d{2}|\d{4})$/.exec(financialYear)

  if (!match) {
    return null
  }

  const startYear = Number(match[1])
  const shortEndYear = Number(match[2])
  const endYear =
    match[2].length === 2
      ? Math.floor(startYear / 100) * 100 + shortEndYear
      : shortEndYear

  if (endYear !== startYear + 1) {
    return null
  }

  return {
    startYear,
    endYear,
    label: `${startYear}-${String(endYear).slice(-2)}`,
  }
}

function getFinancialYear(filing) {
  return parseFinancialYear(filing.financial_year)
}

function isAccountsFiling(filing) {
  return typeof filing.form === 'string' && filing.form.trim().toLowerCase() === 'accounts'
}

function isAnnualReturnFiling(filing) {
  return (
    typeof filing.form === 'string' &&
    filing.form.trim().toLowerCase().includes('annual return')
  )
}

function filingSort(left, right) {
  const leftDate = left.filing.filed
  const rightDate = right.filing.filed

  if (leftDate && rightDate && leftDate !== rightDate) {
    return leftDate.localeCompare(rightDate)
  }
  if (leftDate && !rightDate) {
    return -1
  }
  if (!leftDate && rightDate) {
    return 1
  }

  return left.index - right.index
}

function readInput(input) {
  if (input === null || input === undefined || input === '') {
    return { errorType: 'empty-input' }
  }

  if (typeof input === 'string') {
    try {
      input = JSON.parse(input)
    } catch (error) {
      return {
        errorType: 'invalid-json',
        parseError: error instanceof Error ? error.message : 'Unknown parse error',
      }
    }
  }

  if (Array.isArray(input)) {
    return { root: { filings: input } }
  }
  if (typeof input !== 'object' || input === null) {
    return { errorType: 'invalid-input' }
  }
  if (!Array.isArray(input.filings)) {
    return {
      root: input,
      errorType: input.filings === undefined ? 'missing-filings' : 'invalid-filings',
    }
  }

  return { root: input }
}

function normalizeFiling(record) {
  const filedRaw = record.filed ?? null
  return {
    ...record,
    id: toNonEmptyString(record.id),
    filedRaw,
    filed: parseFilingDate(filedRaw),
  }
}

export function normalizeFilingId(value) {
  const id = toNonEmptyString(value)
  return id ? id.normalize('NFKC').toLocaleUpperCase('en-IN') : null
}

function getFilingYears(filings, predicate) {
  const years = new Set()
  for (const filing of filings) {
    if (!predicate(filing)) {
      continue
    }
    const financialYear = getFinancialYear(filing)
    if (financialYear) {
      years.add(financialYear.label)
    }
  }
  return years
}

function makeFinancialYearRange(accountYears) {
  const years = [...accountYears]
    .map((label) => parseFinancialYear(label))
    .filter(Boolean)

  if (years.length === 0) {
    return []
  }

  const firstYear = Math.min(...years.map((year) => year.startYear))
  const lastYear = Math.max(...years.map((year) => year.startYear))
  const range = []

  for (let year = firstYear; year <= lastYear; year += 1) {
    range.push(`${year}-${String(year + 1).slice(-2)}`)
  }

  return range
}

function chooseAccountFiling(filings) {
  const revised = filings.filter(
    (filing) =>
      typeof filing.note === 'string' &&
      filing.note.toLowerCase().includes('revised'),
  )
  const candidates = revised.length > 0 ? revised : filings
  return candidates[candidates.length - 1]
}

function buildFinancialRows(filings, result) {
  const accountFilings = filings.filter(isAccountsFiling)
  const annualReturnYears = getFilingYears(filings, isAnnualReturnFiling)
  const accountGroups = new Map()
  const units = new Set()

  for (const filing of accountFilings) {
    const year = getFinancialYear(filing)
    if (!year) {
      addIssue(
        result,
        'invalid-account-financial-year',
        'warning',
        'Accounts filing has no valid financial year',
        `Accounts filing ${filing.id ?? '(missing ID)'} cannot be placed in a financial-year chart.`,
        { filingIds: filing.id ? [filing.id] : [] },
      )
      continue
    }

    const unit =
      typeof filing.unit === 'string' ? filing.unit.trim().toLowerCase() : ''
    if (unit) {
      units.add(unit)
    }

    const group = accountGroups.get(year.label) ?? []
    group.push(filing)
    accountGroups.set(year.label, group)
  }

  const years = makeFinancialYearRange(new Set(accountGroups.keys()))
  const financials = []

  for (const financialYear of years) {
    const filingsForYear = accountGroups.get(financialYear) ?? []
    const selected = filingsForYear.length
      ? chooseAccountFiling(filingsForYear)
      : null
    const firstFiled = filingsForYear
      .filter((filing) => filing.filed)
      .sort((left, right) => left.filed.localeCompare(right.filed))[0]
    const startYear = parseFinancialYear(financialYear).startYear
    const comparisonDate = `${startYear + 1}-10-30`
    const isLateFiling = Boolean(
      firstFiled && firstFiled.filed > comparisonDate,
    )

    if (selected) {
      const revisedFilings = filingsForYear.filter(
        (filing) =>
          typeof filing.note === 'string' &&
          filing.note.toLowerCase().includes('revised'),
      )
      if (revisedFilings.length > 0) {
        const excludedFilingIds = filingsForYear
          .filter((filing) => filing.id !== selected.id)
          .map((filing) => filing.id)
          .filter(Boolean)
        addIssue(
          result,
          'revised-accounts',
          'info',
          `${financialYear} accounts were revised`,
          `The revised accounts filing ${selected.id ?? '(missing ID)'} is used for totals and charts; earlier account filings are excluded.`,
          {
            financialYear,
            selectedFilingId: selected.id,
            excludedFilingIds,
            filingIds: filingsForYear.map((filing) => filing.id).filter(Boolean),
          },
        )
      }
    }

    if (isLateFiling) {
      addIssue(
        result,
        'late-accounts-filing',
        'warning',
        `${financialYear} accounts were filed after the comparison date`,
        `The earliest accounts filing for ${financialYear} was filed on ${firstFiled.filed}, after the ${comparisonDate} comparison date.`,
        {
          financialYear,
          filingId: firstFiled.id,
          filedDate: firstFiled.filed,
          comparisonDate,
          basis:
            'Dataset comparison heuristic: 30 October in the calendar year after the financial year ends; not a legal-deadline determination.',
        },
      )
    }

    if (!selected) {
      financials.push({
        financialYear,
        revenueLakhs: null,
        profitLakhs: null,
        correctedRevenueLakhs: null,
        correctedProfitLakhs: null,
        revenueRawValue: null,
        profitRawValue: null,
        reportedUnit: null,
        sourceFilingId: null,
        sourceFiledDate: null,
        firstFiledDate: null,
        isLateFiling: false,
        comparisonDate,
        isGap: true,
        annualReturnFiled: annualReturnYears.has(financialYear),
        unitCorrection: null,
      })
      continue
    }

    const revenueRawValue = toFiniteNumber(selected.revenue)
    const profitRawValue = toFiniteNumber(selected.profit)
    const reportedUnit =
      typeof selected.unit === 'string' ? selected.unit.trim().toLowerCase() : null
    const revenueLakhs = toLakhs(revenueRawValue, reportedUnit)
    const profitLakhs = toLakhs(profitRawValue, reportedUnit)

    if (
      revenueRawValue === null ||
      profitRawValue === null ||
      revenueLakhs === null ||
      profitLakhs === null
    ) {
      addIssue(
        result,
        'incomplete-account-values',
        'warning',
        `${financialYear} accounts are missing usable financial values`,
        `The selected accounts filing ${selected.id ?? '(missing ID)'} is missing a revenue, profit, or supported unit value.`,
        {
          financialYear,
          filingId: selected.id,
          missingFields: [
            revenueRawValue === null ? 'revenue' : null,
            profitRawValue === null ? 'profit' : null,
            revenueLakhs === null || profitLakhs === null ? 'unit' : null,
          ].filter(Boolean),
        },
      )
    }

    financials.push({
      financialYear,
      revenueLakhs,
      profitLakhs,
      correctedRevenueLakhs: null,
      correctedProfitLakhs: null,
      revenueRawValue,
      profitRawValue,
      reportedUnit,
      sourceFilingId: selected.id,
      sourceFiledDate: selected.filed,
      firstFiledDate: firstFiled?.filed ?? null,
      isLateFiling,
      comparisonDate,
      isGap: false,
      annualReturnFiled: annualReturnYears.has(financialYear),
      unitCorrection: null,
    })
  }

  if (units.size > 1) {
    const mixedUnits = [...units].sort()
    addIssue(
      result,
      'mixed-units',
      'info',
      'Accounts use different reporting units',
      `Accounts use ${mixedUnits.join(', ')}; supported amounts are normalized to ₹ lakhs before comparison.`,
      {
        units: mixedUnits,
        normalizedUnit: 'lakhs',
        filingIds: accountFilings.map((filing) => filing.id).filter(Boolean),
      },
    )
  }

  const missingYears = years.filter((year) => !annualReturnYears.has(year))
  const filedYears = years.filter((year) => annualReturnYears.has(year))
  result.annualReturnStatus = { filedYears, missingYears }

  const gapYears = financials
    .filter((financialYear) => financialYear.isGap)
    .map((financialYear) => financialYear.financialYear)
  if (gapYears.length > 0) {
    addIssue(
      result,
      'missing-financial-years',
      'warning',
      'Financial statements are missing for some years',
      `No accounts filing was found for ${gapYears.join(', ')}; these years are represented as null gaps, not zeroes.`,
      { financialYears: gapYears },
    )
  }

  const missingAnnualYears = result.annualReturnStatus.missingYears
  if (missingAnnualYears.length > 0) {
    addIssue(
      result,
      'missing-annual-returns',
      'warning',
      'Annual returns are missing for some years',
      `No Annual Return filing was found for ${missingAnnualYears.join(', ')}.`,
      { financialYears: missingAnnualYears },
    )
  }

  detectRevenueUnitOutliers(financials, result)

  return financials
}

function detectRevenueUnitOutliers(financials, result) {
  for (let index = 1; index < financials.length - 1; index += 1) {
    const current = financials[index]
    if (
      current.isGap ||
      current.reportedUnit !== 'lakhs' ||
      current.revenueLakhs === null ||
      current.revenueLakhs <= 0
    ) {
      continue
    }

    const previous = [...financials.slice(0, index)]
      .reverse()
      .find((year) => year.revenueLakhs !== null && year.revenueLakhs > 0)
    const next = financials
      .slice(index + 1)
      .find((year) => year.revenueLakhs !== null && year.revenueLakhs > 0)
    if (!previous || !next) {
      continue
    }

    const correctedRevenueLakhs = current.revenueLakhs * 100
    const outlierAgainstNeighbors =
      previous.revenueLakhs / current.revenueLakhs >= 10 &&
      next.revenueLakhs / current.revenueLakhs >= 10
    const correctedValueFitsBetweenNeighbors =
      correctedRevenueLakhs >=
        Math.min(previous.revenueLakhs, next.revenueLakhs) &&
      correctedRevenueLakhs <=
        Math.max(previous.revenueLakhs, next.revenueLakhs)

    if (!outlierAgainstNeighbors || !correctedValueFitsBetweenNeighbors) {
      continue
    }

    current.correctedRevenueLakhs = correctedRevenueLakhs
    // The unit belongs to the whole accounts filing, so profit uses the same correction.
    current.correctedProfitLakhs =
      current.profitLakhs === null ? null : current.profitLakhs * 100
    current.unitCorrection = {
      from: 'lakhs',
      to: 'crores',
      multiplier: 100,
      confidence: 'likely',
    }

    addIssue(
      result,
      'suspected-mislabeled-unit',
      'warning',
      `${current.financialYear} revenue may use the wrong unit`,
      `Revenue of ${current.revenueRawValue} is labeled lakhs, but is over 10× below both neighboring years. Interpreting the filing unit as crores gives ${correctedRevenueLakhs} lakhs, between the neighboring reported revenues. Raw and corrected values are both retained.`,
      {
        financialYear: current.financialYear,
        filingId: current.sourceFilingId,
        reportedValue: current.revenueRawValue,
        reportedUnit: current.reportedUnit,
        rawRevenueLakhs: current.revenueLakhs,
        correctedRevenueLakhs,
        rawProfitLakhs: current.profitLakhs,
        correctedProfitLakhs: current.correctedProfitLakhs,
        neighboringRevenueLakhs: [
          previous.revenueLakhs,
          next.revenueLakhs,
        ],
      },
    )
  }
}

function detectLoanDateConflicts(filings, result) {
  const registeredLoans = filings.filter(
    (filing) =>
      typeof filing.form === 'string' &&
      filing.form.trim().toLowerCase() === 'loan registered',
  )
  const repaidLoans = filings.filter(
    (filing) =>
      typeof filing.form === 'string' &&
      filing.form.trim().toLowerCase() === 'loan repaid',
  )

  for (const repaid of repaidLoans) {
    const lender = toNonEmptyString(repaid.lender)?.toLowerCase()
    const amount = toFiniteNumber(repaid.amount_inr)
    if (!lender || amount === null || !repaid.filed) {
      continue
    }

    for (const registered of registeredLoans) {
      const registeredLender = toNonEmptyString(registered.lender)?.toLowerCase()
      const registeredAmount = toFiniteNumber(registered.amount_inr)
      if (
        registeredLender !== lender ||
        registeredAmount !== amount ||
        !registered.filed ||
        repaid.filed >= registered.filed
      ) {
        continue
      }

      const [repaidYear, repaidMonth] = repaid.filed.split('-').map(Number)
      const [registeredYear, registeredMonth] = registered.filed
        .split('-')
        .map(Number)
      const monthsBefore =
        (registeredYear - repaidYear) * 12 + registeredMonth - repaidMonth
      addIssue(
        result,
        'loan-date-conflict',
        'error',
        'Loan repayment predates loan registration',
        `Loan Repaid (${repaid.id ?? '(missing ID)'}, ${repaid.filed}) is dated ${monthsBefore} calendar months before Loan registered (${registered.id ?? '(missing ID)'}, ${registered.filed}) for ${repaid.lender}.`,
        {
          filingIds: [repaid.id, registered.id].filter(Boolean),
          repaidFilingId: repaid.id,
          repaidDate: repaid.filed,
          registeredFilingId: registered.id,
          registeredDate: registered.filed,
          monthsBefore,
          lender: repaid.lender,
          amountInr: amount,
        },
      )
    }
  }
}

export function analyzeFilings(input) {
  const parsed = readInput(input)
  if (parsed.errorType) {
    const message =
      parsed.errorType === 'invalid-json'
        ? 'The supplied text is not valid JSON.'
        : parsed.errorType === 'missing-filings'
          ? 'The input object must contain a filings array.'
          : parsed.errorType === 'invalid-filings'
            ? 'The filings property must be an array.'
            : parsed.errorType === 'empty-input'
              ? 'No filings data was provided.'
              : 'Expected a filings JSON object or a filings array.'
    const result = createResult({
      valid: false,
      error: parsed.errorType === 'invalid-json' ? parsed.parseError : message,
    })
    addIssue(
      result,
      parsed.errorType,
      parsed.errorType === 'empty-input' ? 'info' : 'error',
      parsed.errorType === 'invalid-json'
        ? 'Could not parse filings data'
        : 'Filings data is unavailable',
      message,
      parsed.parseError ? { parseError: parsed.parseError } : {},
    )
    return result
  }

  const root = parsed.root
  const result = createResult({
    company: toNonEmptyString(root.company),
    note: toNonEmptyString(root.note),
  })

  if (root.filings.length === 0) {
    addIssue(
      result,
      'empty-filings',
      'info',
      'No filings to analyze',
      'The input is valid, but its filings array is empty.',
    )
    return result
  }

  const filingsById = new Map()
  const normalizedFilings = []
  const duplicatesRemoved = []

  root.filings.forEach((record, index) => {
    if (typeof record !== 'object' || record === null || Array.isArray(record)) {
      addIssue(
        result,
        'invalid-filing',
        'warning',
        'A filing record was skipped',
        `Filing at position ${index + 1} is not an object and was ignored.`,
        { index },
      )
      return
    }

    const filing = normalizeFiling(record)
    const idKey = normalizeFilingId(filing.id)
    if (!filing.id) {
      addIssue(
        result,
        'missing-filing-id',
        'warning',
        'A filing has no usable ID',
        `Filing at position ${index + 1} has no string ID and cannot be deduplicated by ID.`,
        { index },
      )
    } else if (filingsById.has(idKey)) {
      const keptFiling = filingsById.get(idKey)
      const duplicate = {
        filingId: filing.id,
        keptFilingDate: keptFiling.filed,
        removedFilingDate: filing.filed,
        removedIndex: index,
      }
      duplicatesRemoved.push(duplicate)
      addIssue(
        result,
        'duplicate-filing-id',
        'warning',
        `Duplicate filing ${filing.id} was removed`,
        `A later occurrence of filing ${filing.id} was removed; the first occurrence was kept.`,
        duplicate,
      )
      return
    } else {
      filingsById.set(idKey, filing)
    }

    normalizedFilings.push({ filing, index })
    if (filing.filed === null) {
      addIssue(
        result,
        'invalid-filing-date',
        'warning',
        `Filing ${filing.id ?? '(missing ID)'} has no valid filing date`,
        'The filed value could not be parsed as YYYY-MM-DD or DD/MM/YYYY; this event is sorted after dated filings.',
        { filingId: filing.id, filedRaw: filing.filedRaw },
      )
    }
  })

  normalizedFilings.sort(filingSort)
  result.filings = normalizedFilings.map(({ filing }) => filing)
  result.duplicatesRemoved = duplicatesRemoved
  result.financials = buildFinancialRows(result.filings, result)
  detectLoanDateConflicts(result.filings, result)

  return result
}
