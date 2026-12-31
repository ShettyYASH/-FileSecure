import filingsData from './filings.json' with { type: 'json' }

const longCompanyName = [
  'Tarangini Packaging, Advanced Materials and Integrated Manufacturing',
  'Holdings for Central and Western India Private Limited',
  'with a Deliberately Extended Registered Legal Name for Layout Testing',
].join(' ')

const longDirectorDescription =
  'Non-Executive Director for Packaging, Compliance and Regional Operations Across Multiple Indian States, with an intentionally long role description for responsive layout testing'

const longTestData = {
  note: 'Generated test data with long names and more than 150 chronological events.',
  company: longCompanyName,
  filings: [
    {
      id: 'LONG-INC',
      form: 'Incorporation',
      filed: '2016-07-11',
      financial_year: null,
      directors: [
        `Founder Meera Joshi — ${longDirectorDescription}`,
        'Arvind Rao, Director for Strategy, Finance and Manufacturing Operations',
      ],
      capital_inr: 100000,
    },
    ...Array.from({ length: 180 }, (_, index) => {
      const year = 2017 + Math.floor(index / 18)
      const month = (index % 12) + 1
      const day = index % 18 < 12 ? 5 : 17
      const directorNumber = String(index + 1).padStart(3, '0')

      return {
        id: `LONG-${directorNumber}`,
        form: 'Director joined',
        filed: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        financial_year: null,
        name: `Director ${directorNumber} — ${longDirectorDescription}`,
      }
    }),
  ],
}

export const testDataPresets = [
  {
    label: 'Default (Tarangini)',
    description: 'Restore the supplied example filings.',
    value: JSON.stringify(filingsData, null, 2),
  },
  {
    label: 'Empty Input',
    description: 'Clear the input and view the empty state.',
    value: '',
  },
  {
    label: 'Malformed JSON',
    description: 'Show the validation message for invalid JSON.',
    value: '{ "company": "Broken example", "filings": [ }',
  },
  {
    label: 'Very Long Data (150+ filings & long company/director names)',
    description: 'Load 181 filings with long company and director names.',
    value: JSON.stringify(longTestData, null, 2),
  },
]
