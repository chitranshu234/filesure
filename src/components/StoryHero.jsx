import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  Calendar,
  Landmark,
  ShieldAlert,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  formatCurrencyINR,
  formatDisplayDate,
  formatFromLakhs,
  formatPercent,
} from '../utils/formatters.js';

/**
 * Executive 1-minute summary section at the top of the page.
 * Shows company identity, plain-English story narrative, and 4 key financial/audit KPI cards.
 */
export default function StoryHero({ analysis, unitMode, onJumpToHygiene }) {
  const { company, note, kpis, governance, loanAnalysis, narrative, cleanedCount, duplicateCount } =
    analysis;

  const { firstYear, latestYear } = kpis;
  const hasFinancials = Boolean(latestYear);

  // Compute multi-year revenue expansion multiple when starting revenue > 0
  const expansionMultiple =
    firstYear && latestYear && firstYear !== latestYear && firstYear.revenueLakhs > 0
      ? (latestYear.revenueLakhs / firstYear.revenueLakhs).toFixed(1)
      : null;

  const hasDisputedLoan = loanAnalysis.loanRecords.some((l) => l.status === 'paradox');

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7">
      {/* Top badges row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
            Verified Summary
          </span>
          {note && (
            <span className="inline-flex max-w-full items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 break-words">
              {note}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onJumpToHygiene}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
            kpis.criticalIssueCount > 0
              ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
          }`}
        >
          <ShieldAlert className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
          <span>
            {kpis.issueCount} Data {kpis.issueCount === 1 ? 'Issue' : 'Issues'} Found &amp; Handled
          </span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Company name and quick governance chips */}
      <div className="mt-4">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl break-words">
          {company}
        </h1>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600 sm:text-sm">
          {governance.incorporation && (
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-slate-400" aria-hidden="true" />
              Incorporated{' '}
              <strong className="font-semibold text-slate-800">
                {formatDisplayDate(governance.incorporation.filed)}
              </strong>
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-4 w-4 text-slate-400" aria-hidden="true" />
            <strong className="font-semibold text-slate-800">
              {kpis.activeDirectorsCount}
            </strong>{' '}
            active {kpis.activeDirectorsCount === 1 ? 'director' : 'directors'}
            {kpis.latestShareholders !== null && (
              <span> · {kpis.latestShareholders} shareholders</span>
            )}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Building2 className="h-4 w-4 text-slate-400" aria-hidden="true" />
            <strong className="font-semibold text-slate-800">{cleanedCount}</strong> unique filings
            {duplicateCount > 0 && (
              <span className="text-amber-700"> ({duplicateCount} duplicate merged)</span>
            )}
          </span>
        </div>
      </div>

      {/* 1-Minute Plain-English Narrative */}
      <div className="mt-5 rounded-xl border border-slate-200/80 border-l-4 border-l-blue-700 bg-slate-50/80 p-4 sm:p-5">
        <p className="text-xs font-bold tracking-wider text-blue-900 uppercase">
          The Story in 60 Seconds
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-800 sm:text-[15px] break-words">
          {narrative}
        </p>
      </div>

      {/* 4 Key KPI Cards */}
      <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: Latest Revenue */}
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>
              {hasFinancials ? `Revenue (FY ${latestYear.financialYear})` : 'Revenue'}
            </span>
            <TrendingUp className="h-4 w-4 text-blue-700" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 tabular-nums">
            {hasFinancials ? formatFromLakhs(latestYear.revenueLakhs, unitMode) : 'No Accounts'}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
            {hasFinancials && latestYear.revenueGrowthPct !== null ? (
              <span
                className={`inline-flex items-center rounded-md px-1.5 py-0.5 font-semibold tabular-nums ${
                  latestYear.revenueGrowthPct >= 0
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                {formatPercent(latestYear.revenueGrowthPct, { showPlus: true })} {latestYear.growthLabel}
              </span>
            ) : (
              <span className="text-slate-500">No prior comparison year</span>
            )}
            {expansionMultiple && Number(expansionMultiple) >= 1.5 && (
              <span className="text-slate-500">· {expansionMultiple}× since FY {firstYear.financialYear}</span>
            )}
          </div>
        </div>

        {/* Card 2: Latest Profit & Margin */}
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>
              {hasFinancials ? `Net Profit (FY ${latestYear.financialYear})` : 'Net Profit'}
            </span>
            <span
              className={`rounded px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                hasFinancials && latestYear.profitLakhs >= 0
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-rose-50 text-rose-700'
              }`}
            >
              {hasFinancials && latestYear.profitMarginPct !== null
                ? `${latestYear.profitMarginPct}% margin`
                : 'N/A'}
            </span>
          </div>
          <p
            className={`mt-2 text-2xl font-extrabold tracking-tight tabular-nums ${
              hasFinancials && latestYear.profitLakhs < 0 ? 'text-rose-700' : 'text-slate-950'
            }`}
          >
            {hasFinancials ? formatFromLakhs(latestYear.profitLakhs, unitMode) : 'No Accounts'}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {hasFinancials
              ? firstYear && firstYear.profitLakhs < 0 && latestYear.profitLakhs > 0
                ? `Swung from loss in FY ${firstYear.financialYear}`
                : `Tracked across ${analysis.validYears.length} reported FYs`
              : 'Waiting for audited financial statements'}
          </p>
        </div>

        {/* Card 3: Capital & Debt */}
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Equity &amp; Debt Events</span>
            <Landmark className="h-4 w-4 text-slate-500" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 tabular-nums">
            {kpis.totalEquityFundingInr > 0
              ? formatCurrencyINR(kpis.totalEquityFundingInr, unitMode)
              : '—'}
          </p>
          <div className="mt-1.5 text-xs text-slate-600">
            {kpis.totalBorrowedInr > 0 ? (
              <span className="inline-flex flex-wrap items-center gap-1">
                <span>+ {formatCurrencyINR(kpis.totalBorrowedInr, unitMode)} loan</span>
                {hasDisputedLoan && (
                  <span className="rounded bg-rose-50 px-1.5 py-0.5 font-semibold text-rose-700">
                    Date paradox
                  </span>
                )}
              </span>
            ) : (
              <span>Paid-up + share allotments</span>
            )}
          </div>
        </div>

        {/* Card 4: Data Hygiene Audit */}
        <button
          type="button"
          onClick={onJumpToHygiene}
          className="group rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-amber-300 hover:bg-amber-50/30 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Hidden Data Issues</span>
            <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 tabular-nums">
            {kpis.issueCount} {kpis.issueCount === 1 ? 'Flag' : 'Flags'}
          </p>
          <p className="mt-1.5 text-xs font-medium text-blue-800 group-hover:underline">
            {kpis.criticalIssueCount > 0
              ? `${kpis.criticalIssueCount} critical · View how each was handled →`
              : 'Inspect data audit trail →'}
          </p>
        </button>
      </div>
    </section>
  );
}
