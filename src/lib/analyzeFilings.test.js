import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  analyzeFilings,
  formatLakhsAsCrores,
  lakhsToCrores,
  parseFilingDate,
  toLakhs,
} from './analyzeFilings.js'
import { deriveCompanyMetrics } from './deriveCompanyMetrics.js'
import { testDataPresets } from '../data/testPresets.js'

const sampleFilings = JSON.parse(
  readFileSync(new URL('../data/filings.json', import.meta.url), 'utf8'),
)

function findFinancialYear(result, year) {
  return result.financials.find((financialYear) => financialYear.financialYear === year)
}

function findIssue(result, type) {
  return result.issues.find((issue) => issue.type === type)
}

test('normalizes supported units and parses both filing date formats', () => {
  assert.equal(toLakhs(1_840_000, 'rupees'), 18.4)
  assert.equal(toLakhs(96.4, 'lakhs'), 96.4)
  assert.equal(toLakhs(6.38, 'crores'), 638)
  assert.equal(toLakhs(2, 'unknown'), null)
  assert.equal(lakhsToCrores(638), 6.38)
  assert.equal(formatLakhsAsCrores(638), '₹6.38 Cr')
  assert.equal(parseFilingDate('29/10/2019'), '2019-10-29')
  assert.equal(parseFilingDate('2019-10-29'), '2019-10-29')
  assert.equal(parseFilingDate('31/02/2019'), null)
})

test('deduplicates IDs, sorts dates, and keeps revised accounts for totals', () => {
  const result = analyzeFilings(sampleFilings)
  const revisedYear = findFinancialYear(result, '2021-22')

  assert.equal(result.duplicatesRemoved.length, 1)
  assert.equal(result.duplicatesRemoved[0].filingId, 'S1081')
  assert.equal(
    result.filings.find((filing) => filing.id === 'S1081').filed,
    '2019-10-29',
  )
  assert.equal(
    result.filings.find((filing) => filing.id === 'S1081').filedRaw,
    '29/10/2019',
  )
  assert.equal(findIssue(result, 'duplicate-filing-id').filingId, 'S1081')
  assert.deepEqual(findIssue(result, 'mixed-units').units, [
    'crores',
    'lakhs',
    'rupees',
  ])
  assert.deepEqual(
    result.filings
      .filter((filing) => filing.filed)
      .map((filing) => filing.filed),
    result.filings
      .filter((filing) => filing.filed)
      .map((filing) => filing.filed)
      .toSorted(),
  )
  assert.equal(revisedYear.sourceFilingId, 'S1171')
  assert.equal(revisedYear.revenueLakhs, 412.9)
  assert.equal(revisedYear.profitLakhs, 29.8)
  assert.deepEqual(findIssue(result, 'revised-accounts').excludedFilingIds, [
    'S1166',
  ])
})

test('retains raw and likely corrected values for the suspected unit error', () => {
  const result = analyzeFilings(sampleFilings)
  const affectedYear = findFinancialYear(result, '2023-24')

  assert.equal(affectedYear.revenueLakhs, 8.91)
  assert.equal(affectedYear.correctedRevenueLakhs, 891)
  assert.equal(affectedYear.profitLakhs, 0.77)
  assert.equal(affectedYear.correctedProfitLakhs, 77)
  assert.deepEqual(affectedYear.unitCorrection, {
    from: 'lakhs',
    to: 'crores',
    multiplier: 100,
    confidence: 'likely',
  })
  assert.equal(findIssue(result, 'suspected-mislabeled-unit').filingId, 'S1239')
})

test('reports gaps, late accounts, conflicting loan dates, and missing returns', () => {
  const result = analyzeFilings(sampleFilings)
  const gap = findFinancialYear(result, '2020-21')
  const loanConflict = findIssue(result, 'loan-date-conflict')

  assert.equal(gap.isGap, true)
  assert.equal(gap.revenueLakhs, null)
  assert.equal(gap.profitLakhs, null)
  assert.equal(findIssue(result, 'late-accounts-filing').filingId, 'S1129')
  assert.equal(loanConflict.repaidFilingId, 'S1190')
  assert.equal(loanConflict.registeredFilingId, 'S1102')
  assert.equal(loanConflict.monthsBefore, 7)
  assert.deepEqual(result.annualReturnStatus.missingYears, [
    '2018-19',
    '2019-20',
    '2020-21',
    '2021-22',
    '2023-24',
    '2024-25',
  ])
  assert.deepEqual(findIssue(result, 'missing-annual-returns').financialYears, [
    '2018-19',
    '2019-20',
    '2020-21',
    '2021-22',
    '2023-24',
    '2024-25',
  ])
})

