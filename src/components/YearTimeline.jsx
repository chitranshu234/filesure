import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CalendarDays,
  ChevronDown,
  Coins,
  FileText,
  Landmark,
  Search,
  Users,
} from 'lucide-react';
import {
  formatCount,
  formatCurrencyINR,
  formatDisplayDate,
  formatFromLakhs,
  formatPercent,
} from '../utils/formatters.js';

const PAGE_SIZE_CHAPTERS = 10;
const PAGE_SIZE_LEDGER = 16;

function describeEvent(event, unitMode) {
  switch (event.formKey) {
    case 'incorporation':
      return `Company incorporated with ${formatCurrencyINR(
        event.capitalInr,
        unitMode
      )} initial capital${
        event.directors?.length ? ` by founding directors ${event.directors.join(' & ')}` : ''
      }.`;
    case 'accounts':
      return `Reported ${formatFromLakhs(event.revenueLakhs, unitMode)} revenue and ${formatFromLakhs(
        event.profitLakhs,
        unitMode
      )} net ${event.profitLakhs < 0 ? 'loss' : 'profit'} for FY ${event.financialYear}${
        event.note ? ` (${event.note})` : ''
      }.`;
    case 'annual return':
      return `Annual return filed for FY ${event.financialYear}, confirming ${event.shareholders} shareholder${
        event.shareholders === 1 ? '' : 's'
      }.`;
    case 'share allotment': {
      const perShare =
        event.shares && event.raisedInr ? Math.round(event.raisedInr / event.shares) : null;
      return `Issued ${formatCount(event.shares)} shares to raise ${formatCurrencyINR(
        event.raisedInr,
        unitMode
      )}${perShare ? ` (₹${formatCount(perShare)}/share)` : ''}.`;
    }
    case 'loan registered':
      return `Registered ${formatCurrencyINR(event.amountInr, unitMode)} loan facility from ${
        event.lender || 'lender'
      }.`;
    case 'loan repaid':
      return `Recorded repayment of ${formatCurrencyINR(event.amountInr, unitMode)} loan to ${
        event.lender || 'lender'
      }.`;
    case 'director left':
      return `${event.name || 'Director'} stepped down from the board.`;
    case 'director joined':
      return `${event.name || 'Director'} joined the board of directors.`;
    default:
      return event.note || `${event.form} submitted.`;
  }
}

function getCategoryForForm(formKey) {
  if (formKey === 'accounts' || formKey === 'annual return') return 'accounts';
  if (formKey === 'loan registered' || formKey === 'loan repaid' || formKey.includes('charge')) {
    return 'loans';
  }
  return 'governance';
}

/**
 * Year-by-year company chapters & searchable filings ledger styled in the
 * Teal Treasury cream/paper aesthetic with a 4-pillar summary strip on top.
 */
