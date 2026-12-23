import { useMemo, useState } from 'react';
import {
  AlertOctagon,
  ArrowRight,
  BarChart3,
  FileJson2,
  LayoutGrid,
  ListChecks,
  Sparkles,
} from 'lucide-react';
import {
  formatCurrencyINR,
  formatDisplayDate,
  formatFromLakhs,
  formatPercent,
  formatRawReported,
} from '../utils/formatters.js';
import { FileSureMark } from './TreasuryNav.jsx';
import FinancialChart from './FinancialChart.jsx';

const SERIES_COLORS = ['#0f3238', '#a8963f', '#a9a2ee'];

/**
 * Splits a company name into masked word spans so GSAP can animate each word upward,
 * coloring the final meaningful phrase in olive-gold (#8c7b33).
 */
function HeroHeadline({ company }) {
  const words = company.trim().split(/\s+/);
  const highlightStart = Math.max(0, words.length - 2);
  const isLongName = company.length > 44;

  return (
    <h1 className={`ttl-h1 ${isLongName ? 'ttl-h1-compact' : ''}`}>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`}>
          <span className="ttl-mask">
            <span className="ttl-hero-word">
              <span className={idx >= highlightStart ? 'ttl-gold' : undefined}>{word}</span>
            </span>
          </span>
          {idx < words.length - 1 ? ' ' : null}
        </span>
      ))}
    </h1>
  );
}

/**
 * Floating dark-teal card anchored beside the hero bezel.
 * Drifts independently on scroll to highlight critical data insights at first glance.
 */
function FloatingInsightCard({ title, badge, leftLabel, rightLabel, isAlert }) {
  return (
    <div className="ttl-flow">
      <div className="ttl-flow-top">
        <span>{title}</span>
        {badge && <em>{badge}</em>}
      </div>
      <div className="ttl-flow-row">
        <span className="ttl-flow-chip">
          <i />
          {leftLabel}
        </span>
        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#93aaa6]" aria-hidden="true" />
        <span className={`ttl-flow-chip ${isAlert ? 'ttl-flow-chip-bad' : 'ttl-flow-chip-b'}`}>
          <i />
          {rightLabel}
        </span>
      </div>
    </div>
  );
}

/**
 * Hero section featuring the rising headline, CTAs, perspective bezel product dashboard,
 * interactive internal tabs (Overview / Financials / Filings), and floating audit cards.
 */
export default function HeroDashboard({
  analysis,
  unitMode,
  applyUnitFix,
  onToggleUnitFix,
  selectedFy,
  onSelectFy,
  onOpenInspector,
  onNavigate,
}) {
  const [dashView, setDashView] = useState('overview'); // 'overview' | 'chart' | 'ledger'
  const [focusSlot, setFocusSlot] = useState('');
  const [tipIdx, setTipIdx] = useState(-1);

  const {
    company,
    note,
    kpis,
    governance,
    loanAnalysis,
    financialSeries,
    validYears,
    filings,
    cleanedCount,
    duplicateCount,
  } = analysis;

  const { firstYear, latestYear } = kpis;
  const hasFinancials = Boolean(latestYear);

  // Build compact SVG path for the Overview sparkline inside the bezel
  const sparkData = useMemo(() => {
    if (validYears.length < 2) return null;
    const width = 300;
    const height = 78;
    const pad = 6;
    const values = validYears.map((y) => y.revenueLakhs);
    const min = Math.min(0, ...values);
    const max = Math.max(1, ...values);
    const span = max - min || 1;
    const pts = values.map((v, i) => [
      (i / (values.length - 1)) * width,
      pad + (1 - (v - min) / span) * (height - pad * 2),
    ]);
    const line = pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
      .join('');
    const area = `${line}L${width} ${height}L0 ${height}Z`;
    return { line, area };
  }, [validYears]);

  // 3 proportional segments for the Cash / Capital Snapshot bar
  const breakdownItems = useMemo(() => {
    const revInr = latestYear ? Math.max(0, latestYear.revenueLakhs * 100000) : 0;
    const eqInr = Math.max(0, governance.totalEquityFundingInr || 0);
    const debtInr = Math.max(0, loanAnalysis.totalBorrowedInr || 0);
    const sum = revInr + eqInr + debtInr || 1;
    return [
      { label: 'Latest Revenue', valueInr: revInr, pct: Math.round((revInr / sum) * 100) },
      { label: 'Equity Capital', valueInr: eqInr, pct: Math.round((eqInr / sum) * 100) },
      { label: 'Loan Recorded', valueInr: debtInr, pct: Math.round((debtInr / sum) * 100) },
    ].filter((b) => b.valueInr > 0);
  }, [latestYear, governance.totalEquityFundingInr, loanAnalysis.totalBorrowedInr]);

  const suspectEntry = financialSeries.find((s) => Boolean(s.suspectedUnitError));
  const paradoxLoan = loanAnalysis.loanRecords.find((l) => l.status === 'paradox');

  const expansionMultiple =
    firstYear && latestYear && firstYear !== latestYear && firstYear.revenueLakhs > 0
      ? (latestYear.revenueLakhs / firstYear.revenueLakhs).toFixed(1)
      : null;

  const navTabs = [
    { id: 'overview', label: 'Overview', Icon: LayoutGrid },
    { id: 'chart', label: 'Revenue & Profit', Icon: BarChart3 },
    { id: 'ledger', label: `Filings (${cleanedCount})`, Icon: ListChecks },
  ];

  return (
    <section className="ttl-hero" data-sec="dashboard">
      <span className="ttl-hero-glow" aria-hidden="true" />
      <span className="ttl-hero-grid" aria-hidden="true" />

      {/* Centered Editorial Headline */}
      <div className="ttl-wrap ttl-hero-head">
        <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e2e0d6] bg-white px-3 py-1 text-[11.5px] font-medium text-[#10292d]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#2f7d57]" />
            Verified Corporate Dossier
          </span>
          {note && (
            <span className="rounded-full border border-[#e2e0d6] bg-white/70 px-3 py-1 text-[11.5px] text-[#66726f]">
              {note}
            </span>
          )}
        </div>

        <HeroHeadline company={company} />

        <p className="ttl-hero-text ttl-hero-fade">
          {hasFinancials
            ? `${cleanedCount} corporate filings distilled into a clear, verified company story${
                governance.incorporation
                  ? `—from incorporation in ${governance.incorporation.filed.slice(0, 4)}`
                  : ''
              } to ${formatFromLakhs(latestYear.revenueLakhs, unitMode)} revenue in FY ${
                latestYear.financialYear
              }.`
            : `${cleanedCount} corporate filings parsed and verified into a clean company story.`}
        </p>

        <div className="ttl-hero-ctas ttl-hero-fade">
          <a
            href="#data-hygiene"
            onClick={onNavigate('#data-hygiene')}
            className="ttl-btn ttl-btn-lilac"
          >
            {kpis.issueCount} Data {kpis.issueCount === 1 ? 'Issue' : 'Issues'} Found
          </a>
          <button type="button" onClick={onOpenInspector} className="ttl-btn ttl-btn-dark">
            <FileJson2 className="h-4 w-4" aria-hidden="true" />
            JSON &amp; Edge Cases
          </button>
        </div>
      </div>

      {/* Perspective Device Bezel with Working Interactive Product */}
      <div className="ttl-device-wrap">
        <div className="ttl-device">
          <div className="ttl-device-bezel">
            <div className="ttl-dash">
              {/* Left Sidebar inside Bezel */}
              <aside className="ttl-side">
                <div className="ttl-side-brand">
                  <FileSureMark size={18} />
                  <span>FileSure Dossier</span>
                </div>

                <div className="ttl-side-label">Story Views</div>
                {navTabs.map((tab) => {
                  const Icon = tab.Icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      className="ttl-side-item"
                      data-on={dashView === tab.id ? 'true' : undefined}
                      onClick={() => setDashView(tab.id)}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}

                <div className="ttl-side-label">Key Metrics</div>
                {[
                  {
                    id: 'rev',
                    name: 'Revenue',
                    val: hasFinancials ? formatFromLakhs(latestYear.revenueLakhs, unitMode) : '—',
                  },
                  {
                    id: 'prof',
                    name: 'Net Profit',
                    val: hasFinancials ? formatFromLakhs(latestYear.profitLakhs, unitMode) : '—',
                  },
                  {
                    id: 'eq',
                    name: 'Equity Raised',
                    val:
                      kpis.totalEquityFundingInr > 0
                        ? formatCurrencyINR(kpis.totalEquityFundingInr, unitMode)
                        : '—',
                  },
                ].map((item, i) => (
                  <button
                    key={item.id}
                    type="button"
                    className="ttl-side-acc"
                    data-on={dashView === 'overview' && focusSlot === item.id ? 'true' : undefined}
                    onClick={() => {
                      setDashView('overview');
                      setFocusSlot((prev) => (prev === item.id ? '' : item.id));
                    }}
                  >
                    <i style={{ background: SERIES_COLORS[i] }} />
                    <span>{item.name}</span>
                    <small>{item.val}</small>
                  </button>
                ))}

                <div className="mt-auto px-2 pt-3 text-[11px] text-[#66726f]">
                  {duplicateCount > 0
                    ? `${duplicateCount} duplicate merged`
                    : `${cleanedCount} verified records`}
                </div>
              </aside>

              {/* Main Workspace inside Bezel */}
              <div className="ttl-main">
                {/* Breadcrumb bar */}
                <div className="ttl-crumbs">
                  <span>MCA Records</span>
                  <span aria-hidden="true">/</span>
                  <b title={company}>{company}</b>
                  <span className="ttl-live">
                    <i /> Verified
                  </span>
                </div>

                {/* Mobile tab bar */}
                <div className="ttl-tabs-sm" role="tablist" aria-label="Dashboard views">
                  {navTabs.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={dashView === tab.id}
                      onClick={() => setDashView(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Active Bezel View */}
                {dashView === 'overview' && (
                  <div className="mt-4 flex flex-1 flex-col gap-4">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div>
                        <p className="ttl-k">
                          {hasFinancials
                            ? `Latest Revenue · FY ${latestYear.financialYear}`
                            : 'Company Status'}
                        </p>
                        <p className="mt-1 text-3xl font-normal tracking-tight text-[#10292d] tabular-nums sm:text-4xl">
                          {hasFinancials
                            ? formatFromLakhs(latestYear.revenueLakhs, unitMode)
                            : `${cleanedCount} Filings`}
                        </p>
                        {hasFinancials && (
                          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#66726f]">
                            {latestYear.revenueGrowthPct !== null && (
                              <span
                                className={`font-semibold tabular-nums ${
                                  latestYear.revenueGrowthPct >= 0
                                    ? 'text-[#2f7d57]'
                                    : 'text-[#b3412e]'
                                }`}
                              >
                                {formatPercent(latestYear.revenueGrowthPct, { showPlus: true })}{' '}
                                {latestYear.growthLabel}
                              </span>
                            )}
                            {expansionMultiple && Number(expansionMultiple) >= 1.5 && (
                              <span>
                                · {expansionMultiple}× since FY {firstYear.financialYear}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Mini Sparkline + Quick Unit-Fix Switch */}
                      <div className="flex flex-col items-start gap-2 sm:items-end">
                        {suspectEntry && (
                          <button
                            type="button"
                            onClick={onToggleUnitFix}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                              applyUnitFix
                                ? 'border-[#8c7b33]/40 bg-[#f5f4ee] text-[#10292d]'
                                : 'border-[#b3412e]/40 bg-[#b3412e]/10 text-[#b3412e]'
                            }`}
                          >
                            <Sparkles className="h-3 w-3 text-[#8c7b33]" aria-hidden="true" />
                            {applyUnitFix
                              ? `FY ${suspectEntry.financialYear} fixed to Cr (Click for literal)`
                              : `Showing literal ${formatRawReported(
                                  suspectEntry.activeFiling.rawRevenue,
                                  suspectEntry.activeFiling.unit
                                )}`}
                          </button>
                        )}
                        {sparkData && (
                          <svg
                            viewBox="0 0 300 78"
                            className="h-16 w-full max-w-[260px]"
                            aria-hidden="true"
                          >
                            <defs>
                              <linearGradient id="ttlHeroSpark" x1="0" x2="0" y1="0" y2="1">
                                <stop offset="0" stopColor="#8c7b33" stopOpacity="0.28" />
                                <stop offset="1" stopColor="#8c7b33" stopOpacity="0" />
                              </linearGradient>
                            </defs>
                            <path d={sparkData.area} fill="url(#ttlHeroSpark)" />
                            <path
                              d={sparkData.line}
                              fill="none"
                              stroke="#8c7b33"
                              strokeWidth="2"
                            />
                          </svg>
                        )}
                      </div>
                    </div>

                    {/* 3 Summary Cards inside Bezel */}
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      <button
                        type="button"
                        onClick={() => setDashView('chart')}
                        className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                          focusSlot === 'prof'
                            ? 'border-[#8c7b33] bg-[#f5f4ee]/60'
                            : 'border-[#e2e0d6] bg-white hover:border-[#10292d]/30'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11.5px] text-[#66726f]">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-xs bg-[#0f3238]" />
                            Latest Net Profit
                          </span>
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </div>
                        <p
                          className={`mt-1 text-base font-semibold tabular-nums ${
                            hasFinancials && latestYear.profitLakhs < 0
                              ? 'text-[#b3412e]'
                              : 'text-[#10292d]'
                          }`}
                        >
                          {hasFinancials
                            ? formatFromLakhs(latestYear.profitLakhs, unitMode)
                            : 'No Accounts'}
                        </p>
                        <p className="text-[11px] text-[#66726f]">
                          {hasFinancials && latestYear.profitMarginPct !== null
                            ? `${latestYear.profitMarginPct}% net margin`
                            : 'Awaiting financials'}
                        </p>
                      </button>

                      <a
                        href="#timeline"
                        onClick={onNavigate('#timeline')}
                        className={`rounded-xl border p-3 text-left transition-colors ${
                          focusSlot === 'eq'
                            ? 'border-[#8c7b33] bg-[#f5f4ee]/60'
                            : 'border-[#e2e0d6] bg-white hover:border-[#10292d]/30'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11.5px] text-[#66726f]">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-xs bg-[#a8963f]" />
                            Governance &amp; Equity
                          </span>
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </div>
                        <p className="mt-1 text-base font-semibold text-[#10292d] tabular-nums">
                          {kpis.totalEquityFundingInr > 0
                            ? formatCurrencyINR(kpis.totalEquityFundingInr, unitMode)
                            : `${kpis.activeDirectorsCount} Directors`}
                        </p>
                        <p className="text-[11px] text-[#66726f]">
                          {kpis.activeDirectorsCount} active directors
                          {kpis.latestShareholders !== null
                            ? ` · ${kpis.latestShareholders} shareholders`
                            : ''}
                        </p>
                      </a>

                      <a
                        href="#data-hygiene"
                        onClick={onNavigate('#data-hygiene')}
                        className="rounded-xl border border-[#e2e0d6] bg-white p-3 text-left transition-colors hover:border-[#8c7b33]"
                      >
                        <div className="flex items-center justify-between text-[11.5px] text-[#66726f]">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-xs bg-[#a9a2ee]" />
                            Data Quality Audit
                          </span>
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </div>
                        <p className="mt-1 text-base font-semibold text-[#10292d] tabular-nums">
                          {kpis.issueCount} {kpis.issueCount === 1 ? 'Issue' : 'Issues'} Caught
                        </p>
                        <p className="text-[11px] text-[#8c7b33]">
                          {kpis.criticalIssueCount > 0
                            ? `${kpis.criticalIssueCount} critical anomalies flagged`
                            : 'Click to inspect audit log'}
                        </p>
                      </a>
                    </div>

                    {/* Recent Filings Preview */}
                    <div>
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <b className="font-medium text-[#10292d]">Latest corporate filings</b>
                        <button
                          type="button"
                          onClick={() => setDashView('ledger')}
                          className="text-[#66726f] underline underline-offset-2 hover:text-[#10292d] cursor-pointer"
                        >
                          View all ({cleanedCount})
                        </button>
                      </div>
                      <div className="divide-y divide-[#e2e0d6] border-t border-[#e2e0d6]">
                        {filings.slice(-3).reverse().map((f) => (
                          <div
                            key={`${f.id}-${f.sourceIndex}`}
                            className="flex items-center justify-between gap-3 py-2 text-xs"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span className="shrink-0 font-mono text-[11px] text-[#66726f]">
                                {f.id}
                              </span>
                              <span className="truncate font-medium text-[#10292d]">{f.form}</span>
                              {f.financialYear && (
                                <span className="hidden rounded bg-[#f5f4ee] px-1.5 py-0.5 text-[10px] text-[#66726f] sm:inline">
                                  FY {f.financialYear}
                                </span>
                              )}
                            </div>
                            <span className="shrink-0 text-[#66726f] tabular-nums">
                              {formatDisplayDate(f.filed)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Proportional Financial Footprint Bar */}
                    {breakdownItems.length > 0 && (
                      <div className="mt-auto pt-2">
                        <div className="mb-2 flex items-center justify-between text-xs">
                          <span className="font-medium text-[#10292d]">
                            Scale comparison (Revenue, Equity &amp; Debt)
                          </span>
                          <span className="text-[11px] text-[#66726f]">Hover to inspect</span>
                        </div>
                        <div className="ttl-bar" onMouseLeave={() => setTipIdx(-1)}>
                          {breakdownItems.map((seg, i) => (
                            <span
                              key={seg.label}
                              tabIndex={0}
                              onMouseEnter={() => setTipIdx(i)}
                              onFocus={() => setTipIdx(i)}
                              onBlur={() => setTipIdx(-1)}
                              style={{
                                width: `${Math.max(6, seg.pct)}%`,
                                background: SERIES_COLORS[i % SERIES_COLORS.length],
                              }}
                              aria-label={`${seg.label}: ${formatCurrencyINR(
                                seg.valueInr,
                                unitMode
                              )}`}
                            />
                          ))}
                          {tipIdx >= 0 && breakdownItems[tipIdx] && (
                            <em
                              className="ttl-tip"
                              style={{
                                left: `${Math.min(82, Math.max(18, tipIdx * 36 + 18))}%`,
                              }}
                            >
                              {breakdownItems[tipIdx].label} ·{' '}
                              {formatCurrencyINR(breakdownItems[tipIdx].valueInr, unitMode)}
                            </em>
                          )}
                        </div>
                        <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#66726f]">
                          {breakdownItems.map((seg, i) => (
                            <span key={seg.label} className="inline-flex items-center gap-1.5">
                              <i
                                className="h-2 w-2 rounded-xs"
                                style={{ background: SERIES_COLORS[i % SERIES_COLORS.length] }}
                              />
                              {seg.label}: {formatCurrencyINR(seg.valueInr, unitMode)}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {dashView === 'chart' && (
                  <div className="mt-4">
                    <FinancialChart
                      financialSeries={financialSeries}
                      unitMode={unitMode}
                      applyUnitFix={applyUnitFix}
                      hasSuspectedUnitError={analysis.hasSuspectedUnitError}
                      onToggleUnitFix={onToggleUnitFix}
                      selectedFy={selectedFy}
                      onSelectFy={onSelectFy}
                      compact
                    />
                  </div>
                )}

                {dashView === 'ledger' && (
                  <div className="mt-4 max-h-[450px] overflow-y-auto pr-1">
                    <div className="divide-y divide-[#e2e0d6] border-t border-[#e2e0d6]">
                      {filings.slice(0, 40).map((f) => (
                        <div
                          key={`${f.id}-${f.sourceIndex}`}
                          className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="font-mono text-[11px] font-semibold text-[#66726f]">
                              {f.id}
                            </span>
                            <span className="font-medium text-[#10292d]">{f.form}</span>
                            {f.financialYear && (
                              <span className="rounded bg-[#f5f4ee] px-1.5 py-0.5 text-[10.5px] text-[#66726f]">
                                FY {f.financialYear}
                              </span>
                            )}
                            {f.dateFormat !== 'iso' && (
                              <span className="rounded bg-[#cdc8f6]/50 px-1.5 py-0.5 text-[10.5px] text-[#1e1a44]">
                                {f.rawFiled} → ISO
                              </span>
                            )}
                          </div>
                          <span className="text-[#66726f] tabular-nums">
                            {formatDisplayDate(f.filed)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Two Floating Deep-Teal Insight Cards (Drifting on Scroll) */}
        <div className="ttl-floats">
          {suspectEntry && (
            <div className="ttl-float">
              <div className="ttl-float-in">
                <FloatingInsightCard
                  title={`Unit check · FY ${suspectEntry.financialYear}`}
                  badge={applyUnitFix ? '100× Cr Fix' : 'Literal Unit'}
                  leftLabel={`Reported ${formatRawReported(
                    suspectEntry.activeFiling.rawRevenue,
                    suspectEntry.activeFiling.unit
                  )}`}
                  rightLabel={
                    applyUnitFix
                      ? formatFromLakhs(
                          suspectEntry.suspectedUnitError.correctedRevenueLakhs,
                          'crores'
                        )
                      : formatFromLakhs(suspectEntry.reportedRevenueLakhs, 'lakhs')
                  }
                />
              </div>
            </div>
          )}

          {paradoxLoan && (
            <div className="ttl-float ttl-float-2">
              <div className="ttl-float-in">
                <FloatingInsightCard
                  title={`Date paradox · ${paradoxLoan.repaid.id}`}
                  badge="Flagged"
                  leftLabel={`Repaid ${formatDisplayDate(paradoxLoan.repaid.filed)}`}
                  rightLabel={`Loan ${formatDisplayDate(paradoxLoan.registered.filed)}`}
                  isAlert
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
