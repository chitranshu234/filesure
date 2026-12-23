import { useState } from 'react';
import { AlertOctagon, AlertTriangle, CheckCircle2, Info, ShieldCheck } from 'lucide-react';

const SEVERITY_META = {
  critical: {
    label: 'Critical Paradox',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
    borderClass: 'border-l-rose-600',
    Icon: AlertOctagon,
    iconColor: 'text-rose-600',
  },
  warning: {
    label: 'Data Warning',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-200',
    borderClass: 'border-l-amber-500',
    Icon: AlertTriangle,
    iconColor: 'text-amber-600',
  },
  info: {
    label: 'Normalized',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
    borderClass: 'border-l-blue-600',
    Icon: Info,
    iconColor: 'text-blue-600',
  },
};

/**
 * Displays every hidden anomaly uncovered in the raw JSON alongside
 * a transparent explanation of how the page cleaned or surfaced it.
 */
export default function DataHygieneSection({ issues }) {
  const [filter, setFilter] = useState('all');

  const counts = {
    all: issues.length,
    critical: issues.filter((i) => i.severity === 'critical').length,
    warning: issues.filter((i) => i.severity === 'warning').length,
    info: issues.filter((i) => i.severity === 'info').length,
  };

  const visibleIssues =
    filter === 'all' ? issues : issues.filter((item) => item.severity === filter);

  return (
    <section
      id="data-hygiene"
      className="scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-blue-800" aria-hidden="true" />
            <h2 className="text-lg font-bold tracking-tight text-slate-950 sm:text-xl">
              Problems Found in the Data &amp; How We Handled Them
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Raw corporate filings often contain typos, duplicate submissions, mixed units, and
            missing years. Every automatic adjustment is documented below.
          </p>
        </div>

        {/* Severity Filter Pills */}
        {issues.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: `All (${counts.all})` },
              { id: 'critical', label: `Critical (${counts.critical})` },
              { id: 'warning', label: `Warnings (${counts.warning})` },
              { id: 'info', label: `Normalized (${counts.info})` },
            ]
              .filter((tab) => tab.id === 'all' || counts[tab.id] > 0)
              .map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    filter === tab.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
          </div>
        )}
      </div>

      {issues.length === 0 ? (
        <div className="mt-5 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-emerald-900">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>
            No duplicates, missing years, date-format mismatches, or timeline contradictions were
            detected in these filings.
          </span>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {visibleIssues.map((issue) => {
            const meta = SEVERITY_META[issue.severity] || SEVERITY_META.info;
            const Icon = meta.Icon;

            return (
              <article
                key={issue.id}
                className={`flex flex-col justify-between rounded-xl border border-slate-200 border-l-4 ${meta.borderClass} bg-slate-50/50 p-4`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
                    >
                      <Icon className={`h-3 w-3 ${meta.iconColor}`} aria-hidden="true" />
                      {meta.label}
                    </span>

                    {issue.affectedIds?.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {issue.affectedIds.slice(0, 4).map((aid) => (
                          <span
                            key={aid}
                            className="rounded bg-white px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-slate-600 ring-1 ring-slate-200"
                          >
                            {aid}
                          </span>
                        ))}
                        {issue.affectedIds.length > 4 && (
                          <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10.5px] text-slate-500 ring-1 ring-slate-200">
                            +{issue.affectedIds.length - 4} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <h3 className="mt-2.5 text-sm font-bold text-slate-950 break-words">
                    {issue.title}
                  </h3>

                  <p className="mt-1.5 text-xs leading-relaxed text-slate-700 break-words">
                    <strong className="font-semibold text-slate-900">What we found: </strong>
                    {issue.whatWeFound}
                  </p>
                </div>

                <div className="mt-3 rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-xs leading-relaxed text-slate-700 break-words">
                  <strong className="font-semibold text-blue-900">How we handled it: </strong>
                  {issue.howHandled}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