test('returns useful results for empty, malformed, incomplete, and large inputs', () => {
  assert.doesNotThrow(() => analyzeFilings(''))
  assert.equal(analyzeFilings('').issues[0].type, 'empty-input')
  assert.equal(analyzeFilings('{malformed').issues[0].type, 'invalid-json')
  assert.equal(analyzeFilings({ company: 'Missing filings' }).valid, false)

  const incomplete = analyzeFilings({
    filings: [null, { form: 'Accounts', financial_year: '2020-21' }],
  })
  assert.equal(findIssue(incomplete, 'invalid-filing').index, 0)
  assert.equal(findIssue(incomplete, 'incomplete-account-values').financialYear, '2020-21')

  const manyFilings = Array.from({ length: 150 }, (_, index) => ({
    id: `F${index}`,
    form: 'Other',
    filed: '2020-01-01',
  }))
  assert.equal(analyzeFilings(manyFilings).filings.length, 150)
})

test('keeps director identities unique across casing and whitespace variations', () => {
  const analysis = analyzeFilings({
    filings: [
      {
        id: 'INC',
        form: 'Incorporation',
        filed: '2016-01-01',
        directors: ['Meera  Joshi'],
      },
      {
        id: 'JOIN-1',
        form: 'Director joined',
        filed: '2017-01-01',
        name: ' MEERA JOSHI ',
      },
      {
        id: 'JOIN-2',
        form: 'Director joined',
        filed: '2018-01-01',
        name: 'Farah Khan',
      },
      {
        id: 'LEFT-1',
        form: 'Director left',
        filed: '2019-01-01',
        name: 'meera joshi',
      },
    ],
  })

  assert.deepEqual(deriveCompanyMetrics(analysis).activeDirectors, [
    'Farah Khan',
  ])
})

test('deduplicates case- and whitespace-variant filing IDs before timeline use', () => {
  const result = analyzeFilings({
    filings: [
      { id: 'LONG-001', form: 'Director joined', filed: '2020-01-01', name: 'A' },
      { id: ' long-001 ', form: 'Director joined', filed: '2020-01-02', name: 'A' },
    ],
  })

  assert.equal(result.filings.length, 1)
  assert.equal(result.duplicatesRemoved.length, 1)
  assert.equal(result.duplicatesRemoved[0].filingId, 'long-001')
})

test('all built-in presets have safe, unique director and filing entries', () => {
  const defaultPreset = testDataPresets.find((preset) =>
    preset.label.startsWith('Default'),
  )
  const emptyPreset = testDataPresets.find((preset) =>
    preset.label.startsWith('Empty'),
  )
  const malformedPreset = testDataPresets.find((preset) =>
    preset.label.startsWith('Malformed'),
  )
  const longPreset = testDataPresets.find((preset) =>
    preset.label.startsWith('Very Long'),
  )

  const defaultAnalysis = analyzeFilings(defaultPreset.value)
  assert.deepEqual(
    deriveCompanyMetrics(defaultAnalysis).activeDirectors,
    ['Meera Joshi', 'Farah Khan'],
  )
  assert.equal(new Set(defaultAnalysis.filings.map((filing) => filing.id)).size, 18)

  assert.equal(analyzeFilings(emptyPreset.value).filings.length, 0)
  assert.equal(analyzeFilings(malformedPreset.value).issues[0].type, 'invalid-json')

  const longInput = JSON.parse(longPreset.value)
  const longAnalysis = analyzeFilings(longPreset.value)
  const joinedNames = longInput.filings
    .filter((filing) => filing.form === 'Director joined')
    .map((filing) => filing.name)
  const activeDirectors = deriveCompanyMetrics(longAnalysis).activeDirectors

  assert.equal(longInput.filings.length, 181)
  assert.equal(longAnalysis.filings.length, 181)
  assert.equal(new Set(joinedNames).size, joinedNames.length)
  assert.equal(new Set(activeDirectors).size, activeDirectors.length)
  assert.ok(joinedNames.every((name, index) => name.startsWith(
    `Director ${String(index + 1).padStart(3, '0')} —`,
  )))
})
