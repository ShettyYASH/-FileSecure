# FileSure Company Story

## Live Demo

[FileSure Company Story](https://file-sure-green.vercel.app/)

## AI Chat Transcripts

- [Gemini planning conversation](https://github.com/ShettyYASH/-FileSecure/blob/main/ai-chats/01-gemini-planning.md)
- [VS Code Agent conversation](https://github.com/ShettyYASH/-FileSecure/blob/main/ai-chats/02-vscode-agent-build.md)

A responsive, one-minute company overview built from the fictional MCA-style filings in `src/data/filings.json`. It summarizes the company, charts revenue and profit, turns filings into a chronological timeline, and explains data-quality issues instead of silently hiding them. The Test Data drawer lets reviewers try the supplied records, empty or malformed input, and a 181-filing long-data preset.

## Architecture

- `src/lib/analyzeFilings.js` is the pure data layer: it validates input, normalizes filing dates and financial units, deduplicates filing IDs, selects accounts for each financial year, and returns both chart-ready data and explicit issue records.
- `src/lib/deriveCompanyMetrics.js` derives company KPIs, including active-director identities.
- `src/components/` contains the dashboard, chart, timeline, data-quality panel, and test-data drawer. `src/App.jsx` connects analysis results to the UI and manages input, display-unit, and correction-toggle state.
- `src/data/filings.json` is the supplied sample dataset; `src/data/testPresets.js` defines the edge-case presets.

## Data issues and handling

1. **Mixed financial units:** Rupees, lakhs, and crores are normalized to ₹ lakhs for comparison and charting. The header can display amounts in ₹ lakhs or ₹ crores.
2. **Suspected mislabeled unit — S1239, FY 2023–24:** Revenue is reported as `8.91 lakhs`, over ten times below both neighboring years (638L and 1,124.6L). Treating the filing's unit as crores yields a likely value of 891L between those neighbors. Raw and corrected revenue and profit are retained; the chart toggle lets readers compare both, and the original filing is not changed.
3. **Duplicate ID and mixed date formats — S1081:** Dates in `DD/MM/YYYY` and `YYYY-MM-DD` formats are parsed to ISO dates. Repeated filing IDs are deduplicated (the first record is kept), and the removed duplicate is reported.
4. **Revised accounts — S1166 / S1171, FY 2021–22:** The filing marked Revised (S1171) is used for financial totals and charts. Earlier filing S1166 is excluded from those totals and identified as superseded in the timeline.
5. **Missing financial year — FY 2020–21:** A year with no accounts filing is inserted with `null` values, so the chart shows a gap rather than implying zero revenue or a continuous trend.
6. **Loan date conflict — S1190 / S1102:** The Loan Repaid filing is dated 2019-06-30, seven calendar months before the matching Loan Registered filing dated 2020-01-20. Both records are preserved and the inconsistency is surfaced; neither date is silently corrected.
7. **Chronology and late accounts — S1129:** Events are sorted by normalized filing date, not source-array order. FY 2019–20 accounts filed in January 2021 are flagged as late against the analyzer's 30 October comparison-date heuristic. This is a data-quality signal, not a legal-deadline determination.
8. **Missing Annual Returns:** The app identifies years without an Annual Return filing: FY 2018–19, 2019–20, 2020–21, 2021–22, 2023–24, and 2024–25. The filings remain unchanged; the gaps are listed in the data-quality panel.

## Run locally

Use Node.js supported by Vite 8 (for example, Node 22.12 or newer), then run:

```sh
npm install
npm run dev
```

The development server prints its local URL. To run checks and create a production build:

```sh
npm test
npm run lint
npm run build
```

The static production output is written to `dist/` and can be deployed to any static host.
