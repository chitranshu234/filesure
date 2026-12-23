import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, FileUp, Trash2, X } from 'lucide-react';
import { EDGE_CASE_PRESETS } from '../data/sampleFilings.js';
import { parseAndCleanInput } from '../utils/filingParser.js';

/**
 * Slide-over drawer styled in the Teal Treasury palette allowing anyone to inspect raw JSON,
 * paste custom filings, upload a .json file, or trigger 1-click edge-case tests.
 */
export default function JsonInspectorModal({
  isOpen,
  rawJsonText,
  activePresetLabel,
  onApplyRawJson,
  onClose,
}) {
  const [draftText, setDraftText] = useState(rawJsonText);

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
      className="fixed inset-0 z-50 flex justify-end bg-[#0c2f35]/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="JSON Input and Edge-Case Inspector"
    >
      <div className="hidden flex-1 sm:block" onClick={onClose} />

      <div className="flex h-full w-full flex-col bg-[#f5f4ee] shadow-2xl sm:max-w-xl">
        <div className="flex items-center justify-between border-b border-[#e2e0d6] bg-white px-5 py-4">
          <div>
            <h2 className="text-base font-medium text-[#10292d]">
              JSON Input &amp; Edge-Case Tester
            </h2>
            <p className="text-xs text-[#66726f]">
              Active source: <strong className="text-[#10292d]">{activePresetLabel}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#66726f] hover:bg-[#f5f4ee] hover:text-[#10292d] cursor-pointer"
            aria-label="Close JSON drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-[#e2e0d6] bg-[#f5f4ee] px-5 py-3.5">
          <p className="ttl-k">Quick Edge-Case Presets (Applies Immediately)</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {EDGE_CASE_PRESETS.map((preset) => {
              const isActive = activePresetLabel === preset.label;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePresetClick(preset)}
                  title={preset.description}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'border-[#0f3238] bg-[#0f3238] text-white'
                      : 'border-[#e2e0d6] bg-white text-[#10292d] hover:border-[#8c7b33]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleClearBlank}
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                activePresetLabel === 'Blank Input'
                  ? 'border-[#b3412e] bg-[#b3412e] text-white'
                  : 'border-[#e2e0d6] bg-white text-[#10292d] hover:border-[#b3412e]'
              }`}
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              Blank String
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2e0d6] bg-white px-5 py-2.5 text-xs">
          {liveCheck.status === 'ok' ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-[#2f7d57]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Valid · {liveCheck.cleanedCount} clean filings
              {liveCheck.duplicateCount > 0 ? ` (${liveCheck.duplicateCount} duplicate)` : ''}
              {liveCheck.rejectedRows.length > 0
                ? ` · ${liveCheck.rejectedRows.length} broken quarantined`
                : ''}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-medium text-[#8c7b33]">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{liveCheck.message}</span>
            </span>
          )}

          <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[#0f3238] underline underline-offset-2">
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

        <div className="flex-1 overflow-hidden p-4 sm:p-5">
          <textarea
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            spellCheck={false}
            placeholder="Paste company filings JSON here…"
            className="h-full w-full resize-none rounded-xl border border-[#e2e0d6] bg-[#0c2f35] p-3.5 font-mono text-xs leading-relaxed text-[#eef2ec] focus:border-[#8c7b33] focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[#e2e0d6] bg-white px-5 py-3.5">
          <button type="button" onClick={onClose} className="ttl-btn ttl-btn-ghost ttl-btn-sm">
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onApplyRawJson(draftText, 'Custom JSON');
              onClose();
            }}
            className="ttl-btn ttl-btn-dark ttl-btn-sm"
          >
            Apply JSON to Story
          </button>
        </div>
      </div>
    </div>
  );
}
