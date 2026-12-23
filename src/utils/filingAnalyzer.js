/**
 * High-level company story analyzer.
 * Takes cleaned filings from filingParser.js and uncovers:
 * 1. Financial trajectory (normalized to Lakhs, handling revisions, gaps, and unit-entry typos)
 * 2. Hidden data problems and transparent remediation notes
 * 3. Governance & equity history (directors, shareholders, capital raises)
 * 4. Debt / loan lifecycle and chronological paradoxes
 * 5. Year-by-year story chapters & a plain-English 1-minute executive narrative
 */

import { parseAndCleanInput, parseFinancialYear } from './filingParser.js';
import { formatCurrencyINR, formatDisplayDate, formatRawReported } from './formatters.js';

/**
 * Computes approximate days between the end of an Indian financial year (March 31)
 * and the filing date, used to spot delayed compliance submissions (e.g. COVID extensions).
 */
function daysAfterFinancialYearEnd(startYear, filedIso) {
  if (!startYear || !filedIso) return null;
  const fyEnd = Date.UTC(startYear + 1, 2, 31); // March 31 of end year
  const [y, m, d] = filedIso.split('-').map(Number);
  const filedMs = Date.UTC(y, m - 1, d);
  return Math.round((filedMs - fyEnd) / (1000 * 60 * 60 * 24));
}

/**
 * Extracts prefix + numeric sequence from IDs like "S1190" so we can cross-check
 * whether a suspect filing's ID sequence contradicts its date.
 */
function parseSequenceId(id) {
  const match = /^([A-Za-z]+)(\d+)$/.exec(id || '');
  if (!match) return null;
  return { prefix: match[1], num: Number(match[2]) };
}

/**
 * Builds the Accounts financial time series, resolving revisions, inserting missing years,
 * flagging delayed submissions, and detecting suspected unit-mislabeling errors (e.g. crores entered as lakhs).
 */
