# FileSure · Company Filing Story

Turns raw Indian MCA corporate filings JSON into a clear, 1-minute financial, governance, and data-audit story built with **React** and **Tailwind CSS**.

## What This Page Does

- **60-Second Executive Narrative & KPIs:** Summarizes the company's journey from incorporation to latest FY revenue, net margin, capital raises, loans, and data hygiene issues.
- **Interactive Revenue & Net Profit Chart (SVG):** Plots revenue alongside positive profit / negative loss bars across every year, clearly marking missing years, revised accounts, and suspected unit typos with a 1-click literal vs. corrected toggle.
- **Year-by-Year Story & Searchable Filings Ledger:** Groups corporate events into Indian financial year chapters and provides a filterable, paginated ledger that scales to 100+ filings.
- **Governance & Debt Tracker:** Reconstructs active vs. former directors, shareholder checkpoints, equity allotments, and loan registration/repayment histories.
- **Built-in JSON & Edge-Case Tester:** Allows anyone to inspect, edit, or upload JSON and test **Empty**, **Wrong/Malformed**, **Partially Corrupted**, and **Very Long (100+ filings)** inputs in one click.

## Problems Found in the Sample Data (`Tarangini Packaging Private Limited`)

Our analyzer ([`src/utils/filingParser.js`](src/utils/filingParser.js) and [`src/utils/filingAnalyzer.js`](src/utils/filingAnalyzer.js)) detects all of the following issues algorithmically from the data:

1. **Mixed Monetary Units (`S1014`, `S1042`, `S1204`, `S1266`):** Accounts switch between `rupees`, `lakhs`, and `crores`. All values are normalized onto a single INR scale with a global `Auto (Cr/L)` / `₹ Lakhs` / `₹ Crores` switcher.
2. **Probable Unit Mislabeling (`S1239` · FY 2023–24):** Reported as `8.91` revenue and `0.77` profit in `lakhs`, which would look like a 98.6% collapse between FY 2022–23 (`₹6.38 Cr`) and FY 2024–25 (`₹11.25 Cr`) while preserving an ~8.6% net margin. Flagged as a likely `crores` entry typed as `lakhs`, highlighted with amber striping, and paired with a 1-click toggle between `₹8.91 Cr` and literal `₹8.91 L`.
3. **Impossible Loan Timeline (`S1190` vs `S1102`):** `S1190` records the ₹1.20 Cr `Sample Bank` loan as repaid on `2019-06-30`, nearly 7 months *before* `S1102` registered the loan on `2020-01-20`. The analyzer also surfaces the sequence-ID clue (`S1190` sits numerically between `S1171` in Dec 2022 and `S1204` in Oct 2023, pointing to a likely mistyped year such as `2023-06-30`).
4. **Duplicate Filing & Mixed Date Format (`S1081`):** `S1081` appears twice for FY 2018–19—once formatted as `29/10/2019` (`DD/MM/YYYY`) and once as `2019-10-29` (ISO). Dates are parsed before deduplicating so revenue isn't double-counted.
5. **Revised Accounts (`S1166` → `S1171` · FY 2021–22):** `S1171` (`Revised`) supersedes `S1166` (revenue updated from `₹402.9 L` to `₹412.9 L`; profit from `₹31.5 L` to `₹29.8 L`). Both remain traceable in the audit log while charts use the latest revision.
6. **Missing Financial Year (`2020-21`):** Zero Accounts were filed for FY 2020–21. The chart reserves an explicit `"No Filing"` gap slot so FY 2021–22 is compared honestly as a 2-year span.
7. **Out-of-Order Filings in Raw Array:** `S1129` (`2021-01-12`) precedes `S1130`/`S1131` (`2020-12-02`) and `S1190` (`2019-06-30`) sits at the end of 2022. Filings are sorted chronologically after date parsing.
8. **Missing Annual Returns (6 of 9 FYs):** Annual returns exist only for FY 2016–17, 2017–18, and 2022–23, leaving intermediate years between 2 and 5 shareholders unverified.
9. **Delayed Submission (`S1129` · FY 2019–20):** Filed `2021-01-12` (288 days after FY close, reflecting COVID-era filing extension).

## Project Structure

- `src/data/sampleFilings.js` — Official sample filings and edge-case preset generators
- `src/utils/formatters.js` — Indian numbering (`en-IN`, Lakhs/Crores) and date formatting
- `src/utils/filingParser.js` — Input validation, date parsing, unit conversion, and deduplication
- `src/utils/filingAnalyzer.js` — Anomaly detection, year chapters, governance, loans, and summary narrative
- `src/utils/filingAnalyzer.test.js` — Automated unit tests (`node --test`)
- `src/components/` — Modular React + Tailwind UI components

## Local Development & Verification

```bash
npm install
npm test
npm run dev
npm run build
```
