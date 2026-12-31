function createCurrencyFormatter() {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })
}

function createNumberFormatter() {
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
  })
}

export function formatMoney(value, unit = 'lakhs') {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '—'
  }

  const suffix = unit === 'crores' ? 'Cr' : 'L'
  return `${createCurrencyFormatter().format(value)} ${suffix}`
}

export function formatFromLakhs(valueInLakhs, unit = 'lakhs') {
  if (typeof valueInLakhs !== 'number' || !Number.isFinite(valueInLakhs)) {
    return '—'
  }

  return formatMoney(
    unit === 'crores' ? valueInLakhs / 100 : valueInLakhs,
    unit,
  )
}

export function formatAxisValue(value, unit = 'lakhs') {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return ''
  }

  const suffix = unit === 'crores' ? 'Cr' : 'L'
  return `${createNumberFormatter().format(value)} ${suffix}`
}

export function formatFilingDate(isoDate) {
  if (typeof isoDate !== 'string' || !isoDate) {
    return 'Date unavailable'
  }

  const date = new Date(`${isoDate}T00:00:00Z`)
  if (Number.isNaN(date.getTime())) {
    return 'Date unavailable'
  }

  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}
