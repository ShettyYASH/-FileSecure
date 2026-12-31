import { toLakhs } from './analyzeFilings.js'

function formName(filing) {
  return typeof filing.form === 'string' ? filing.form.trim().toLowerCase() : ''
}

function directorIdentity(value) {
  if (typeof value !== 'string') {
    return null
  }

  const displayName = value.normalize('NFKC').trim().replace(/\s+/gu, ' ')
  if (!displayName) {
    return null
  }

  return {
    key: displayName.toLocaleLowerCase('en-IN'),
    displayName,
  }
}

export function deriveCompanyMetrics(analysis) {
  const filings = Array.isArray(analysis.filings) ? analysis.filings : []
  const financials = Array.isArray(analysis.financials)
    ? analysis.financials
    : []
  const incorporation = filings.find(
    (filing) => formName(filing) === 'incorporation',
  )
  const datedFinancials = financials.filter((year) => !year.isGap)
  const latestRevenue = [...datedFinancials]
    .reverse()
    .find((year) => typeof year.revenueLakhs === 'number')
  const latestProfit = [...datedFinancials]
    .reverse()
    .find((year) => typeof year.profitLakhs === 'number')
  const firstFinancial = datedFinancials.find(
    (year) => typeof year.revenueLakhs === 'number',
  )

  const capitalFilings = filings.filter(
    (filing) => formName(filing) === 'share allotment',
  )
  const capitalRaisedValues = capitalFilings
    .map((filing) => toLakhs(filing.raised_inr, 'rupees'))
    .filter((amount) => amount !== null)
  const capitalRaisedLakhs =
    capitalRaisedValues.length > 0
      ? capitalRaisedValues.reduce((total, amount) => total + amount, 0)
      : null

  const directors = new Map()
  const addDirector = (name) => {
    const identity = directorIdentity(name)
    if (identity && !directors.has(identity.key)) {
      directors.set(identity.key, identity.displayName)
    }
  }
  const removeDirector = (name) => {
    const identity = directorIdentity(name)
    if (identity) {
      directors.delete(identity.key)
    }
  }

  for (const filing of filings) {
    const form = formName(filing)
    if (form === 'incorporation' && Array.isArray(filing.directors)) {
      for (const name of filing.directors) {
        addDirector(name)
      }
    } else if (form === 'director joined') {
      addDirector(filing.name)
    } else if (form === 'director left') {
      removeDirector(filing.name)
    }
  }

  return {
    incorporationYear:
      typeof incorporation?.filed === 'string'
        ? incorporation.filed.slice(0, 4)
        : null,
    latestRevenue,
    latestProfit,
    firstFinancial,
    capitalRaisedLakhs,
    capitalFilingCount: capitalRaisedValues.length,
    activeDirectors: [...directors.values()],
  }
}