function analyzeFinancialYears(filings, applyUnitFix) {
  const accountsFilings = filings.filter((f) => f.formKey === 'accounts' && f.financialYear);
  const annualReturns = filings.filter((f) => f.formKey === 'annual return' && f.financialYear);

  const issues = [];
  const accountsByFy = new Map();
  const annualReturnByFy = new Map();

  accountsFilings.forEach((f) => {
    if (!accountsByFy.has(f.financialYear)) accountsByFy.set(f.financialYear, []);
    accountsByFy.get(f.financialYear).push(f);
  });

  annualReturns.forEach((f) => {
    annualReturnByFy.set(f.financialYear, f);
  });

  if (accountsByFy.size === 0) {
    return {
      series: [],
      validYears: [],
      missingYears: [],
      issues,
      missingAnnualReturnYears: [],
    };
  }

  // Determine the continuous range of financial years from earliest to latest Accounts filing
  const startYears = [...accountsByFy.keys()]
    .map((fy) => parseFinancialYear(fy)?.startYear)
    .filter((y) => typeof y === 'number');
  const minYear = Math.min(...startYears);
  const maxYear = Math.max(...startYears);

  const rawSeries = [];
  const missingYears = [];
  const missingAnnualReturnYears = [];
  const lateFilings = [];
  const mixedUnitsUsed = new Set();

  for (let y = minYear; y <= maxYear; y += 1) {
    const fyLabel = `${y}-${String((y + 1) % 100).padStart(2, '0')}`;
    const entries = accountsByFy.get(fyLabel) || [];
    const annualReturn = annualReturnByFy.get(fyLabel) || null;

    if (!annualReturn) {
      missingAnnualReturnYears.push(fyLabel);
    }

    if (entries.length === 0) {
      missingYears.push(fyLabel);
      rawSeries.push({
        financialYear: fyLabel,
        startYear: y,
        isMissing: true,
        annualReturn,
        shareholders: annualReturn?.shareholders ?? null,
      });
      continue;
    }

    // Sort multiple entries for the same FY chronologically, preferring explicit "Revised" notes last
    const sorted = [...entries].sort((a, b) => {
      if (a.filed !== b.filed) return a.filed.localeCompare(b.filed);
      const aRev = (a.note || '').toLowerCase().includes('revised') ? 1 : 0;
      const bRev = (b.note || '').toLowerCase().includes('revised') ? 1 : 0;
      return aRev - bRev;
    });

    const active = sorted[sorted.length - 1];
    const superseded = sorted.slice(0, -1);

    if (active.unit) {
      mixedUnitsUsed.add(active.unit.toLowerCase());
    }
    superseded.forEach((s) => {
      if (s.unit) mixedUnitsUsed.add(s.unit.toLowerCase());
    });

    // Record revision audit issue when a year had superseded Accounts filings
    if (superseded.length > 0) {
      const orig = superseded[superseded.length - 1];
      const revDelta = Number((active.revenueLakhs - orig.revenueLakhs).toFixed(2));
      const profDelta = Number((active.profitLakhs - orig.profitLakhs).toFixed(2));
      issues.push({
        id: `issue-revision-${fyLabel}`,
        type: 'revision',
        severity: 'warning',
        title: `Revised accounts superseded original FY ${fyLabel} filing`,
        affectedIds: [...superseded.map((s) => s.id), active.id],
        whatWeFound: `${orig.id} (${formatDisplayDate(orig.filed)}) reported ${formatRawReported(
          orig.rawRevenue,
          orig.unit
        )} revenue and ${formatRawReported(orig.rawProfit, orig.unit)} profit. ${
          active.id
        } (${formatDisplayDate(active.filed)}${
          active.note ? `, note: "${active.note}"` : ''
        }) revised this to ${formatRawReported(
          active.rawRevenue,
          active.unit
        )} revenue (${revDelta >= 0 ? '+' : ''}${revDelta} L) and ${formatRawReported(
          active.rawProfit,
          active.unit
        )} profit (${profDelta >= 0 ? '+' : ''}${profDelta} L).`,
        howHandled: `Used the revised ${active.id} figures for charts and totals while keeping ${orig.id} visible in the filing history and revision trail.`,
      });
    }

    // Spot notably delayed Accounts filings (> 275 days / ~9 months after March 31 FY close)
    const daysAfterClose = daysAfterFinancialYearEnd(y, active.filed);
    const isLateFiling = typeof daysAfterClose === 'number' && daysAfterClose > 275;
    if (isLateFiling) {
      lateFilings.push({
        id: active.id,
        fy: fyLabel,
        filed: active.filed,
        daysAfterClose,
      });
    }

    rawSeries.push({
      financialYear: fyLabel,
      startYear: y,
      isMissing: false,
      activeFiling: active,
      supersededFilings: superseded,
      isRevised: superseded.length > 0 || (active.note || '').toLowerCase().includes('revised'),
      isLateFiling,
      daysAfterClose,
      reportedRevenueLakhs: active.revenueLakhs,
      reportedProfitLakhs: active.profitLakhs,
      annualReturn,
      shareholders: annualReturn?.shareholders ?? null,
    });
  }

  // Flag missing Accounts financial years
  if (missingYears.length > 0) {
    issues.push({
      id: 'issue-missing-accounts',
      type: 'missing_accounts',
      severity: 'warning',
      title: `Missing Accounts filing for FY ${missingYears.join(', ')}`,
      affectedIds: missingYears,
      whatWeFound: `No Accounts filing was recorded for ${missingYears.join(
        ', '
      )}, creating a gap between continuous reporting years.`,
      howHandled:
        'Reserved an explicit "No Filing" gap slot on the financial chart and timeline rather than connecting adjacent years as if no time elapsed or inventing estimated numbers.',
    });
  }

  // Flag mixed currency units across Accounts filings
  if (mixedUnitsUsed.size > 1) {
    issues.push({
      id: 'issue-mixed-units',
      type: 'mixed_units',
      severity: 'info',
      title: `Mixed currency units (${[...mixedUnitsUsed].join(', ')}) standardized`,
      affectedIds: accountsFilings.map((f) => f.id),
      whatWeFound: `Accounts filings switched reporting units across years (${[
        ...mixedUnitsUsed,
      ].join(' → ')}). Plotting raw numbers directly would falsely show massive drops when switching from rupees to lakhs or lakhs to crores.`,
      howHandled:
        'Converted all rupee, lakh, and crore values into a single canonical INR scale with a global Lakhs / Crores / Auto switcher.',
    });
  }

  // Flag delayed Accounts filings
  if (lateFilings.length > 0) {
    issues.push({
      id: 'issue-late-filings',
      type: 'late_filing',
      severity: 'info',
      title: `Delayed Accounts filing detected (${lateFilings.map((l) => `FY ${l.fy}`).join(', ')})`,
      affectedIds: lateFilings.map((l) => l.id),
      whatWeFound: lateFilings
        .map(
          (l) =>
            `${l.id} for FY ${l.fy} was filed on ${formatDisplayDate(l.filed)} (${
              l.daysAfterClose
            } days after March 31 FY close, vs typical Oct–Nov filings).`
        )
        .join(' '),
      howHandled:
        'Tagged the filing with a delayed-submission indicator while keeping it grouped under its true financial year rather than its filing calendar year.',
    });
  }

  // Detect suspected unit mislabeling (e.g., S1239 reported in "lakhs" as 8.91 when neighbors are 638 L and 1,124.6 L)
  const validRows = rawSeries.filter((item) => !item.isMissing);
  for (let i = 0; i < validRows.length; i += 1) {
    const curr = validRows[i];
    const prev = i > 0 ? validRows[i - 1] : null;
    const next = i < validRows.length - 1 ? validRows[i + 1] : null;

    if (
      curr.activeFiling.normalizedUnit === 'lakhs' &&
      curr.reportedRevenueLakhs > 0 &&
      prev &&
      prev.reportedRevenueLakhs > 0
    ) {
      const scaledRev = Number((curr.reportedRevenueLakhs * 100).toFixed(2));
      const scaledProf = Number((curr.reportedProfitLakhs * 100).toFixed(2));
      const dropRatio = curr.reportedRevenueLakhs / prev.reportedRevenueLakhs;
      const scaledRatioPrev = scaledRev / prev.reportedRevenueLakhs;

      let matchesTrajectory = false;
      let reboundPct = null;

      if (next && next.reportedRevenueLakhs > 0) {
        const reboundRatio = next.reportedRevenueLakhs / curr.reportedRevenueLakhs;
        const scaledRatioNext = next.reportedRevenueLakhs / scaledRev;
        reboundPct = (reboundRatio - 1) * 100;
        // Literal value collapses (>80% drop then >400% jump) while 100x bridges both neighbors smoothly
        if (
          dropRatio < 0.2 &&
          reboundRatio > 5 &&
          scaledRatioPrev >= 0.4 &&
          scaledRatioPrev <= 2.5 &&
          scaledRatioNext >= 0.4 &&
          scaledRatioNext <= 2.5
        ) {
          matchesTrajectory = true;
        }
      } else if (
        prev.activeFiling.normalizedUnit === 'crores' &&
        dropRatio < 0.1 &&
        scaledRatioPrev >= 0.5 &&
        scaledRatioPrev <= 2.0
      ) {
        matchesTrajectory = true;
      }

      if (matchesTrajectory) {
        const literalDropPct = (dropRatio - 1) * 100;
        const currMargin = (curr.reportedProfitLakhs / curr.reportedRevenueLakhs) * 100;
        const prevMargin = (prev.reportedProfitLakhs / prev.reportedRevenueLakhs) * 100;

        curr.suspectedUnitError = {
          reportedUnit: curr.activeFiling.unit,
          likelyUnit: 'crores',
          scaleMultiplier: 100,
          correctedRevenueLakhs: scaledRev,
          correctedProfitLakhs: scaledProf,
          literalDropPct,
          reboundPct,
          marginPct: currMargin,
          prevMarginPct: prevMargin,
        };

        issues.push({
          id: `issue-unit-typo-${curr.financialYear}`,
          type: 'unit_error',
          severity: 'critical',
          title: `Probable unit error in FY ${curr.financialYear} (${curr.activeFiling.id}: lakhs vs crores)`,
          affectedIds: [curr.activeFiling.id],
          whatWeFound: `${curr.activeFiling.id} reported revenue as ${curr.activeFiling.rawRevenue} and profit as ${curr.activeFiling.rawProfit} with unit "lakhs" (₹${curr.activeFiling.rawRevenue} L). Taken literally, revenue collapses ${Math.abs(
            literalDropPct
          ).toFixed(1)}% from ${formatCurrencyINR(
            prev.reportedRevenueLakhs * 100000,
            'auto'
          )}${
            reboundPct !== null
              ? ` and then jumps +${Math.round(reboundPct).toLocaleString('en-IN')}% the next year`
              : ''
          }. Yet its net margin (${currMargin.toFixed(1)}%) matches prior year (${prevMargin.toFixed(
            1
          )}%), and interpreting those exact digits in crores gives ${formatCurrencyINR(
            scaledRev * 100000,
            'auto'
          )} revenue and ${formatCurrencyINR(scaledProf * 100000, 'auto')} profit.`,
          howHandled:
            'Flagged as a suspected crores-entered-as-lakhs typo. By default, the chart highlights this bar in amber striping with the 100× crores correction active, and provides a 1-click toggle to inspect the literal reported figures.',
        });
      }
    }
  }

  // Flag missing Annual Returns if any exist across the company's active Accounts span
  if (missingAnnualReturnYears.length > 0 && annualReturns.length > 0) {
    issues.push({
      id: 'issue-missing-annual-returns',
      type: 'missing_annual_return',
      severity: 'info',
      title: `Annual return missing for ${missingAnnualReturnYears.length} of ${rawSeries.length} financial years`,
      affectedIds: missingAnnualReturnYears,
      whatWeFound: `Annual return filings are present for ${annualReturns
        .map((a) => `FY ${a.financialYear}`)
        .join(', ')}, but absent for ${missingAnnualReturnYears
        .map((y) => `FY ${y}`)
        .join(', ')}.`,
      howHandled:
        'Tracked known shareholder checkpoints only where verified by an Annual return and marked intermediate years as unverified rather than guessing ownership changes.',
    });
  }

  // Resolve active numbers (respecting applyUnitFix) and compute margins + YoY growth
  let prevValid = null;
  const enrichedSeries = rawSeries.map((entry) => {
    if (entry.isMissing) {
      return entry;
    }

    const useFix = Boolean(entry.suspectedUnitError && applyUnitFix);
    const revenueLakhs = useFix
      ? entry.suspectedUnitError.correctedRevenueLakhs
      : entry.reportedRevenueLakhs;
    const profitLakhs = useFix
      ? entry.suspectedUnitError.correctedProfitLakhs
      : entry.reportedProfitLakhs;

    const profitMarginPct =
      revenueLakhs !== 0 ? Number(((profitLakhs / revenueLakhs) * 100).toFixed(1)) : null;

    let revenueGrowthPct = null;
    let growthLabel = null;
    if (prevValid && prevValid.revenueLakhs > 0) {
      revenueGrowthPct = Number(
        (((revenueLakhs - prevValid.revenueLakhs) / prevValid.revenueLakhs) * 100).toFixed(1)
      );
      const yearGap = entry.startYear - prevValid.startYear;
      growthLabel = yearGap === 1 ? 'YoY' : `vs FY ${prevValid.financialYear} (${yearGap}-yr)`;
    }

    const finalized = {
      ...entry,
      revenueLakhs,
      profitLakhs,
      usingInferredUnitFix: useFix,
      profitMarginPct,
      revenueGrowthPct,
      growthLabel,
    };

    prevValid = finalized;
    return finalized;
  });

  return {
    series: enrichedSeries,
    validYears: enrichedSeries.filter((s) => !s.isMissing),
    missingYears,
    missingAnnualReturnYears,
    issues,
  };
}

