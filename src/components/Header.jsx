import { FileJson2, ShieldCheck } from 'lucide-react';

const UNIT_OPTIONS = [
  { id: 'auto', label: 'Auto (Cr/L)' },
  { id: 'lakhs', label: '₹ Lakhs' },
  { id: 'crores', label: '₹ Crores' },
];

/**
 * Sticky top navigation designed to match a live filesure.in product page.
 * Keeps unit switching and the JSON edge-case tester one tap away on mobile and desktop.
 */
export default function Header({
  unitMode,
  onUnitModeChange,
  onOpenInspector,
  activePresetLabel,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand lockup */}
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-900 text-white shadow-xs">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-base font-extrabold tracking-tight text-slate-900">
                FileSure
              </span>
              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-blue-800 uppercase">
                Company Story
              </span>
            </div>
            <p className="hidden truncate text-xs text-slate-500 sm:block">
              MCA filings distilled for owners, CAs &amp; legal teams
            </p>
          </div>
        </div>

        {/* Display scale switcher & JSON inspector button */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div
            className="inline-flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5"
            role="group"
            aria-label="Currency display unit"
          >
            {UNIT_OPTIONS.map((opt) => {
              const active = unitMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUnitModeChange(opt.id)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenInspector}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-xs transition-colors hover:border-blue-400 hover:bg-blue-50/60 hover:text-blue-900 cursor-pointer"
            title="View, edit, or test empty / malformed / long JSON inputs"
          >
            <FileJson2 className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
            <span>JSON &amp; Edge Cases</span>
            {activePresetLabel && activePresetLabel !== 'Tarangini (Default)' && (
              <span className="hidden rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 md:inline">
                Custom
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
