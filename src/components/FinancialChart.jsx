import { useState, useMemo } from 'react';
import { AlertCircle, CheckCircle2, Info, Sparkles } from 'lucide-react';
import {
  formatDisplayDate,
  formatFromLakhs,
  formatPercent,
  formatRawReported,
} from '../utils/formatters.js';

/**
 * Custom responsive SVG chart showing Revenue and Net Profit/Loss year by year.
 * Handles negative profits below the ₹0 baseline, explicit missing-year gap slots,
 * revised-filing markers, interactive year selection, and horizontal scaling for 25+ year datasets.
 */
export default function FinancialChart({
  financialSeries,
  unitMode,
  applyUnitFix,
  hasSuspectedUnitError,
  onToggleUnitFix,
  selectedFy,
  onSelectFy,
}) {
  const [hoveredFy, setHoveredFy] = useState(null);

  const validEntries = useMemo(
    () => financialSeries.filter((item) => !item.isMissing),
    [financialSeries]
  );

  const suspectYears = useMemo(
    () => financialSeries.filter((item) => Boolean(item.suspectedUnitError)),
    [financialSeries]
  );
  const firstSuspect = suspectYears[0] || null;

  // Pick a sensible active detail card: hovered/selected year, or default to latest valid year
  const activeFy = hoveredFy || selectedFy || validEntries[validEntries.length - 1]?.financialYear;
  const activeEntry =
    financialSeries.find((item) => item.financialYear === activeFy) ||
    validEntries[validEntries.length - 1] ||
    null;

  if (financialSeries.length === 0) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-bold text-slate-900">Revenue &amp; Profit Over Time</h2>
        <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
          <p className="text-sm font-medium text-slate-700">
            No <code className="font-mono text-xs">Accounts</code> filings are present in this
            dataset yet.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Once audited accounts are filed, revenue and profit trends will appear here.
          </p>
        </div>
      </section>
    );
  }

  // Compute SVG geometry and clean rounded Y-axis bounds (supporting negative profits)
  const svgHeight = 300;
  const padTop = 28;
  const padBottom = 42;
  const padLeft = 80;
  const padRight = 24;
  const plotHeight = svgHeight - padTop - padBottom;

  const colCount = financialSeries.length;
  const slotWidth = colCount > 10 ? 74 : 84;
  const svgWidth = Math.max(640, padLeft + padRight + colCount * slotWidth);
  const plotWidth = svgWidth - padLeft - padRight;
  const colWidth = plotWidth / colCount;

  const allValues = validEntries.flatMap((d) => [d.revenueLakhs, d.profitLakhs]);
  const rawMax = Math.max(10, ...allValues);
  const rawMin = Math.min(0, ...allValues);

  // Add 15% breathing room at top and bottom so labels never clip
  const maxVal = rawMax * 1.15;
  const minVal = rawMin < 0 ? rawMin * 1.25 : 0;
  const range = maxVal - minVal || 1;

  const valueToY = (val) => padTop + ((maxVal - val) / range) * plotHeight;
  const zeroY = valueToY(0);

  // Build 4 clean horizontal grid ticks including zero
  const ticks = [maxVal * 0.85, maxVal * 0.425, 0];
  if (minVal < -0.5) {
    ticks.push(minVal * 0.8);
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      {/* Header & Suspected Unit Error Toggle */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-950 sm:text-xl">
            Revenue &amp; Net Profit Over Time
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
            All rupees, lakhs, and crores figures normalized onto a single scale. Tap any year to
            inspect its source filing.
          </p>
        </div>

        {/* Legend pills */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-blue-800" />
            Revenue
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
            Profit
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-rose-600" />
            Loss
          </span>
          {hasSuspectedUnitError && (
            <span className="inline-flex items-center gap-1.5">
              <span className="bg-inferred-stripe h-2.5 w-2.5 rounded-xs border border-amber-500" />
              Inferred Unit Fix
            </span>
          )}
        </div>
      </div>

      {/* Interactive Banner when a suspected crores-vs-lakhs typo exists */}
      {hasSuspectedUnitError && firstSuspect && (
        <div className="mt-4 flex flex-col gap-3 rounded-xl border border-amber-300/90 bg-amber-50/80 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <div className="text-xs text-amber-950 sm:text-[13px]">
              <strong className="font-bold">Unit-entry anomaly detected:</strong>{' '}
              {applyUnitFix
                ? `FY ${firstSuspect.financialYear} (${firstSuspect.activeFiling.id}) was filed with unit "${firstSuspect.activeFiling.unit}" (${firstSuspect.activeFiling.rawRevenue} revenue, ${firstSuspect.activeFiling.rawProfit} profit), which looks 100× too small compared to neighboring years. Currently displaying it as ${formatFromLakhs(
                    firstSuspect.suspectedUnitError.correctedRevenueLakhs,
                    'crores'
                  )} (${formatFromLakhs(
                    firstSuspect.suspectedUnitError.correctedRevenueLakhs,
                    'lakhs'
                  )}).`
                : `Showing literal as-filed units (${formatRawReported(
                    firstSuspect.activeFiling.rawRevenue,
                    firstSuspect.activeFiling.unit
                  )} in FY ${firstSuspect.financialYear}), which creates a steep ${Math.abs(
                    firstSuspect.suspectedUnitError.literalDropPct
                  ).toFixed(1)}% drop.`}
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleUnitFix}
            className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              applyUnitFix
                ? 'border-amber-400 bg-white text-amber-950 hover:bg-amber-100'
                : 'border-blue-700 bg-blue-700 text-white hover:bg-blue-800'
            }`}
          >
            {applyUnitFix
              ? `View Literal ${formatFromLakhs(firstSuspect.reportedRevenueLakhs, 'lakhs')}`
              : `Apply ${formatFromLakhs(
                  firstSuspect.suspectedUnitError.correctedRevenueLakhs,
                  'crores'
                )} Fix`}
          </button>
        </div>
      )}

      {/* Scrollable Chart Canvas (keeps bars readable on 360px phones & 25-year datasets) */}
      <div className="mt-5 overflow-x-auto pb-2">
        <div style={{ minWidth: `${Math.max(540, svgWidth)}px` }}>
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="h-auto w-full select-none"
            role="img"
            aria-label="Year by year revenue and net profit bar chart"
          >
            <defs>
              {/* Diagonal amber hatch pattern for bars using inferred unit correction */}
              <pattern
                id="inferredPattern"
                width="8"
                height="8"
                patternTransform="rotate(45 0 0)"
                patternUnits="userSpaceOnUse"
              >
                <rect width="8" height="8" fill="#FEF3C7" />
                <line x1="0" y1="0" x2="0" y2="8" stroke="#D97706" strokeWidth="3.5" />
              </pattern>
            </defs>

            {/* Horizontal grid lines and Y-axis ticks */}
            {ticks.map((val, idx) => {
              const y = valueToY(val);
              const isZero = Math.abs(val) < 0.0001;
              return (
                <g key={idx}>
                  <line
                    x1={padLeft}
                    x2={svgWidth - padRight}
                    y1={y}
                    y2={y}
                    stroke={isZero ? '#94A3B8' : '#E2E8F0'}
                    strokeWidth={isZero ? 1.5 : 1}
                    strokeDasharray={isZero ? undefined : '3 3'}
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-500 text-[10px] font-medium tabular-nums"
                  >
                    {isZero
                      ? '₹0'
                      : formatFromLakhs(val, unitMode, {
                          decimals: Math.abs(val) >= 100 ? 0 : 1,
                        })}
                  </text>
                </g>
              );
            })}

            {/* Columns per financial year */}
            {financialSeries.map((item, idx) => {
              const colX = padLeft + idx * colWidth;
              const centerX = colX + colWidth / 2;
              const isSelected = activeEntry?.financialYear === item.financialYear;

              // Missing financial year slot (e.g. 2020-21)
              if (item.isMissing) {
                const ghostWidth = Math.min(34, colWidth * 0.52);
                const ghostHeight = plotHeight * 0.55;
                const ghostY = zeroY - ghostHeight;
                return (
                  <g
                    key={item.financialYear}
                    className="cursor-pointer"
                    onClick={() => onSelectFy(item.financialYear)}
                    onMouseEnter={() => setHoveredFy(item.financialYear)}
                    onMouseLeave={() => setHoveredFy(null)}
                  >
                    {isSelected && (
                      <rect
                        x={colX + 4}
                        y={padTop - 8}
                        width={colWidth - 8}
                        height={plotHeight + 16}
                        rx="8"
                        fill="#F8FAFC"
                        stroke="#CBD5E1"
                      />
                    )}
                    <rect
                      x={centerX - ghostWidth / 2}
                      y={ghostY}
                      width={ghostWidth}
                      height={ghostHeight}
                      rx="4"
                      fill="#F8FAFC"
                      stroke="#CBD5E1"
                      strokeWidth="1.5"
                      strokeDasharray="4 3"
                    />
                    <text
                      x={centerX}
                      y={ghostY + ghostHeight / 2 - 4}
                      textAnchor="middle"
                      className="fill-slate-400 text-[9px] font-semibold"
                    >
                      No
                    </text>
                    <text
                      x={centerX}
                      y={ghostY + ghostHeight / 2 + 8}
                      textAnchor="middle"
                      className="fill-slate-400 text-[9px] font-semibold"
                    >
                      Filing
                    </text>
                    <text
                      x={centerX}
                      y={svgHeight - 16}
                      textAnchor="middle"
                      className="fill-amber-700 text-[10px] font-bold"
                    >
                      {item.financialYear}
                    </text>
                    <text
                      x={centerX}
                      y={svgHeight - 4}
                      textAnchor="middle"
                      className="fill-amber-600 text-[8.5px] font-medium"
                    >
                      Gap
                    </text>
                  </g>
                );
              }

              const barWidth = Math.min(22, colWidth * 0.28);
              const gapBetweenBars = 3;
              const revX = centerX - barWidth - gapBetweenBars / 2;
              const profX = centerX + gapBetweenBars / 2;

              const revY = valueToY(Math.max(0, item.revenueLakhs));
              const revHeight = Math.max(3, Math.abs(zeroY - revY));

              const isLoss = item.profitLakhs < 0;
              const profY = isLoss ? zeroY : valueToY(item.profitLakhs);
              const profHeight = Math.max(3, Math.abs(valueToY(item.profitLakhs) - zeroY));

              return (
                <g
                  key={item.financialYear}
                  className="cursor-pointer"
                  onClick={() => onSelectFy(item.financialYear)}
                  onMouseEnter={() => setHoveredFy(item.financialYear)}
                  onMouseLeave={() => setHoveredFy(null)}
                >
                  {/* Selection highlight backdrop */}
                  <rect
                    x={colX + 4}
                    y={padTop - 8}
                    width={colWidth - 8}
                    height={plotHeight + 16}
                    rx="8"
                    fill={isSelected ? '#EFF6FF' : 'transparent'}
                    stroke={isSelected ? '#BFDBFE' : 'transparent'}
                  />

                  {/* Revenue Bar */}
                  <rect
                    x={revX}
                    y={revY}
                    width={barWidth}
                    height={revHeight}
                    rx="3"
                    fill={item.usingInferredUnitFix ? 'url(#inferredPattern)' : '#1E40AF'}
                    stroke={item.usingInferredUnitFix ? '#D97706' : 'none'}
                    strokeWidth={item.usingInferredUnitFix ? 1.5 : 0}
                  />

                  {/* Profit or Loss Bar */}
                  <rect
                    x={profX}
                    y={profY}
                    width={barWidth}
                    height={profHeight}
                    rx="3"
                    fill={isLoss ? '#DC2626' : '#059669'}
                    opacity={item.usingInferredUnitFix ? 0.85 : 1}
                  />

                  {/* Top value annotation above revenue bar for quick scanning */}
                  <text
                    x={centerX}
                    y={Math.min(revY, profY) - 6}
                    textAnchor="middle"
                    className={`text-[9.5px] font-semibold tabular-nums ${
                      item.usingInferredUnitFix ? 'fill-amber-800' : 'fill-slate-600'
                    }`}
                  >
                    {formatFromLakhs(item.revenueLakhs, unitMode, { decimals: 1 }).replace(
                      '₹',
                      ''
                    )}
                  </text>

                  {/* X-axis FY label */}
                  <text
                    x={centerX}
                    y={svgHeight - 16}
                    textAnchor="middle"
                    className={`text-[10.5px] tabular-nums ${
                      isSelected ? 'fill-blue-900 font-bold' : 'fill-slate-700 font-medium'
                    }`}
                  >
                    {item.financialYear}
                  </text>

                  {/* Subtle sub-tag for Revised / Suspect / Late */}
                  {(item.isRevised || item.suspectedUnitError || item.isLateFiling) && (
                    <text
                      x={centerX}
                      y={svgHeight - 4}
                      textAnchor="middle"
                      className={`text-[8.5px] font-semibold ${
                        item.suspectedUnitError ? 'fill-amber-700' : 'fill-blue-700'
                      }`}
                    >
                      {item.suspectedUnitError
                        ? item.usingInferredUnitFix
                          ? 'Fixed*'
                          : 'Typo?'
                        : item.isRevised
                        ? 'Revised'
                        : 'Late'}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Interactive Selected Year Inspector Strip */}
      {activeEntry && (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/90 p-4">
          {activeEntry.isMissing ? (
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
              <div>
                <p className="text-sm font-bold text-slate-900">
                  FY {activeEntry.financialYear} · Missing Accounts Filing
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  No Accounts statement was filed for FY {activeEntry.financialYear}. We show this
                  year explicitly as a gap so multi-year comparisons remain honest rather than
                  interpolating missing revenue or profit.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-slate-950">
                    FY {activeEntry.financialYear}
                  </span>
                  <span className="rounded bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200">
                    {activeEntry.activeFiling.id}
                  </span>
                  <span className="text-xs text-slate-500">
                    Filed {formatDisplayDate(activeEntry.activeFiling.filed)}
                  </span>
                  {activeEntry.isRevised && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-800">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      Revised Filing Used
                    </span>
                  )}
                  {activeEntry.suspectedUnitError && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                      <Info className="h-3 w-3" aria-hidden="true" />
                      {activeEntry.usingInferredUnitFix ? '100× Cr Fix Active' : 'Literal Unit'}
                    </span>
                  )}
                </div>

                <p className="mt-1 text-xs text-slate-600">
                  Reported as{' '}
                  <strong className="font-semibold text-slate-800">
                    {formatRawReported(
                      activeEntry.activeFiling.rawRevenue,
                      activeEntry.activeFiling.unit
                    )}
                  </strong>{' '}
                  revenue and{' '}
                  <strong className="font-semibold text-slate-800">
                    {formatRawReported(
                      activeEntry.activeFiling.rawProfit,
                      activeEntry.activeFiling.unit
                    )}
                  </strong>{' '}
                  profit.
                  {activeEntry.supersededFilings.length > 0 && (
                    <span>
                      {' '}
                      Supersedes {activeEntry.supersededFilings[0].id} (
                      {formatRawReported(
                        activeEntry.supersededFilings[0].rawRevenue,
                        activeEntry.supersededFilings[0].unit
                      )}{' '}
                      rev /{' '}
                      {formatRawReported(
                        activeEntry.supersededFilings[0].rawProfit,
                        activeEntry.supersededFilings[0].unit
                      )}{' '}
                      profit).
                    </span>
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 border-t border-slate-200 pt-3 sm:border-t-0 sm:pt-0">
                <div>
                  <p className="text-[11px] font-semibold text-slate-500 uppercase">Revenue</p>
                  <p className="text-base font-extrabold text-blue-900 tabular-nums">
                    {formatFromLakhs(activeEntry.revenueLakhs, unitMode)}
                  </p>
                  {activeEntry.revenueGrowthPct !== null && (
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {formatPercent(activeEntry.revenueGrowthPct, { showPlus: true })}{' '}
                      {activeEntry.growthLabel}
                    </p>
                  )}
                </div>

                <div>
                  <p className="text-[11px] font-semibold text-slate-500 uppercase">Net Profit</p>
                  <p
                    className={`text-base font-extrabold tabular-nums ${
                      activeEntry.profitLakhs < 0 ? 'text-rose-700' : 'text-emerald-700'
                    }`}
                  >
                    {formatFromLakhs(activeEntry.profitLakhs, unitMode)}
                  </p>
                  {activeEntry.profitMarginPct !== null && (
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {activeEntry.profitMarginPct}% margin
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