/**
 * Reconstructs board of directors, shareholder checkpoints, and equity capital raises.
 */
function analyzeGovernanceAndCapital(filings) {
  const directorsMap = new Map();
  let incorporation = null;
  const shareAllotments = [];
  const shareholderHistory = [];
  let totalCapitalInr = 0;
  let totalSharesAllotted = 0;
  let totalRaisedInr = 0;

  filings.forEach((f) => {
    if (f.formKey === 'incorporation') {
      incorporation = f;
      if (typeof f.capitalInr === 'number') {
        totalCapitalInr += f.capitalInr;
      }
      (f.directors || []).forEach((dirName) => {
        directorsMap.set(dirName, {
          name: dirName,
          joined: f.filed,
          left: null,
          status: 'active',
          role: 'Founding Director',
          events: [`Appointed at incorporation (${formatDisplayDate(f.filed)})`],
        });
      });
    } else if (f.formKey === 'director joined' && f.name) {
      const existing = directorsMap.get(f.name);
      if (existing) {
        existing.status = 'active';
        existing.left = null;
        existing.events.push(`Re-appointed (${formatDisplayDate(f.filed)})`);
      } else {
        directorsMap.set(f.name, {
          name: f.name,
          joined: f.filed,
          left: null,
          status: 'active',
          role: 'Director',
          events: [`Joined board (${formatDisplayDate(f.filed)})`],
        });
      }
    } else if (f.formKey === 'director left' && f.name) {
      const existing = directorsMap.get(f.name);
      if (existing) {
        existing.status = 'resigned';
        existing.left = f.filed;
        existing.events.push(`Stepped down (${formatDisplayDate(f.filed)})`);
      } else {
        directorsMap.set(f.name, {
          name: f.name,
          joined: null,
          left: f.filed,
          status: 'resigned',
          role: 'Former Director',
          events: [`Stepped down (${formatDisplayDate(f.filed)})`],
        });
      }
    } else if (f.formKey === 'share allotment') {
      shareAllotments.push(f);
      if (typeof f.shares === 'number') totalSharesAllotted += f.shares;
      if (typeof f.raisedInr === 'number') totalRaisedInr += f.raisedInr;
    } else if (f.formKey === 'annual return' && typeof f.shareholders === 'number') {
      shareholderHistory.push({
        id: f.id,
        financialYear: f.financialYear,
        filed: f.filed,
        shareholders: f.shareholders,
      });
    }
  });

  const directors = [...directorsMap.values()];
  const activeDirectors = directors.filter((d) => d.status === 'active');

  return {
    incorporation,
    directors,
    activeDirectors,
    shareAllotments,
    shareholderHistory,
    latestShareholders:
      shareholderHistory.length > 0
        ? shareholderHistory[shareholderHistory.length - 1].shareholders
        : null,
    initialCapitalInr: incorporation?.capitalInr ?? null,
    totalRaisedInr,
    totalSharesAllotted,
    totalEquityFundingInr: totalCapitalInr + totalRaisedInr,
  };
}

