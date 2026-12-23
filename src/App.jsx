import { useMemo, useState } from 'react';
import { OFFICIAL_FILINGS } from './data/sampleFilings.js';
import { analyzeCompanyFilings } from './utils/filingAnalyzer.js';
import Header from './components/Header.jsx';
import StoryHero from './components/StoryHero.jsx';
import FinancialChart from './components/FinancialChart.jsx';
import DataHygieneSection from './components/DataHygieneSection.jsx';
import GovernanceAndDebt from './components/GovernanceAndDebt.jsx';
import YearTimeline from './components/YearTimeline.jsx';
import EmptyAndErrorStates from './components/EmptyAndErrorStates.jsx';
import JsonInspectorModal from './components/JsonInspectorModal.jsx';

const INITIAL_JSON_TEXT = JSON.stringify(OFFICIAL_FILINGS, null, 2);

/**
 * Root application component coordinating:
 * - Active filings JSON input (defaults to Tarangini Packaging Private Limited)
 * - Global currency unit preference ('auto' | 'lakhs' | 'crores')
 * - Suspected FY 2023-24 unit-error auto-fix toggle
 * - Cross-highlighting between the Financial Chart and Year-by-Year Chapters
 */
export default function App() {
  const [rawJsonText, setRawJsonText] = useState(INITIAL_JSON_TEXT);
  const [activePresetLabel, setActivePresetLabel] = useState('Tarangini (Default)');
  const [unitMode, setUnitMode] = useState('auto');
  const [applyUnitFix, setApplyUnitFix] = useState(true);
  const [selectedFy, setSelectedFy] = useState(null);
  const [isInspectorOpen, setIsInspectorOpen] = useState(false);

  const analysis = useMemo(
    () => analyzeCompanyFilings(rawJsonText, { applyUnitFix }),
    [rawJsonText, applyUnitFix]
  );

  const handleApplyRawJson = (nextText, presetLabel = 'Custom JSON') => {
    setRawJsonText(nextText);
    setActivePresetLabel(presetLabel);
    setSelectedFy(null);
  };

  const handleResetToDefault = () => {
    setRawJsonText(INITIAL_JSON_TEXT);
    setActivePresetLabel('Tarangini (Default)');
    setApplyUnitFix(true);
    setSelectedFy(null);
  };

  const handleJumpToHygiene = () => {
    const el = document.getElementById('data-hygiene');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Header
        unitMode={unitMode}
        onUnitModeChange={setUnitMode}
        onOpenInspector={() => setIsInspectorOpen(true)}
        activePresetLabel={activePresetLabel}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {analysis.status !== 'ok' ? (
          <EmptyAndErrorStates
            analysis={analysis}
            onOpenInspector={() => setIsInspectorOpen(true)}
            onResetToDefault={handleResetToDefault}
          />
        ) : (
          <>
            <StoryHero
              analysis={analysis}
              unitMode={unitMode}
              onJumpToHygiene={handleJumpToHygiene}
            />

            <FinancialChart
              financialSeries={analysis.financialSeries}
              unitMode={unitMode}
              applyUnitFix={applyUnitFix}
              hasSuspectedUnitError={analysis.hasSuspectedUnitError}
              onToggleUnitFix={() => setApplyUnitFix((prev) => !prev)}
              selectedFy={selectedFy}
              onSelectFy={setSelectedFy}
            />

            <YearTimeline
              chapters={analysis.chapters}
              filings={analysis.filings}
              loanAnalysis={analysis.loanAnalysis}
              unitMode={unitMode}
              selectedFy={selectedFy}
              onSelectFy={setSelectedFy}
            />

            <GovernanceAndDebt
              governance={analysis.governance}
              loanAnalysis={analysis.loanAnalysis}
              missingAnnualReturnYears={analysis.missingAnnualReturnYears}
              unitMode={unitMode}
            />

            <DataHygieneSection issues={analysis.issues} />
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white/80 py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-center text-xs text-slate-500 sm:flex-row sm:px-6 sm:text-left">
          <p>
            Built for <strong className="text-slate-700">FileSure</strong> · Translating raw MCA
            filings into clear financial &amp; governance narratives.
          </p>
          <button
            type="button"
            onClick={() => setIsInspectorOpen(true)}
            className="font-semibold text-blue-800 hover:underline cursor-pointer"
          >
            Test empty, malformed, or 100+ filing JSON inputs →
          </button>
        </div>
      </footer>

      <JsonInspectorModal
        isOpen={isInspectorOpen}
        rawJsonText={rawJsonText}
        activePresetLabel={activePresetLabel}
        onApplyRawJson={handleApplyRawJson}
        onClose={() => setIsInspectorOpen(false)}
      />
    </div>
  );
}
