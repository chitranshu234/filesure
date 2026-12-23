import { useEffect, useState } from 'react';
import { AlertOctagon, ArrowRight, CheckCircle2, Sparkles, Users } from 'lucide-react';
import {
  formatCount,
  formatCurrencyINR,
  formatDisplayDate,
  formatFromLakhs,
  formatRawReported,
} from '../utils/formatters.js';
import FinancialChart from './FinancialChart.jsx';

/**
 * Scene 02 (Dark Deep-Teal Card): Leadership transitions, equity raises,
 * and interactive Sample Bank Loan Paradox investigation.
 */
function GovernanceAndLoanScene({ analysis, unitMode }) {
  const { governance, loanAnalysis, missingAnnualReturnYears } = analysis;
  const [showClue, setShowClue] = useState(true);

  const paradoxLoan = loanAnalysis.loanRecords.find((l) => l.status === 'paradox');
  const primaryLoan = paradoxLoan || loanAnalysis.loanRecords[0] || null;

  return (
    <div className="space-y-4 text-[#eef2ec]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div>
          <p className="text-[11px] tracking-wider text-[#93aaa6] uppercase">
            Governance, Equity &amp; Debt
          </p>
          <p className="text-base font-medium text-[#eef2ec]">
            Board Changes &amp; Facility Integrity
          </p>
        </div>
        <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-[#cdc8f6]">
          {governance.activeDirectors.length} Active Directors
        </span>
      </div>

      {/* Board & Equity summary row */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] text-[#93aaa6] uppercase">
            <Users className="h-3.5 w-3.5 text-[#8c7b33]" aria-hidden="true" />
            <span>Board of Directors</span>
          </div>
          <ul className="mt-2.5 space-y-1.5 text-xs">
            {governance.directors.slice(0, 4).map((d) => (
              <li key={d.name} className="flex items-center justify-between gap-2">
                <span className="truncate font-medium text-[#eef2ec]">{d.name}</span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] ${
                    d.status === 'active'
                      ? 'bg-[#2f7d57]/30 text-[#9de3be]'
                      : 'bg-white/10 text-[#93aaa6]'
                  }`}
                >
                  {d.status === 'active' ? 'Active' : `Left ${d.left?.slice(0, 4) || ''}`}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
          <p className="text-[11px] text-[#93aaa6] uppercase">Capital &amp; Shareholders</p>
          <p className="mt-1.5 text-lg font-medium text-[#eef2ec] tabular-nums">
            {governance.totalEquityFundingInr > 0
              ? formatCurrencyINR(governance.totalEquityFundingInr, unitMode)
              : '—'}
          </p>
          <p className="mt-0.5 text-[11.5px] text-[#93aaa6]">
            {governance.totalSharesAllotted > 0
              ? `${formatCount(governance.totalSharesAllotted)} shares allotted`
              : 'Paid-up share capital'}
          </p>
          {governance.shareholderHistory.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-[#cdc8f6]">
              {governance.shareholderHistory.map((sh, i) => (
                <span key={sh.id} className="inline-flex items-center gap-1">
                  {i > 0 && <ArrowRight className="h-3 w-3 text-[#93aaa6]" aria-hidden="true" />}
                  {sh.shareholders} ({sh.financialYear})
                </span>
              ))}
            </div>
          )}
          {missingAnnualReturnYears.length > 0 && (
            <p className="mt-1.5 text-[10.5px] text-[#d9c473]">
              {missingAnnualReturnYears.length} annual returns missing in between
            </p>
          )}
        </div>
      </div>

      {/* Interactive Loan Paradox Inspection */}
      {primaryLoan ? (
        <div
          className={`rounded-xl border p-4 ${
            primaryLoan.status === 'paradox'
              ? 'border-[#e06c58]/50 bg-[#b3412e]/15'
              : 'border-white/10 bg-white/5'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-[#eef2ec]">
                {primaryLoan.lender} · {formatCurrencyINR(primaryLoan.amountInr, unitMode)}
              </p>
              <p className="mt-0.5 text-[11px] text-[#93aaa6]">
                Registered {primaryLoan.registered ? formatDisplayDate(primaryLoan.registered.filed) : '—'} · Repaid{' '}
                {primaryLoan.repaid ? formatDisplayDate(primaryLoan.repaid.filed) : 'Not repaid'}
              </p>
            </div>
            {primaryLoan.status === 'paradox' && (
              <button
                type="button"
                onClick={() => setShowClue((s) => !s)}
                className="inline-flex items-center gap-1 rounded-full bg-[#e06c58] px-2.5 py-1 text-[10.5px] font-semibold text-white cursor-pointer"
              >
                <AlertOctagon className="h-3 w-3" aria-hidden="true" />
                {showClue ? 'Hide Clue' : 'Inspect Paradox'}
              </button>
            )}
          </div>

          {primaryLoan.status === 'paradox' && showClue && (
            <div className="mt-3 rounded-lg bg-[#0c2f35]/80 p-3 text-xs leading-relaxed text-[#eef2ec]">
              <p>{primaryLoan.paradoxNote}</p>
              {primaryLoan.idClue && (
                <p className="mt-1.5 text-[#d9c473]">{primaryLoan.idClue}</p>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-[#93aaa6]">
          No loan registration or charge filings recorded in this dataset.
        </div>
      )}
    </div>
  );
}

/**
 * Scene 03: Clean stacked comparison showing how dirty raw MCA quirks
 * were transformed into verified, audit-ready numbers.
 */
function CleaningComparisonScene({ analysis, unitMode }) {
  const { rawCount, cleanedCount, duplicateCount, financialSeries, issues } = analysis;
  const revisedYear = financialSeries.find((y) => y.isRevised);
  const suspectYear = financialSeries.find((y) => Boolean(y.suspectedUnitError));

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between border-b border-[#e2e0d6] pb-3">
        <div>
          <p className="ttl-k">Automated Hygiene Pipeline</p>
          <p className="text-base font-medium text-[#10292d]">Raw Filings vs. Clean Ledger</p>
        </div>
        <span className="rounded-full bg-[#2f7d57]/12 px-2.5 py-1 text-[11px] font-semibold text-[#2f7d57]">
          {issues.length} Checks Run
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="rounded-xl border border-[#e2e0d6] bg-[#f5f4ee]/80 p-3.5">
          <p className="ttl-k">Before Cleaning</p>
          <ul className="mt-2 space-y-1.5 text-xs text-[#66726f]">
            <li>• {rawCount} raw filing rows in source JSON</li>
            <li>• Mixed date strings &amp; out-of-order entries</li>
            <li>• Mixed units (rupees, lakhs, crores)</li>
            {duplicateCount > 0 && <li>• {duplicateCount} exact duplicate record(s)</li>}
            {revisedYear && <li>• Multiple Accounts rows for FY {revisedYear.financialYear}</li>}
          </ul>
        </div>

        <div className="rounded-xl border border-[#2f7d57]/30 bg-[#2f7d57]/5 p-3.5">
          <p className="ttl-k text-[#2f7d57]">After Normalization</p>
          <ul className="mt-2 space-y-1.5 text-xs text-[#10292d]">
            <li className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#2f7d57]" aria-hidden="true" />
              <span>{cleanedCount} deduplicated ISO-sorted records</span>
            </li>
            <li className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#2f7d57]" aria-hidden="true" />
              <span>Unified scale ({unitMode === 'auto' ? 'Auto Cr / L' : unitMode})</span>
            </li>
            {revisedYear && (
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#2f7d57]" aria-hidden="true" />
                <span>
                  FY {revisedYear.financialYear}: revised{' '}
                  {formatFromLakhs(revisedYear.revenueLakhs, unitMode)} applied
                </span>
              </li>
            )}
            {suspectYear && (
              <li className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#8c7b33]" aria-hidden="true" />
                <span>
                  FY {suspectYear.financialYear}: {formatRawReported(
                    suspectYear.activeFiling.rawRevenue,
                    suspectYear.activeFiling.unit
                  )}{' '}
                  flagged as likely Cr
                </span>
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="rounded-xl border border-[#e2e0d6] bg-[#f5f4ee] p-3 text-xs text-[#66726f]">
        Every discrepancy stays visible in the Dark Audit panel below—nothing is silently hidden
        from CAs or legal reviewers.
      </div>
    </div>
  );
}

/**
 * Sticky 3-Scene Deep Dive section (.ttl-feats / .ttl-stage).
 * On desktop, the left stage sticks and morphs smoothly as each right-column story
 * block enters the center of the viewport. On mobile, each block displays its own inline card.
 */
export default function StoryScenesStage({
  analysis,
  unitMode,
  applyUnitFix,
  onToggleUnitFix,
  selectedFy,
  onSelectFy,
}) {
  const [activeScene, setActiveScene] = useState(0);

  useEffect(() => {
    const blocks = Array.from(document.querySelectorAll('[data-ttl-feat]'));
    if (blocks.length === 0 || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveScene(Number(entry.target.dataset.ttlFeat));
          }
        });
      },
      { rootMargin: '-42% 0px -42% 0px' }
    );
    blocks.forEach((b) => io.observe(b));
    return () => io.disconnect();
  }, [analysis.company]);

  const featureBlocks = [
    {
      title: 'Revenue, profit & unit normalization',
      text: 'Accounts filings jump across rupees, lakhs, and crores—and even omit FY 2020-21 entirely. Every number is standardized onto one honest scale, preserving missing years as visible gaps and letting you toggle suspected unit typos.',
    },
    {
      title: 'Board evolution & debt timeline audit',
      text: 'Track founding directors, leadership swaps, equity capital raises, and loan facilities—including chronological paradoxes where a loan repayment is dated before the loan itself was registered.',
    },
    {
      title: 'Deduplication, revisions & date repair',
      text: 'Mixed DD/MM/YYYY dates, exact duplicate filing IDs, and revised financial statements are merged and reconciled automatically while keeping superseded figures accessible for audit review.',
    },
  ];

  const renderScene = (idx) => {
    if (idx === 0) {
      return (
        <FinancialChart
          financialSeries={analysis.financialSeries}
          unitMode={unitMode}
          applyUnitFix={applyUnitFix}
          hasSuspectedUnitError={analysis.hasSuspectedUnitError}
          onToggleUnitFix={onToggleUnitFix}
          selectedFy={selectedFy}
          onSelectFy={onSelectFy}
          compact
        />
      );
    }
    if (idx === 1) {
      return <GovernanceAndLoanScene analysis={analysis} unitMode={unitMode} />;
    }
    return <CleaningComparisonScene analysis={analysis} unitMode={unitMode} />;
  };

  return (
    <section id="deep-dive" className="ttl-sec ttl-feats" data-sec="deep-dive">
      <div className="ttl-wrap">
        <div className="ttl-label mb-6">Deep Dive · Interactive Breakdown</div>

        <div className="ttl-feat-grid">
          {/* Desktop Sticky Morphing Stage */}
          <div className="ttl-stage-col">
            <div className="ttl-stage" data-scene={activeScene}>
              <div className="ttl-stage-layer">{renderScene(activeScene)}</div>
              <div
                className={`px-6 pb-4 text-[11.5px] font-medium tabular-nums ${
                  activeScene === 1 ? 'text-[#93aaa6]' : 'text-[#66726f]'
                }`}
              >
                <b className="text-[#8c7b33]">{String(activeScene + 1).padStart(2, '0')}</b> / 03
              </div>
            </div>
          </div>

          {/* Right Scroll Narrative Blocks */}
          <div className="ttl-feat-copy">
            {featureBlocks.map((item, idx) => (
              <article
                key={item.title}
                data-ttl-feat={idx}
                data-feat={idx}
                data-on={activeScene === idx ? 'true' : undefined}
                onClick={() => setActiveScene(idx)}
                className="ttl-feat"
              >
                {/* Mobile inline scene */}
                <div className="ttl-feat-inline p-4">{renderScene(idx)}</div>
                <span className="ttl-feat-n">{String(idx + 1).padStart(2, '0')}</span>
                <h3 className="ttl-feat-title">{item.title}</h3>
                <p className="text-sm leading-relaxed">{item.text}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