/**
 * Pairs Loan registered & Loan repaid filings and detects chronological paradoxes
 * (such as repayment recorded before loan registration).
 */
function analyzeLoans(chronologicalFilings, originalOrderFilings) {
  const loanEvents = chronologicalFilings.filter(
    (f) => f.formKey === 'loan registered' || f.formKey === 'loan repaid'
  );
  const issues = [];
  const loansByLender = new Map();

  loanEvents.forEach((f) => {
    const lenderKey = (f.lender || 'Unnamed Lender').toLowerCase();
    if (!loansByLender.has(lenderKey)) {
      loansByLender.set(lenderKey, {
        lender: f.lender || 'Unnamed Lender',
        registered: [],
        repaid: [],
      });
    }
    const bucket = loansByLender.get(lenderKey);
    if (f.formKey === 'loan registered') bucket.registered.push(f);
    else bucket.repaid.push(f);
  });

  const loanRecords = [];

  loansByLender.forEach((bucket) => {
    const count = Math.max(bucket.registered.length, bucket.repaid.length);
    for (let i = 0; i < count; i += 1) {
      const reg = bucket.registered[i] || null;
      const rep = bucket.repaid[i] || null;

      let status = 'active';
      let paradoxNote = null;
      let idClue = null;

      if (reg && rep) {
        if (rep.filed < reg.filed) {
          status = 'paradox';

          // Check original-array neighbors & sequence ID to help explain the likely typo
          const repPos = originalOrderFilings.findIndex((o) => o.id === rep.id);
          const prevOriginal = repPos > 0 ? originalOrderFilings[repPos - 1] : null;
          const nextOriginal =
            repPos >= 0 && repPos < originalOrderFilings.length - 1
              ? originalOrderFilings[repPos + 1]
              : null;

          const repSeq = parseSequenceId(rep.id);
          const prevSeq = parseSequenceId(prevOriginal?.id);
          const nextSeq = parseSequenceId(nextOriginal?.id);

          if (
            repSeq &&
            prevSeq &&
            nextSeq &&
            repSeq.prefix === prevSeq.prefix &&
            repSeq.prefix === nextSeq.prefix &&
            prevSeq.num < repSeq.num &&
            repSeq.num < nextSeq.num
          ) {
            idClue = `Filing ID ${rep.id} sits sequentially between ${prevOriginal.id} (${formatDisplayDate(
              prevOriginal.filed
            )}) and ${nextOriginal.id} (${formatDisplayDate(
              nextOriginal.filed
            )}), suggesting the repayment year may have been mistyped (e.g., 2023 instead of 2019).`;
          }

          paradoxNote = `${rep.id} shows the ${formatCurrencyINR(
            rep.amountInr ?? reg.amountInr,
            'auto'
          )} loan to ${bucket.lender} repaid on ${formatDisplayDate(
            rep.filed
          )}, which is before it was registered (${reg.id} on ${formatDisplayDate(reg.filed)}).`;

          issues.push({
            id: `issue-loan-paradox-${rep.id}`,
            type: 'loan_paradox',
            severity: 'critical',
            title: `Impossible loan timeline: repaid before registered (${rep.id} vs ${reg.id})`,
            affectedIds: [reg.id, rep.id],
            whatWeFound: `${paradoxNote}${idClue ? ` ${idClue}` : ''}`,
            howHandled:
              'Preserved both dates truthfully without silently altering the year, flagged the loan status as "Disputed Timeline", and surfaced the filing ID sequence clue for audit review.',
          });
        } else {
          status = 'repaid';
        }
      } else if (rep && !reg) {
        status = 'paradox';
        paradoxNote = `${rep.id} records a loan repayment to ${bucket.lender} on ${formatDisplayDate(
          rep.filed
        )}, but no prior loan registration exists.`;
        issues.push({
          id: `issue-loan-unmatched-${rep.id}`,
          type: 'loan_paradox',
          severity: 'warning',
          title: `Loan repayment recorded without prior loan registration (${rep.id})`,
          affectedIds: [rep.id],
          whatWeFound: paradoxNote,
          howHandled: 'Highlighted the unmatched repayment event in the debt tracker and audit log.',
        });
      }

      loanRecords.push({
        lender: bucket.lender,
        amountInr: reg?.amountInr ?? rep?.amountInr ?? null,
        registered: reg,
        repaid: rep,
        status,
        paradoxNote,
        idClue,
      });
    }
  });

  const totalBorrowedInr = loanRecords.reduce((acc, l) => acc + (l.amountInr || 0), 0);

  return {
    loanRecords,
    totalBorrowedInr,
    issues,
  };
}

