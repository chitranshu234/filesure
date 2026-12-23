import { useEffect, useState } from 'react';
import { CheckCircle2, FileUp, Trash2, X, AlertCircle } from 'lucide-react';
import { EDGE_CASE_PRESETS } from '../data/sampleFilings.js';
import { parseAndCleanInput } from '../utils/filingParser.js';

/**
 * Slide-over drawer allowing anyone to inspect the raw JSON behind the page,
 * paste custom filings, upload a .json file, or trigger 1-click edge-case tests
 * (empty, malformed syntax, partial corruption, or 100+ long dataset).
 */
export default function JsonInspectorModal({
  isOpen,
  rawJsonText,
  activePresetLabel,
  onApplyRawJson,
  onClose,
}) {
  const [draftText, setDraftText] = useState(rawJsonText);

  // Sync draft text whenever the modal opens or external preset updates
  useEffect(() => {
    if (isOpen) {
      setDraftText(rawJsonText);
    }
  }, [isOpen, rawJsonText]);

  if (!isOpen) return null;

  const liveCheck = parseAndCleanInput(draftText);

  const handlePresetClick = (preset) => {
    const text = preset.getRawText();
    setDraftText(text);
    onApplyRawJson(text, preset.label);
  };

  const handleClearBlank = () => {
    setDraftText('');
    onApplyRawJson('', 'Blank Input');
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = String(event.target?.result || '');
      setDraftText(content);
      onApplyRawJson(content, file.name);
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="JSON Input and Edge-Case Inspector"
    >
      {/* Clickable backdrop */}
      <div className="hidden flex-1 sm:block" onClick={onClose} />

      {/* Drawer body */}
      <div className="flex h-full w-full flex-col bg-white shadow-2xl sm:max-w-xl">
        {/* Top Bar */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-950">JSON Input &amp; Edge-Case Tester</h2>
            <p className="text-xs text-slate-500">
              Active source: <strong className="text-slate-700">{activePresetLabel}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            aria-label="Close JSON drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* One-Click Presets */}
        <div className="border-b border-slate-200 bg-slate-50/80 px-5 py-3.5">
          <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            Quick Edge-Case Presets (Applies Immediately)
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {EDGE_CASE_PRESETS.map((preset) => {
              const isActive = activePresetLabel === preset.label;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePresetClick(preset)}
                  title={preset.description}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'border-blue-700 bg-blue-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50/50'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleClearBlank}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                activePresetLabel === 'Blank Input'
                  ? 'border-rose-700 bg-rose-700 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-rose-300 hover:text-rose-700'
              }`}
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              Blank String
            </button>
          </div>
        </div>

        {/* Live Validation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-2.5 text-xs">
          {liveCheck.status === 'ok' ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Valid · {liveCheck.cleanedCount} clean filings
              {liveCheck.duplicateCount > 0 ? ` (${liveCheck.duplicateCount} duplicate)` : ''}
              {liveCheck.rejectedRows.length > 0
                ? ` · ${liveCheck.rejectedRows.length} broken rows quarantined`
                : ''}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-medium text-amber-800">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{liveCheck.message}</span>
            </span>
          )}

          <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-blue-800 hover:underline">
            <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Upload .json</span>
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>

        {/* JSON Textarea */}
        <div className="flex-1 overflow-hidden p-4 sm:p-5">
          <textarea
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            spellCheck={false}
            placeholder="Paste company filings JSON here…"
            className="h-full w-full resize-none rounded-xl border border-slate-300 bg-slate-950 p-3.5 font-mono text-xs leading-relaxed text-slate-100 focus:border-blue-500 focus:outline-none"
          />
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onApplyRawJson(draftText, 'Custom JSON');
              onClose();
            }}
            className="rounded-xl bg-blue-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
          >
            Apply JSON to Story
          </button>
        </div>
      </div>
    </div>
  );
}
