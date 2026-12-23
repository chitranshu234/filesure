import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  ChevronDown,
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

/**
 * Generates a plain-English description of any single filing event so a business owner
 * understands each row without decoding corporate jargon.
 */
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
 * Displays the company's journey in two switchable views:
 * 1. Year-by-Year Chapters (narrative flow grouped by Indian financial year)
 * 2. Chronological Filings Ledger (searchable, filterable, paginated table/cards)
 */
export default function YearTimeline({
  chapters,
  filings,
  loanAnalysis,
  unitMode,
  selectedFy,
  onSelectFy,
}) {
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

  // Filter chapters for search query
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

  // Filter individual ledger filings by category and search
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

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      {/* Header & View Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-950 sm:text-xl">
            Year-by-Year Company Story
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
            {chapters.length} financial {chapters.length === 1 ? 'year' : 'years'} ·{' '}
            {filings.length} cleaned filings in chronological order.
          </p>
        </div>

        <div className="inline-flex self-start rounded-lg border border-slate-200 bg-slate-100 p-0.5">
          <button
            type="button"
            onClick={() => setViewMode('chapters')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              viewMode === 'chapters'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Year Chapters
          </button>
          <button
            type="button"
            onClick={() => setViewMode('ledger')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              viewMode === 'ledger'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Filings ({filings.length})
          </button>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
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
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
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
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  categoryFilter === cat.id
                    ? 'bg-blue-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* View 1: Year-by-Year Chapters */}
      {viewMode === 'chapters' ? (
        filteredChapters.length === 0 ? (
          <p className="mt-6 text-center text-sm text-slate-500">
            No financial years match &ldquo;{searchQuery}&rdquo;.
          </p>
        ) : (
          <div className="mt-5 space-y-3.5">
            {displayedChapters.map((chapter) => {
              const fin = chapter.financial;
              const isSelected = selectedFy === chapter.financialYear;

              return (
                <article
                  key={chapter.financialYear}
                  onClick={() => onSelectFy(chapter.financialYear)}
                  className={`rounded-xl border p-4 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-blue-400 bg-blue-50/40'
                      : fin?.isMissing
                      ? 'border-dashed border-amber-300 bg-amber-50/30 hover:bg-amber-50/50'
                      : 'border-slate-200 bg-slate-50/40 hover:bg-slate-50'
                  }`}
                >
                  {/* Chapter Title Row */}
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white tabular-nums">
                        <CalendarDays className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
                        FY {chapter.financialYear}
                      </span>

                      {fin?.isMissing && (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                          Missing Accounts
                        </span>
                      )}
                      {fin?.isRevised && (
                        <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-semibold text-blue-800">
                          Revised Accounts
                        </span>
                      )}
                      {fin?.suspectedUnitError && (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                          Unit Typo Flagged
                        </span>
                      )}
                    </div>

                    {/* Financial metric summary on right */}
                    {fin && !fin.isMissing && (
                      <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
                        <span>
                          <span className="text-slate-500">Rev </span>
                          <strong className="font-bold text-slate-950">
                            {formatFromLakhs(fin.revenueLakhs, unitMode)}
                          </strong>
                          {fin.revenueGrowthPct !== null && (
                            <span
                              className={`ml-1 font-semibold ${
                                fin.revenueGrowthPct >= 0 ? 'text-emerald-700' : 'text-rose-700'
                              }`}
                            >
                              ({formatPercent(fin.revenueGrowthPct, { showPlus: true })})
                            </span>
                          )}
                        </span>
                        <span className="text-slate-300">|</span>
                        <span>
                          <span className="text-slate-500">Profit </span>
                          <strong
                            className={`font-bold ${
                              fin.profitLakhs < 0 ? 'text-rose-700' : 'text-emerald-700'
                            }`}
                          >
                            {formatFromLakhs(fin.profitLakhs, unitMode)}
                          </strong>
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Corporate events within this year */}
                  {chapter.events.length > 0 && (
                    <ul className="mt-3 space-y-1.5 border-t border-slate-200/70 pt-3">
                      {chapter.events.map((ev) => (
                        <li
                          key={`${ev.id}-${ev.filed}-${ev.form}`}
                          className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs leading-relaxed text-slate-700"
                        >
                          <span className="shrink-0 font-mono text-[11px] font-semibold text-slate-500">
                            {ev.id}
                          </span>
                          <span className="shrink-0 text-[11px] text-slate-400">
                            {formatDisplayDate(ev.filed)}
                          </span>
                          <span
                            className={`shrink-0 rounded px-1.5 py-0.5 text-[10.5px] font-semibold ${
                              ev.isParadox
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-white text-slate-700 ring-1 ring-slate-200'
                            }`}
                          >
                            {ev.form}
                          </span>
                          <span className="min-w-0 flex-1 break-words text-slate-800">
                            {describeEvent(ev, unitMode)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Warnings associated with this chapter */}
                  {chapter.warnings.length > 0 && (
                    <div className="mt-2.5 space-y-1">
                      {chapter.warnings.map((warn, wIdx) => (
                        <p
                          key={wIdx}
                          className="flex items-start gap-1.5 text-[11.5px] font-medium text-amber-800"
                        >
                          <AlertTriangle
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600"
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

            {/* Pagination control for very long multi-decade datasets */}
            {filteredChapters.length > visibleChapters && (
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setVisibleChapters((c) => c + PAGE_SIZE_CHAPTERS)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  Show {Math.min(PAGE_SIZE_CHAPTERS, filteredChapters.length - visibleChapters)}{' '}
                  more years ({filteredChapters.length - visibleChapters} remaining)
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleChapters(filteredChapters.length)}
                  className="text-xs font-semibold text-blue-800 hover:underline cursor-pointer"
                >
                  Show all
                </button>
              </div>
            )}
          </div>
        )
      ) : /* View 2: Chronological Filings Ledger */
      filteredFilings.length === 0 ? (
        <p className="mt-6 text-center text-sm text-slate-500">
          No filings match your search or filter.
        </p>
      ) : (
        <div className="mt-5 space-y-2">
          {displayedFilings.map((ev) => {
            const isParadox = paradoxIds.has(ev.id);
            const category = getCategoryForForm(ev.formKey);
            const Icon =
              category === 'loans' ? Landmark : category === 'governance' ? Users : FileText;

            return (
              <div
                key={`${ev.id}-${ev.sourceIndex}`}
                className={`flex flex-col gap-2 rounded-xl border p-3.5 sm:flex-row sm:items-center sm:justify-between ${
                  isParadox ? 'border-rose-300 bg-rose-50/40' : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-800">{ev.id}</span>
                      <span className="text-xs font-semibold text-slate-900">{ev.form}</span>
                      <span className="text-xs text-slate-500">{formatDisplayDate(ev.filed)}</span>
                      {ev.financialYear && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-medium text-slate-600">
                          FY {ev.financialYear}
                        </span>
                      )}
                      {ev.dateFormat !== 'iso' && (
                        <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-blue-800">
                          Date parsed from {ev.rawFiled}
                        </span>
                      )}
                      {isParadox && (
                        <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10.5px] font-bold text-rose-800">
                          Timeline Paradox
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-700 break-words">
                      {describeEvent(ev, unitMode)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}

          {filteredFilings.length > visibleLedgerCount && (
            <div className="flex items-center justify-center gap-3 pt-3">
              <button
                type="button"
                onClick={() => setVisibleLedgerCount((c) => c + PAGE_SIZE_LEDGER)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
                Load {Math.min(PAGE_SIZE_LEDGER, filteredFilings.length - visibleLedgerCount)} more
                filings ({filteredFilings.length - visibleLedgerCount} remaining)
              </button>
              <button
                type="button"
                onClick={() => setVisibleLedgerCount(filteredFilings.length)}
                className="text-xs font-semibold text-blue-800 hover:underline cursor-pointer"
              >
                Show all
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