/**
 * Groups filings and financial summaries into coherent Year-by-Year Story Chapters
 * so a business owner can read the company's evolution one financial year at a time.
 */
function buildYearChapters(filings, financialSeries, loanAnalysis) {
  const paradoxIds = new Set();
  loanAnalysis.loanRecords.forEach((l) => {
    if (l.status === 'paradox' && l.repaid) {
      paradoxIds.add(l.repaid.id);
    }
  });

  const chaptersMap = new Map();

  const ensureChapter = (fyLabel, startYear) => {
    if (!chaptersMap.has(fyLabel)) {
      chaptersMap.set(fyLabel, {
        financialYear: fyLabel,
        startYear,
        financial: null,
        events: [],
        warnings: [],
      });
    }
    return chaptersMap.get(fyLabel);
  };

  financialSeries.forEach((fin) => {
    const ch = ensureChapter(fin.financialYear, fin.startYear);
    ch.financial = fin;
    if (fin.isMissing) {
      ch.warnings.push('No Accounts filing found for this financial year.');
    }
    if (fin.isRevised) {
      ch.warnings.push('Accounts were revised after initial submission.');
    }
    if (fin.isLateFiling) {
      ch.warnings.push(`Accounts filed late (${fin.daysAfterClose} days after FY end).`);
    }
    if (fin.suspectedUnitError) {
      ch.warnings.push(
        `Suspected unit entry error: reported as ${fin.activeFiling.rawRevenue} lakhs (likely crores).`
      );
    }
  });

  filings.forEach((f) => {
    const ch = ensureChapter(f.chapterFy, f.chapterStartYear);
    const isParadox = paradoxIds.has(f.id);
    ch.events.push({
      ...f,
      isParadox,
    });
    if (isParadox) {
      ch.warnings.push(
        `Filing ${f.id} (${f.form} on ${formatDisplayDate(f.filed)}) conflicts with later registration date.`
      );
    }
  });

  return [...chaptersMap.values()].sort((a, b) => a.startYear - b.startYear);
}

