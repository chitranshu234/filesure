import { AlertCircle, FileJson2, Inbox, RotateCcw } from 'lucide-react';

/**
 * Clean, helpful fallback UI styled in the Teal Treasury palette whenever
 * the JSON input is blank, contains zero filings, has syntax errors, or has an unexpected shape.
 */
export default function EmptyAndErrorStates({ analysis, onOpenInspector, onResetToDefault }) {
  const isError = analysis.status === 'error';

  return (
    <section className="mx-auto my-12 max-w-2xl px-4">
      <div className="rounded-2xl border border-[#e2e0d6] bg-white p-6 text-center sm:p-10">
        <div
          className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl ${
            isError ? 'bg-[#b3412e]/12 text-[#b3412e]' : 'bg-[#f5f4ee] text-[#10292d]'
          }`}
        >
          {isError ? (
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          ) : (
            <Inbox className="h-6 w-6" aria-hidden="true" />
          )}
        </div>

        <h1 className="mt-4 text-2xl font-normal tracking-tight text-[#10292d] sm:text-3xl">
          {isError
            ? 'Could Not Build Story From Input'
            : analysis.company
            ? `${analysis.company} Has No Filings Yet`
            : 'No Filings Data Loaded'}
        </h1>

        <p className="mt-2 text-sm leading-relaxed text-[#66726f]">{analysis.message}</p>

        {analysis.detail && (
          <div className="mt-4 rounded-xl border border-[#b3412e]/30 bg-[#b3412e]/[0.05] p-3.5 text-left font-mono text-xs text-[#b3412e] break-words">
            {analysis.detail}
          </div>
        )}

        <div className="mt-5 rounded-xl border border-[#e2e0d6] bg-[#f5f4ee] p-4 text-left">
          <p className="ttl-k">Expected JSON Format</p>
          <pre className="mt-2 overflow-x-auto font-mono text-[11.5px] leading-relaxed text-[#10292d]">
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
          <button type="button" onClick={onResetToDefault} className="ttl-btn ttl-btn-dark">
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Load Tarangini Packaging (Sample)
          </button>
          <button type="button" onClick={onOpenInspector} className="ttl-btn ttl-btn-ghost">
            <FileJson2 className="h-4 w-4 text-[#8c7b33]" aria-hidden="true" />
            Edit Input JSON
          </button>
        </div>
      </div>
    </section>
  );
}
