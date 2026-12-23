import { AlertOctagon, ArrowRight, CheckCircle2, Coins, Landmark, Users } from 'lucide-react';
import {
  formatCount,
  formatCurrencyINR,
  formatDisplayDate,
  formatExactINR,
} from '../utils/formatters.js';

/**
 * Governance & Debt section styled in the Teal Treasury cream/white/deep-teal palette.
 * Displays full board tenure, equity raises, shareholder gaps, and loan paradox details.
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
    <section className="ttl-sec border-t border-[#e2e0d6] py-16">
      <div className="ttl-wrap">
        <div className="ttl-label mb-3">Leadership &amp; Capital Structure</div>
        <h2 className="ttl-h2 text-[#10292d]">
          Directors, shareholders &amp; <span className="ttl-gold">debt history</span>
        </h2>

        <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Left Card: Board & Equity */}
          <div className="min-w-0 rounded-2xl border border-[#e2e0d6] bg-white p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-[#0f3238]" aria-hidden="true" />
              <h3 className="text-base font-medium text-[#10292d]">
                Board of Directors &amp; Ownership
              </h3>
            </div>

            {directors.length === 0 ? (
              <p className="mt-3 text-xs text-[#66726f]">No director filings found.</p>
            ) : (
              <ul className="mt-4 space-y-2">
                {directors.map((dir) => {
                  const isActive = dir.status === 'active';
                  return (
                    <li
                      key={dir.name}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e2e0d6] bg-[#f5f4ee]/60 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#10292d] break-words">{dir.name}</p>
                        <p className="text-xs text-[#66726f]">
                          {dir.role}
                          {dir.joined ? ` · Joined ${formatDisplayDate(dir.joined)}` : ''}
                          {dir.left ? ` · Left ${formatDisplayDate(dir.left)}` : ''}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          isActive
                            ? 'bg-[#2f7d57]/12 text-[#2f7d57]'
                            : 'bg-[#e2e0d6]/70 text-[#66726f]'
                        }`}
                      >
                        {isActive ? 'Active' : 'Resigned'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="mt-5 border-t border-[#e2e0d6] pt-4">
              <div className="flex items-center gap-1.5">
                <Coins className="h-4 w-4 text-[#8c7b33]" aria-hidden="true" />
                <span className="ttl-k">Equity &amp; Shareholding</span>
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-[#e2e0d6] bg-[#f5f4ee]/50 p-3">
                  <p className="text-[11px] text-[#66726f]">Initial Capital</p>
                  <p className="mt-0.5 text-base font-semibold text-[#10292d] tabular-nums">
                    {initialCapitalInr ? formatCurrencyINR(initialCapitalInr, unitMode) : '—'}
                  </p>
                  {initialCapitalInr && (
                    <p className="text-[11px] text-[#66726f] tabular-nums">
                      {formatExactINR(initialCapitalInr)}
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-[#e2e0d6] bg-[#f5f4ee]/50 p-3">
                  <p className="text-[11px] text-[#66726f]">Share Allotments</p>
                  <p className="mt-0.5 text-base font-semibold text-[#10292d] tabular-nums">
                    {totalRaisedInr > 0 ? formatCurrencyINR(totalRaisedInr, unitMode) : 'None'}
                  </p>
                  {shareAllotments.length > 0 && (
                    <p className="text-[11px] text-[#66726f] tabular-nums">
                      {formatCount(totalSharesAllotted)} shares issued
                    </p>
                  )}
                </div>
              </div>

              {shareholderHistory.length > 0 && (
                <div className="mt-3 rounded-xl border border-[#e2e0d6] bg-[#f5f4ee]/50 p-3">
                  <p className="text-[11px] font-medium text-[#66726f]">
                    Shareholders (verified by Annual Returns)
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {shareholderHistory.map((item, idx) => (
                      <div key={item.id} className="flex items-center gap-2">
                        {idx > 0 && (
                          <ArrowRight className="h-3.5 w-3.5 text-[#66726f]" aria-hidden="true" />
                        )}
                        <div className="rounded-lg border border-[#e2e0d6] bg-white px-2.5 py-1 text-xs">
                          <span className="font-semibold text-[#10292d] tabular-nums">
                            {item.shareholders}
                          </span>{' '}
                          <span className="text-[#66726f]">in FY {item.financialYear}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  {missingAnnualReturnYears.length > 0 && (
                    <p className="mt-2 text-[11px] text-[#8c7b33]">
                      Annual returns are missing for {missingAnnualReturnYears.length} financial{' '}
                      {missingAnnualReturnYears.length === 1 ? 'year' : 'years'} (
                      {missingAnnualReturnYears.slice(0, 4).join(', ')}
                      {missingAnnualReturnYears.length > 4 ? '…' : ''}), leaving intermediate
                      changes unverified.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Card: Debt & Loan Facilities */}
          <div className="min-w-0 rounded-2xl border border-[#e2e0d6] bg-white p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Landmark className="h-5 w-5 text-[#0f3238]" aria-hidden="true" />
              <h3 className="text-base font-medium text-[#10292d]">Loans &amp; Charge History</h3>
            </div>

            {loanRecords.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-[#e2e0d6] bg-[#f5f4ee]/60 p-6 text-center">
                <p className="text-sm font-medium text-[#10292d]">No loan filings recorded</p>
                <p className="mt-1 text-xs text-[#66726f]">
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
                          ? 'border-[#b3412e]/35 bg-[#b3412e]/[0.04]'
                          : 'border-[#e2e0d6] bg-[#f5f4ee]/60'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#10292d] break-words">
                            {loan.lender}
                          </p>
                          <p className="mt-0.5 text-lg font-medium text-[#10292d] tabular-nums">
                            {formatCurrencyINR(loan.amountInr, unitMode)}{' '}
                            <span className="text-xs font-normal text-[#66726f]">
                              ({formatExactINR(loan.amountInr)})
                            </span>
                          </p>
                        </div>

                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            isParadox
                              ? 'bg-[#b3412e]/15 text-[#b3412e]'
                              : isRepaid
                              ? 'bg-[#2f7d57]/12 text-[#2f7d57]'
                              : 'bg-[#cdc8f6]/60 text-[#1e1a44]'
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

                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div className="rounded-lg border border-[#e2e0d6] bg-white p-2.5 text-xs">
                          <span className="ttl-k">Registered</span>
                          {loan.registered ? (
                            <p className="mt-1 font-medium text-[#10292d]">
                              {formatDisplayDate(loan.registered.filed)}{' '}
                              <span className="font-mono text-[11px] text-[#66726f]">
                                ({loan.registered.id})
                              </span>
                            </p>
                          ) : (
                            <p className="mt-1 text-[#b3412e]">No registration filing</p>
                          )}
                        </div>

                        <div
                          className={`rounded-lg border p-2.5 text-xs ${
                            isParadox
                              ? 'border-[#b3412e]/40 bg-white'
                              : 'border-[#e2e0d6] bg-white'
                          }`}
                        >
                          <span className="ttl-k">Repaid</span>
                          {loan.repaid ? (
                            <p
                              className={`mt-1 font-medium ${
                                isParadox ? 'text-[#b3412e]' : 'text-[#10292d]'
                              }`}
                            >
                              {formatDisplayDate(loan.repaid.filed)}{' '}
                              <span className="font-mono text-[11px] text-[#66726f]">
                                ({loan.repaid.id})
                              </span>
                            </p>
                          ) : (
                            <p className="mt-1 text-[#66726f]">Not yet repaid</p>
                          )}
                        </div>
                      </div>

                      {isParadox && loan.paradoxNote && (
                        <div className="mt-3 rounded-lg border border-[#b3412e]/25 bg-white p-3 text-xs leading-relaxed text-[#10292d]">
                          <p>
                            <strong className="font-semibold text-[#b3412e]">Conflict: </strong>
                            {loan.paradoxNote}
                          </p>
                          {loan.idClue && (
                            <p className="mt-1.5 text-[#66726f]">
                              <strong className="font-semibold text-[#8c7b33]">
                                Forensic clue:{' '}
                              </strong>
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
        </div>
      </div>
    </section>
  );
}