/**
 * Generates a dynamic, plain-English 1-minute summary paragraph tailored to the parsed company.
 */
function buildExecutiveNarrative({ company, financialSeries, governance, loanAnalysis, issues }) {
  const valid = financialSeries.filter((s) => !s.isMissing);
  const first = valid[0] || null;
  const latest = valid[valid.length - 1] || null;
  const peakRevenueYear = valid.reduce(
    (best, cur) => (!best || cur.revenueLakhs > best.revenueLakhs ? cur : best),
    null
  );
  const lossYears = valid.filter((v) => v.profitLakhs < 0);

  const parts = [];

  if (governance.incorporation) {
    const dirList = governance.incorporation.directors?.length
      ? ` by ${governance.incorporation.directors.join(' and ')}`
      : '';
    const capText = governance.initialCapitalInr
      ? ` with ${formatCurrencyINR(governance.initialCapitalInr, 'auto')} initial capital`
      : '';
    parts.push(
      `Incorporated on ${formatDisplayDate(governance.incorporation.filed)}${dirList}${capText}, ${company}`
    );
  } else {
    parts.push(company);
  }

  if (first && latest && valid.length >= 2) {
    const multiple =
      first.revenueLakhs > 0 ? (latest.revenueLakhs / first.revenueLakhs).toFixed(1) : null;
    const growthClause =
      multiple && Number(multiple) >= 2 ? ` (${multiple}× growth)` : '';
    parts[0] += ` grew revenue from ${formatCurrencyINR(
      first.revenueLakhs * 100000,
      'auto'
    )} in FY ${first.financialYear} to ${formatCurrencyINR(
      latest.revenueLakhs * 100000,
      'auto'
    )} in FY ${latest.financialYear}${growthClause}.`;
  } else if (latest) {
    parts[0] += ` recorded ${formatCurrencyINR(
      latest.revenueLakhs * 100000,
      'auto'
    )} revenue and ${formatCurrencyINR(latest.profitLakhs * 100000, 'auto')} net profit in FY ${
      latest.financialYear
    }.`;
  } else {
    parts[0] += ` has ${governance.totalEquityFundingInr > 0 ? formatCurrencyINR(governance.totalEquityFundingInr, 'auto') + ' in capital events recorded' : 'corporate filings on record'}, with no audited Accounts filings included yet.`;
  }

  if (lossYears.length > 0 && latest && latest.profitLakhs > 0) {
    const lossLabels = lossYears.map((l) => `FY ${l.financialYear}`).join(' and ');
    parts.push(
      `Despite losses in ${lossLabels}, the business recovered to achieve ${formatCurrencyINR(
        latest.profitLakhs * 100000,
        'auto'
      )} net profit (${latest.profitMarginPct}% margin) in FY ${latest.financialYear}.`
    );
  } else if (peakRevenueYear && latest && peakRevenueYear.financialYear !== latest.financialYear) {
    parts.push(
      `Peak revenue reached ${formatCurrencyINR(
        peakRevenueYear.revenueLakhs * 100000,
        'auto'
      )} in FY ${peakRevenueYear.financialYear}.`
    );
  }

  const milestones = [];
  if (governance.totalRaisedInr > 0) {
    milestones.push(
      `${formatCurrencyINR(governance.totalRaisedInr, 'auto')} raised via share allotments`
    );
  }
  if (loanAnalysis.totalBorrowedInr > 0) {
    const hasParadox = loanAnalysis.loanRecords.some((l) => l.status === 'paradox');
    milestones.push(
      `${formatCurrencyINR(loanAnalysis.totalBorrowedInr, 'auto')} bank loan${
        hasParadox ? ' (repayment date disputed)' : ''
      }`
    );
  }
  if (issues.length > 0) {
    milestones.push(`${issues.length} filing data issue${issues.length > 1 ? 's' : ''} automatically flagged`);
  }

  if (milestones.length > 0) {
    parts.push(`Key highlights: ${milestones.join('; ')}.`);
  }

  return parts.join(' ');
}

