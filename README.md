# FileSure · Company Filing Story

**Live Demo:** https://filesure-nu.vercel.app/

Turns raw Indian MCA corporate filings JSON into a clear, 1-minute financial, governance, and data-audit story built with **React**, **Tailwind CSS**, and **GSAP ScrollTrigger**, styled with a cream-paper & deep-teal treasury design system.

## What This Page Does

- **Perspective Bezel Hero Dashboard:** Interactive dossier view (`Overview`, `Revenue & Profit`, `Filings`) with floating anomaly cards that respond to scroll.
- **Scroll-Inked 60-Second Narrative:** Plain-English company summary paired with key revenue, growth multiple, and audit metrics.
- **Three-Lens Deep Dive:** Dedicated side-by-side interactive cards for the normalized Revenue & Net Profit SVG chart (with explicit `2020-21` gap and toggleable `2023-24` unit-typo fix), dark deep-teal Board & Loan Paradox investigation, and Before-vs-After Data Cleaning diff.
- **Year-by-Year Chapters & Paginated Filings Ledger:** Groups corporate events into Indian financial years and scales cleanly to 100+ filings.
- **Dark Deep-Teal Data Audit Panel:** Expandable accordion disclosures detailing every hidden issue found in the JSON and how it was handled.
- **Built-in JSON & Edge-Case Playground:** Test **Blank**, **Empty Filings**, **Wrong / Broken JSON**, **Partially Corrupted**, and **Very Long (100+ Filings)** inputs or upload `.json` files in one click.

## Problems Found in the Sample Data (`Tarangini Packaging Private Limited`)

Our analyzer ([`src/utils/filingParser.js`](src/utils/filingParser.js) and [`src/utils/filingAnalyzer.js`](src/utils/filingAnalyzer.js)) detects all of the following issues algorithmically from the data:

1. **Mixed Monetary Units (`S1014`, `S1042`, `S1204`, `S1266`):** Accounts switch between `rupees`, `lakhs`, and `crores`. All values are normalized onto a single INR scale with a global `Auto` / `Lakhs` / `Crores` switcher.
2. **Probable Unit Mislabeling (`S1239` · FY 2023–24):** Reported as `8.91` revenue and `0.77` profit in `lakhs`, which would look like a 98.6% collapse between FY 2022–23 (`₹6.38 Cr`) and FY 2024–25 (`₹11.25 Cr`) while preserving an ~8.6% net margin. Flagged as a probable `crores` typo and paired with a 1-click toggle between `₹8.91 Cr` and literal `₹8.91 L`.
3. **Impossible Loan Timeline (`S1190` vs `S1102`):** `S1190` records the ₹1.20 Cr `Sample Bank` loan as repaid on `2019-06-30`, nearly 7 months *before* `S1102` registered the loan on `2020-01-20`. The analyzer also surfaces the sequence-ID clue (`S1190` sits numerically between `S1171` in Dec 2022 and `S1204` in Oct 2023).
4. **Duplicate Filing & Mixed Date Format (`S1081`):** `S1081` appears twice for FY 2018–19—once formatted as `29/10/2019` (`DD/MM/YYYY`) and once as `2019-10-29` (ISO). Dates are parsed before deduplicating so revenue isn't double-counted.
5. **Revised Accounts (`S1166` → `S1171` · FY 2021–22):** `S1171` (`Revised`) supersedes `S1166` (revenue updated from `₹402.9 L` to `₹412.9 L`; profit from `₹31.5 L` to `₹29.8 L`). Both remain traceable in the audit log while charts use the latest revision.
6. **Missing Financial Year (`2020-21`):** Zero Accounts were filed for FY 2020–21. The chart reserves an explicit `"No Filing"` gap slot so multi-year comparisons remain honest.
7. **Out-of-Order Filings in Raw Array:** `S1129` (`2021-01-12`) precedes `S1130`/`S1131` (`2020-12-02`) and `S1190` (`2019-06-30`) sits at the end of 2022. Filings are sorted chronologically after date parsing.
8. **Missing Annual Returns (6 of 9 FYs):** Annual returns exist only for FY 2016–17, 2017–18, and 2022–23, leaving intermediate years between 2 and 5 shareholders unverified.
9. **Delayed Submission (`S1129` · FY 2019–20):** Filed `2021-01-12` (288 days after FY close, reflecting COVID-era filing extension).

## Credits & Tech Stack

- React, Vite, Tailwind CSS, Lucide Icons, and GSAP (`ScrollTrigger`)
- Visual design system adapted from [Teal Treasury Landing](https://kedhar-components.pages.dev/#teal-treasury-landing) (MIT License, Kedhareswer Naidu) for FileSure corporate filings

## Local Verification & Vercel Deployment

```bash
npm install
npm test
npm run dev
npm run build
```

Deploy directly on **Vercel** using the Vite preset (`npm run build`, output directory `dist`).
