import { AlertCircle, FileJson2, Inbox, RotateCcw } from 'lucide-react';

/**
 * Clean, helpful fallback UI shown whenever the JSON input is blank,
 * contains zero filings, has syntax errors, or has an unexpected shape.
 */
export default function EmptyAndErrorStates({ analysis, onOpenInspector, onResetToDefault }) {
  const isError = analysis.status === 'error';

  return (
    <section className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs sm:p-10">
      <div
        className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl ${
          isError ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'
        }`}
      >
        {isError ? (
          <AlertCircle className="h-6 w-6" aria-hidden="true" />
        ) : (
          <Inbox className="h-6 w-6" aria-hidden="true" />
        )}
      </div>

      <h1 className="mt-4 text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">
        {isError
          ? 'Could Not Build Story From Input'
          : analysis.company
          ? `${analysis.company} Has No Filings Yet`
          : 'No Filings Data Loaded'}
      </h1>

      <p className="mt-2 text-sm leading-relaxed text-slate-600">{analysis.message}</p>

      {analysis.detail && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 text-left font-mono text-xs text-rose-900 break-words">
          {analysis.detail}
        </div>
      )}

      {/* Show an example schema hint when structure or syntax failed */}
      <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left">
        <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
          Expected JSON Format
        </p>
        <pre className="mt-2 overflow-x-auto font-mono text-[11.5px] leading-relaxed text-slate-700">
{`{
  "company": "Tarangini Packaging Private Limited",
  "filings": [
    { "id": "S1001", "form": "Incorporation", "filed": "2016-07-11", "capital_inr": 100000 },
    { "id": "S1014", "form": "Accounts", "filed": "2017-10-28", "financial_year": "2016-17", "unit": "rupees", "revenue": 1840000, "profit": -310000 }
  ]
}`}
        </pre>
      </div>

      <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
        <button
          type="button"
          onClick={onResetToDefault}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800 cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Load Tarangini Packaging (Sample)
        </button>
        <button
          type="button"
          onClick={onOpenInspector}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 cursor-pointer"
        >
          <FileJson2 className="h-4 w-4 text-blue-700" aria-hidden="true" />
          Edit Input JSON
        </button>
      </div>
    </section>
  );
}