export default function YearTimeline({
  analysis,
  unitMode,
  selectedFy,
  onSelectFy,
}) {
  const { chapters, filings, loanAnalysis, governance, missingYears, missingAnnualReturnYears } =
    analysis;

  const [viewMode, setViewMode] = useState('chapters'); // 'chapters' | 'ledger'
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [visibleChapters, setVisibleChapters] = useState(PAGE_SIZE_CHAPTERS);
  const [visibleLedgerCount, setVisibleLedgerCount] = useState(PAGE_SIZE_LEDGER);

  const paradoxIds = useMemo(() => {
    const ids = new Set();
    loanAnalysis.loanRecords.forEach((l) => {
      if (l.status === 'paradox' && l.repaid) ids.add(l.repaid.id);
    });
    return ids;
  }, [loanAnalysis]);

  const queryLower = searchQuery.trim().toLowerCase();

  const filteredChapters = useMemo(() => {
    if (!queryLower) return chapters;
    return chapters.filter((ch) => {
      if (ch.financialYear.toLowerCase().includes(queryLower)) return true;
      return ch.events.some((ev) => {
        const text = `${ev.id} ${ev.form} ${ev.name || ''} ${ev.lender || ''} ${
          ev.note || ''
        } ${(ev.directors || []).join(' ')}`.toLowerCase();
        return text.includes(queryLower);
      });
    });
  }, [chapters, queryLower]);

  const filteredFilings = useMemo(() => {
    return filings.filter((f) => {
      if (categoryFilter === 'flagged') {
        const isFlagged =
          paradoxIds.has(f.id) ||
          f.dateFormat !== 'iso' ||
          (f.note || '').toLowerCase().includes('revised');
        if (!isFlagged) return false;
      } else if (categoryFilter !== 'all' && getCategoryForForm(f.formKey) !== categoryFilter) {
        return false;
      }

      if (!queryLower) return true;
      const hay = `${f.id} ${f.form} ${f.filed} ${f.financialYear || ''} ${f.name || ''} ${
        f.lender || ''
      } ${f.note || ''} ${(f.directors || []).join(' ')}`.toLowerCase();
      return hay.includes(queryLower);
    });
  }, [filings, categoryFilter, queryLower, paradoxIds]);

  const displayedChapters = filteredChapters.slice(0, visibleChapters);
  const displayedFilings = filteredFilings.slice(0, visibleLedgerCount);

  const pillars = [
    {
      Icon: Building2,
      title: 'Incorporation',
      text: governance.incorporation
        ? `${formatDisplayDate(governance.incorporation.filed)} · ${formatCurrencyINR(
            governance.initialCapitalInr,
            unitMode
          )}`
        : 'Not recorded',
    },
    {
      Icon: Coins,
      title: 'Equity Raised',
      text:
        governance.totalRaisedInr > 0
          ? `${formatCurrencyINR(governance.totalRaisedInr, unitMode)} across ${formatCount(
              governance.totalSharesAllotted
            )} shares`
          : 'No share allotments',
    },
    {
      Icon: Landmark,
      title: 'Loans & Charges',
      text:
        loanAnalysis.totalBorrowedInr > 0
          ? `${formatCurrencyINR(loanAnalysis.totalBorrowedInr, unitMode)}${
              loanAnalysis.loanRecords.some((l) => l.status === 'paradox')
                ? ' (Timeline conflict)'
                : ''
            }`
          : 'Zero debt filings',
    },
    {
      Icon: CalendarDays,
      title: 'Filing Coverage',
      text: `${missingYears.length} missing Accounts FY · ${missingAnnualReturnYears.length} missing ARs`,
    },
  ];

  return (
    <section
      id="timeline"
      className="ttl-sec border-t border-[#e2e0d6]"
      data-sec="timeline"
    >
      <div className="ttl-wrap">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="ttl-label mb-3">Chronology &amp; Milestones</div>
            <h2 className="ttl-h2 text-[#10292d]">
              What happened, <span className="ttl-gold">year by year</span>
            </h2>
          </div>

          <div className="ttl-seg self-start sm:self-auto">
            <button
              type="button"
              aria-selected={viewMode === 'chapters'}
              onClick={() => setViewMode('chapters')}
            >
              Year Chapters
            </button>
            <button
              type="button"
              aria-selected={viewMode === 'ledger'}
              onClick={() => setViewMode('ledger')}
            >
              All Filings ({filings.length})
            </button>
          </div>
        </div>

        {/* 4-Column Hairline Milestone Strip (Teal Treasury .ttl-cov-items layout) */}
        <div className="mt-10 grid grid-cols-1 border-t border-[#e2e0d6] sm:grid-cols-2 lg:grid-cols-4">
          {pillars.map((p, idx) => {
            const Icon = p.Icon;
            return (
              <div
                key={p.title}
                className={`flex flex-col gap-1 py-5 ${
                  idx > 0
                    ? 'border-t border-[#e2e0d6] sm:border-t-0 lg:border-l lg:pl-5'
                    : ''
                } ${idx % 2 === 1 ? 'sm:border-l sm:pl-5 lg:border-l' : 'sm:pr-5'}`}
              >
                <span className="grid h-10 w-10 place-items-center rounded-xl border border-[#e2e0d6] bg-white text-[#8c7b33]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <b className="mt-3 text-sm font-medium text-[#10292d]">{p.title}</b>
                <small className="text-xs text-[#66726f]">{p.text}</small>
              </div>
            );
          })}
        </div>

        {/* Main White Timeline Card */}
        <div className="mt-8 rounded-2xl border border-[#e2e0d6] bg-white p-5 sm:p-6">
          {/* Search & Filters */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-xs">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#66726f]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setVisibleChapters(PAGE_SIZE_CHAPTERS);
                  setVisibleLedgerCount(PAGE_SIZE_LEDGER);
                }}
                placeholder="Search ID, form, director, year…"
                className="w-full rounded-full border border-[#e2e0d6] bg-[#f5f4ee]/60 py-2 pr-3 pl-9 text-xs text-[#10292d] placeholder:text-[#66726f] focus:border-[#0f3238] focus:bg-white focus:outline-none"
              />
            </div>

            {viewMode === 'ledger' && (
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'accounts', label: 'Accounts & Returns' },
                  { id: 'governance', label: 'Board & Equity' },
                  { id: 'loans', label: 'Loans & Charges' },
                  { id: 'flagged', label: 'Flagged' },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setCategoryFilter(cat.id);
                      setVisibleLedgerCount(PAGE_SIZE_LEDGER);
                    }}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      categoryFilter === cat.id
                        ? 'bg-[#0f3238] text-white'
                        : 'bg-[#f5f4ee] text-[#66726f] hover:text-[#10292d]'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Chapters vs Ledger */}
          {viewMode === 'chapters' ? (
            filteredChapters.length === 0 ? (
              <p className="mt-6 text-center text-sm text-[#66726f]">
                No financial years match &ldquo;{searchQuery}&rdquo;.
              </p>
            ) : (
              <div className="mt-5 space-y-3">
                {displayedChapters.map((chapter) => {
                  const fin = chapter.financial;
                  const isSelected = selectedFy === chapter.financialYear;

                  return (
                    <article
                      key={chapter.financialYear}
                      onClick={() => onSelectFy(chapter.financialYear)}
                      className={`rounded-xl border p-4 transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-[#8c7b33] bg-[#f5f4ee]'
                          : fin?.isMissing
                          ? 'border-dashed border-[#8c7b33]/50 bg-[#f5f4ee]/60'
                          : 'border-[#e2e0d6] bg-[#f5f4ee]/35 hover:bg-[#f5f4ee]/70'
                      }`}
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0f3238] px-3 py-1 text-xs font-medium text-white tabular-nums">
                            FY {chapter.financialYear}
                          </span>
                          {fin?.isMissing && (
                            <span className="rounded-full bg-[#8c7b33]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#8c7b33]">
                              Missing Accounts
                            </span>
                          )}
                          {fin?.isRevised && (
                            <span className="rounded-full bg-[#cdc8f6]/60 px-2.5 py-0.5 text-[11px] font-medium text-[#1e1a44]">
                              Revised Accounts
                            </span>
                          )}
                          {fin?.suspectedUnitError && (
                            <span className="rounded-full bg-[#8c7b33]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#8c7b33]">
                              Unit Typo Flagged
                            </span>
                          )}
                        </div>

                        {fin && !fin.isMissing && (
                          <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
                            <span>
                              <span className="text-[#66726f]">Rev </span>
                              <strong className="font-semibold text-[#10292d]">
                                {formatFromLakhs(fin.revenueLakhs, unitMode)}
                              </strong>
                              {fin.revenueGrowthPct !== null && (
                                <span
                                  className={`ml-1 font-medium ${
                                    fin.revenueGrowthPct >= 0
                                      ? 'text-[#2f7d57]'
                                      : 'text-[#b3412e]'
                                  }`}
                                >
                                  ({formatPercent(fin.revenueGrowthPct, { showPlus: true })})
                                </span>
                              )}
                            </span>
                            <span className="text-[#e2e0d6]">|</span>
                            <span>
                              <span className="text-[#66726f]">Profit </span>
                              <strong
                                className={`font-semibold ${
                                  fin.profitLakhs < 0 ? 'text-[#b3412e]' : 'text-[#2f7d57]'
                                }`}
                              >
                                {formatFromLakhs(fin.profitLakhs, unitMode)}
                              </strong>
                            </span>
                          </div>
                        )}
                      </div>

                      {chapter.events.length > 0 && (
                        <ul className="mt-3 space-y-1.5 border-t border-[#e2e0d6] pt-3">
                          {chapter.events.map((ev) => (
                            <li
                              key={`${ev.id}-${ev.filed}-${ev.form}`}
                              className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs leading-relaxed text-[#10292d]"
                            >
                              <span className="shrink-0 font-mono text-[11px] font-medium text-[#66726f]">
                                {ev.id}
                              </span>
                              <span className="shrink-0 text-[11px] text-[#66726f]">
                                {formatDisplayDate(ev.filed)}
                              </span>
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-medium ${
                                  ev.isParadox
                                    ? 'bg-[#b3412e]/15 text-[#b3412e]'
                                    : 'border border-[#e2e0d6] bg-white text-[#10292d]'
                                }`}
                              >
                                {ev.form}
                              </span>
                              <span className="min-w-0 flex-1 break-words text-[#10292d]">
                                {describeEvent(ev, unitMode)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {chapter.warnings.length > 0 && (
                        <div className="mt-2.5 space-y-1">
                          {chapter.warnings.map((warn, wIdx) => (
                            <p
                              key={wIdx}
                              className="flex items-start gap-1.5 text-[11.5px] font-medium text-[#8c7b33]"
                            >
                              <AlertTriangle
                                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span className="break-words">{warn}</span>
                            </p>
                          ))}
                        </div>
                      )}
                    </article>
                  );
                })}

                {filteredChapters.length > visibleChapters && (
                  <div className="flex items-center justify-center gap-3 pt-3">
                    <button
                      type="button"
                      onClick={() => setVisibleChapters((c) => c + PAGE_SIZE_CHAPTERS)}
                      className="ttl-btn ttl-btn-ghost ttl-btn-sm"
                    >
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      Show {Math.min(PAGE_SIZE_CHAPTERS, filteredChapters.length - visibleChapters)}{' '}
                      more years ({filteredChapters.length - visibleChapters} remaining)
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisibleChapters(filteredChapters.length)}
                      className="text-xs font-medium text-[#10292d] underline underline-offset-4 cursor-pointer"
                    >
                      Show all
                    </button>
                  </div>
                )}
              </div>
            )
          ) : filteredFilings.length === 0 ? (
            <p className="mt-6 text-center text-sm text-[#66726f]">
              No filings match your search or filter.
            </p>
          ) : (
            <div className="mt-5 divide-y divide-[#e2e0d6] border-t border-[#e2e0d6]">
              {displayedFilings.map((ev) => {
                const isParadox = paradoxIds.has(ev.id);
                const category = getCategoryForForm(ev.formKey);
                const Icon =
                  category === 'loans' ? Landmark : category === 'governance' ? Users : FileText;

                return (
                  <div
                    key={`${ev.id}-${ev.sourceIndex}`}
                    className={`flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between ${
                      isParadox ? 'rounded-lg bg-[#b3412e]/5 px-3' : ''
                    }`}
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e2e0d6] bg-[#f5f4ee] text-[#10292d]">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[#10292d]">
                            {ev.id}
                          </span>
                          <span className="text-xs font-medium text-[#10292d]">{ev.form}</span>
                          <span className="text-xs text-[#66726f]">
                            {formatDisplayDate(ev.filed)}
                          </span>
                          {ev.financialYear && (
                            <span className="rounded bg-[#f5f4ee] px-1.5 py-0.5 text-[10.5px] text-[#66726f]">
                              FY {ev.financialYear}
                            </span>
                          )}
                          {ev.dateFormat !== 'iso' && (
                            <span className="rounded bg-[#cdc8f6]/50 px-1.5 py-0.5 text-[10.5px] font-medium text-[#1e1a44]">
                              Parsed from {ev.rawFiled}
                            </span>
                          )}
                          {isParadox && (
                            <span className="rounded bg-[#b3412e]/15 px-1.5 py-0.5 text-[10.5px] font-semibold text-[#b3412e]">
                              Timeline Paradox
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#66726f] break-words">
                          {describeEvent(ev, unitMode)}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}

              {filteredFilings.length > visibleLedgerCount && (
                <div className="flex items-center justify-center gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setVisibleLedgerCount((c) => c + PAGE_SIZE_LEDGER)}
                    className="ttl-btn ttl-btn-ghost ttl-btn-sm"
                  >
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    Load {Math.min(PAGE_SIZE_LEDGER, filteredFilings.length - visibleLedgerCount)}{' '}
                    more ({filteredFilings.length - visibleLedgerCount} remaining)
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibleLedgerCount(filteredFilings.length)}
                    className="text-xs font-medium text-[#10292d] underline underline-offset-4 cursor-pointer"
                  >
                    Show all
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
