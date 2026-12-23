import { useState } from 'react';
import { AlertOctagon, Check, Plus, ShieldCheck } from 'lucide-react';
import { formatFromLakhs } from '../utils/formatters.js';

/**
 * Dark deep-teal (#0c2f35) Data Hygiene Audit section modeled after Teal Treasury's
 * Pricing block: bold headline, severity filter tabs, animated checkmarks,
 * smooth accordion disclosures explaining every issue, and a visual raw-vs-clean check.
 */
export default function DarkAuditSection({ analysis, unitMode }) {
  const { issues, financialSeries, rawCount, cleanedCount, duplicateCount } = analysis;
  const [filter, setFilter] = useState('all');
  const [openId, setOpenId] = useState(issues[0]?.id || null);

  const counts = {
    all: issues.length,
    critical: issues.filter((i) => i.severity === 'critical').length,
    warning: issues.filter((i) => i.severity === 'warning').length,
    info: issues.filter((i) => i.severity === 'info').length,
  };

  const visibleIssues =
    filter === 'all' ? issues : issues.filter((item) => item.severity === filter);

  const suspectYear = financialSeries.find((y) => Boolean(y.suspectedUnitError));
  const rawTotalRevenueLakhs = financialSeries
    .filter((y) => !y.isMissing)
    .reduce((sum, y) => sum + (y.reportedRevenueLakhs || 0), 0);
  const cleanedTotalRevenueLakhs = financialSeries
    .filter((y) => !y.isMissing)
    .reduce((sum, y) => sum + (y.revenueLakhs || 0), 0);
  const maxBar = Math.max(1, rawTotalRevenueLakhs, cleanedTotalRevenueLakhs);

  return (
    <section id="data-hygiene" className="ttl-sec ttl-price scroll-mt-16" data-sec="data-hygiene">
      <span className="ttl-price-glow" aria-hidden="true" />

      <div className="ttl-wrap ttl-split">
        <div className="ttl-label">Data Audit</div>

        <div>
          <h2 className="ttl-price-big">
            <span>
              {issues.length} {issues.length === 1 ? 'issue' : 'issues'}
            </span>{' '}
            found &amp; handled
          </h2>

          <p className="mt-4 max-w-2xl text-sm text-[#93aaa6]">
            Raw filings contained {rawCount} entries ({duplicateCount} duplicate merged to{' '}
            {cleanedCount}). Click any flagged anomaly below to inspect what was wrong and the
            exact deterministic rule used to handle it.
          </p>

          {/* Filter Pills */}
          {issues.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {[
                { id: 'all', label: `All (${counts.all})` },
                { id: 'critical', label: `Critical Paradox (${counts.critical})` },
                { id: 'warning', label: `Warnings (${counts.warning})` },
                { id: 'info', label: `Normalized (${counts.info})` },
              ]
                .filter((tab) => tab.id === 'all' || counts[tab.id] > 0)
                .map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      filter === tab.id
                        ? 'border-[#8c7b33] bg-[#8c7b33] text-white'
                        : 'border-white/15 bg-white/5 text-[#93aaa6] hover:text-[#eef2ec]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
            </div>
          )}

          {/* Accordion List of Issues */}
          {issues.length === 0 ? (
            <div className="mt-8 flex items-center gap-3 rounded-xl border border-white/15 bg-white/5 p-5 text-sm text-[#eef2ec]">
              <ShieldCheck className="h-5 w-5 text-[#2f7d57]" aria-hidden="true" />
              <span>No duplicates, missing years, or contradictions were detected.</span>
            </div>
          ) : (
            <ul className="mt-8 max-w-[840px] border-t border-white/15">
              {visibleIssues.map((issue) => {
                const isOpen = openId === issue.id;
                const isCritical = issue.severity === 'critical';

                return (
                  <li key={issue.id} className="border-b border-white/15">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenId(isOpen ? null : issue.id)}
                      className="flex w-full items-center justify-between gap-4 py-4 text-left transition-opacity hover:opacity-95 cursor-pointer"
                    >
                      <div className="flex min-w-0 items-start gap-3.5">
                        {isCritical ? (
                          <AlertOctagon
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#e06c58]"
                            aria-hidden="true"
                          />
                        ) : (
                          <Check
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#8c7b33]"
                            aria-hidden="true"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                                isCritical
                                  ? 'bg-[#b3412e]/30 text-[#ffb4a8]'
                                  : issue.severity === 'warning'
                                  ? 'bg-[#8c7b33]/30 text-[#e8d58a]'
                                  : 'bg-white/10 text-[#93aaa6]'
                              }`}
                            >
                              {isCritical
                                ? 'Critical'
                                : issue.severity === 'warning'
                                ? 'Warning'
                                : 'Normalized'}
                            </span>
                            <span className="text-sm font-medium text-[#eef2ec] break-words">
                              {issue.title}
                            </span>
                          </div>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 text-[#8c7b33] transition-transform duration-300 ${
                          isOpen ? 'rotate-45' : ''
                        }`}
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </button>

                    <div className="ttl-collapse" data-open={isOpen ? 'true' : undefined}>
                      <div>
                        <div className="space-y-2.5 pb-5 pl-7 text-xs leading-relaxed text-[#93aaa6]">
                          <p className="break-words">
                            <strong className="font-medium text-[#eef2ec]">What we found: </strong>
                            {issue.whatWeFound}
                          </p>
                          <p className="break-words">
                            <strong className="font-medium text-[#d9c473]">How we handled it: </strong>
                            {issue.howHandled}
                          </p>
                          {issue.affectedIds?.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {issue.affectedIds.slice(0, 6).map((aid) => (
                                <span
                                  key={aid}
                                  className="rounded border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[10.5px] text-[#eef2ec]"
                                >
                                  {aid}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Visual Distortion Comparison Card (modeled after Teal Treasury's comparison box) */}
          {suspectYear && (
            <div className="mt-10 max-w-[840px] rounded-2xl border border-white/10 bg-white/[0.04] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#93aaa6]">
                <span>Cumulative revenue across reported financial years</span>
                <span className="text-[#d9c473]">Why unit normalization matters</span>
              </div>

              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-[120px_1fr_95px] items-center gap-3 text-xs">
                  <span className="text-[#93aaa6]">Literal units</span>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-white/30"
                      style={{ width: `${(rawTotalRevenueLakhs / maxBar) * 100}%` }}
                    />
                  </div>
                  <b className="text-right font-normal text-[#eef2ec] tabular-nums">
                    {formatFromLakhs(rawTotalRevenueLakhs, unitMode)}
                  </b>
                </div>

                <div className="grid grid-cols-[120px_1fr_95px] items-center gap-3 text-xs">
                  <span className="text-[#eef2ec]">With FY {suspectYear.financialYear} fix</span>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-[#8c7b33]"
                      style={{ width: `${(cleanedTotalRevenueLakhs / maxBar) * 100}%` }}
                    />
                  </div>
                  <b className="text-right font-normal text-[#eef2ec] tabular-nums">
                    {formatFromLakhs(cleanedTotalRevenueLakhs, unitMode)}
                  </b>
                </div>
              </div>

              <p className="mt-3 text-[11.5px] text-[#93aaa6]">
                Treating FY {suspectYear.financialYear} literally understates cumulative multi-year
                revenue by{' '}
                {formatFromLakhs(
                  cleanedTotalRevenueLakhs - rawTotalRevenueLakhs,
                  unitMode
                )}
                .
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
