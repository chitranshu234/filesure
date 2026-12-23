import { AlertOctagon, ArrowRight, CheckCircle2, Coins, Landmark, Users } from 'lucide-react';
import {
  formatCount,
  formatCurrencyINR,
  formatDisplayDate,
  formatExactINR,
} from '../utils/formatters.js';

/**
 * Side-by-side snapshot of Leadership & Equity Capital alongside Debt / Loan Facilities.
 * Highlights the Sample Bank loan paradox and missing Annual Return gaps transparently.
 */
export default function GovernanceAndDebt({
  governance,
  loanAnalysis,
  missingAnnualReturnYears,
  unitMode,
}) {
  const {
    directors,
    shareAllotments,
    shareholderHistory,
    initialCapitalInr,
    totalRaisedInr,
    totalSharesAllotted,
  } = governance;

  const { loanRecords } = loanAnalysis;

  return (
    <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* Left Panel: Directors, Shareholders & Equity Capital */}
      <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-blue-800" aria-hidden="true" />
          <h2 className="text-lg font-bold tracking-tight text-slate-950">
            Leadership, Ownership &amp; Equity
          </h2>
        </div>

        {/* Directors list */}
        <div className="mt-4">
          <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
            Board of Directors
          </h3>
          {directors.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">No director filings found.</p>
          ) : (
            <ul className="mt-2.5 space-y-2">
              {directors.map((dir) => {
                const isActive = dir.status === 'active';
                return (
                  <li
                    key={dir.name}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 break-words">{dir.name}</p>
                      <p className="text-xs text-slate-600">
                        {dir.role}
                        {dir.joined ? ` · Joined ${formatDisplayDate(dir.joined)}` : ''}
                        {dir.left ? ` · Left ${formatDisplayDate(dir.left)}` : ''}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        isActive
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {isActive ? 'Active' : 'Resigned'}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Capital & Shareholding */}
        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="flex items-center gap-1.5">
            <Coins className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
              Capital &amp; Shareholder Checkpoints
            </h3>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3">
              <p className="text-[11px] font-medium text-slate-500">Initial Capital</p>
              <p className="mt-0.5 text-base font-extrabold text-slate-900 tabular-nums">
                {initialCapitalInr ? formatCurrencyINR(initialCapitalInr, unitMode) : '—'}
              </p>
              {initialCapitalInr && (
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {formatExactINR(initialCapitalInr)}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3">
              <p className="text-[11px] font-medium text-slate-500">Share Allotments</p>
              <p className="mt-0.5 text-base font-extrabold text-slate-900 tabular-nums">
                {totalRaisedInr > 0 ? formatCurrencyINR(totalRaisedInr, unitMode) : 'None'}
              </p>
              {shareAllotments.length > 0 && (
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {formatCount(totalSharesAllotted)} shares issued
                </p>
              )}
            </div>
          </div>

          {shareholderHistory.length > 0 && (
            <div className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3">
              <p className="text-[11px] font-semibold text-slate-600">
                Shareholders (per filed Annual Returns)
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {shareholderHistory.map((item, idx) => (
                  <div key={item.id} className="flex items-center gap-2">
                    {idx > 0 && (
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    )}
                    <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs">
                      <span className="font-bold text-slate-900 tabular-nums">
                        {item.shareholders}
                      </span>{' '}
                      <span className="text-slate-500">in FY {item.financialYear}</span>
                    </div>
                  </div>
                ))}
              </div>
              {missingAnnualReturnYears.length > 0 && (
                <p className="mt-2 text-[11px] text-amber-800">
                  Note: Annual returns were missing for {missingAnnualReturnYears.length} financial{' '}
                  {missingAnnualReturnYears.length === 1 ? 'year' : 'years'} (
                  {missingAnnualReturnYears.slice(0, 4).join(', ')}
                  {missingAnnualReturnYears.length > 4 ? '…' : ''}), so intermediate shareholder
                  changes cannot be dated precisely.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Panel: Debt & Loan Facilities */}
      <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex items-center gap-2">
          <Landmark className="h-5 w-5 text-blue-800" aria-hidden="true" />
          <h2 className="text-lg font-bold tracking-tight text-slate-950">
            Loans &amp; Charge History
          </h2>
        </div>

        {loanRecords.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
            <p className="text-sm font-medium text-slate-700">No loan filings recorded</p>
            <p className="mt-1 text-xs text-slate-500">
              No Loan registered or Loan repaid forms appear in this dataset.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3.5">
            {loanRecords.map((loan, idx) => {
              const isParadox = loan.status === 'paradox';
              const isRepaid = loan.status === 'repaid';

              return (
                <div
                  key={`${loan.lender}-${idx}`}
                  className={`rounded-xl border p-4 ${
                    isParadox
                      ? 'border-rose-300 bg-rose-50/50'
                      : 'border-slate-200 bg-slate-50/70'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-950 break-words">{loan.lender}</p>
                      <p className="mt-0.5 text-lg font-extrabold text-slate-950 tabular-nums">
                        {formatCurrencyINR(loan.amountInr, unitMode)}{' '}
                        <span className="text-xs font-normal text-slate-500">
                          ({formatExactINR(loan.amountInr)})
                        </span>
                      </p>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        isParadox
                          ? 'bg-rose-100 text-rose-800'
                          : isRepaid
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {isParadox ? (
                        <>
                          <AlertOctagon className="h-3 w-3" aria-hidden="true" />
                          Timeline Paradox
                        </>
                      ) : isRepaid ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          Repaid
                        </>
                      ) : (
                        'Active Charge'
                      )}
                    </span>
                  </div>

                  {/* Registration vs Repayment comparison */}
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs">
                      <span className="font-semibold text-slate-500 uppercase">Registered</span>
                      {loan.registered ? (
                        <p className="mt-1 font-bold text-slate-900">
                          {formatDisplayDate(loan.registered.filed)}{' '}
                          <span className="font-mono text-[11px] font-normal text-slate-500">
                            ({loan.registered.id})
                          </span>
                        </p>
                      ) : (
                        <p className="mt-1 text-rose-700">No registration filing</p>
                      )}
                    </div>

                    <div
                      className={`rounded-lg border p-2.5 text-xs ${
                        isParadox ? 'border-rose-300 bg-white' : 'border-slate-200 bg-white'
                      }`}
                    >
                      <span className="font-semibold text-slate-500 uppercase">Repaid</span>
                      {loan.repaid ? (
                        <p
                          className={`mt-1 font-bold ${
                            isParadox ? 'text-rose-700' : 'text-slate-900'
                          }`}
                        >
                          {formatDisplayDate(loan.repaid.filed)}{' '}
                          <span className="font-mono text-[11px] font-normal text-slate-500">
                            ({loan.repaid.id})
                          </span>
                        </p>
                      ) : (
                        <p className="mt-1 text-slate-500">Not yet repaid</p>
                      )}
                    </div>
                  </div>

                  {isParadox && loan.paradoxNote && (
                    <div className="mt-3 rounded-lg border border-rose-200 bg-white p-3 text-xs leading-relaxed text-rose-950">
                      <p>
                        <strong className="font-bold">Conflict: </strong>
                        {loan.paradoxNote}
                      </p>
                      {loan.idClue && (
                        <p className="mt-1.5 text-slate-700">
                          <strong className="font-semibold text-slate-900">Forensic clue: </strong>
                          {loan.idClue}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