/**
 * Main entry point consumed by the React application and unit tests.
 */
export function analyzeCompanyFilings(rawInput, options = {}) {
  const { applyUnitFix = true } = options;
  const parsed = parseAndCleanInput(rawInput);

  if (parsed.status !== 'ok') {
    return parsed;
  }

  const { filings, originalOrderFilings, parserIssues, company, note } = parsed;

  const financials = analyzeFinancialYears(filings, applyUnitFix);
  const governance = analyzeGovernanceAndCapital(filings);
  const loanAnalysis = analyzeLoans(filings, originalOrderFilings);

  const allIssues = [...loanAnalysis.issues, ...financials.issues, ...parserIssues];

  // Sort issues by severity: critical -> warning -> info
  const severityOrder = { critical: 0, warning: 1, info: 2 };
  allIssues.sort((a, b) => (severityOrder[a.severity] ?? 9) - (severityOrder[b.severity] ?? 9));

  const chapters = buildYearChapters(filings, financials.series, loanAnalysis);

  const validYears = financials.validYears;
  const firstYear = validYears[0] || null;
  const latestYear = validYears[validYears.length - 1] || null;
  const hasSuspectedUnitError = financials.series.some((s) => Boolean(s.suspectedUnitError));

  const narrative = buildExecutiveNarrative({
    company,
    financialSeries: financials.series,
    governance,
    loanAnalysis,
    issues: allIssues,
  });

  return {
    status: 'ok',
    company,
    note,
    rawCount: parsed.rawCount,
    cleanedCount: parsed.cleanedCount,
    duplicateCount: parsed.duplicateCount,
    rejectedCount: parsed.rejectedRows.length,
    filings,
    financialSeries: financials.series,
    validYears,
    missingYears: financials.missingYears,
    missingAnnualReturnYears: financials.missingAnnualReturnYears,
    hasSuspectedUnitError,
    applyUnitFix,
    governance,
    loanAnalysis,
    chapters,
    issues: allIssues,
    narrative,
    kpis: {
      firstYear,
      latestYear,
      yearsSpanCount: financials.series.length,
      activeDirectorsCount: governance.activeDirectors.length,
      latestShareholders: governance.latestShareholders,
      totalEquityFundingInr: governance.totalEquityFundingInr,
      totalBorrowedInr: loanAnalysis.totalBorrowedInr,
      issueCount: allIssues.length,
      criticalIssueCount: allIssues.filter((i) => i.severity === 'critical').length,
    },
  };
}
