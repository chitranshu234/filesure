import { useState, useMemo } from 'react';
import { AlertCircle, CheckCircle2, Info, Sparkles } from 'lucide-react';
import {
  formatDisplayDate,
  formatFromLakhs,
  formatPercent,
  formatRawReported,
} from '../utils/formatters.js';

/**
 * Custom responsive SVG chart showing Revenue and Net Profit/Loss year by year,
 * styled in the Teal Treasury palette (#0f3238 revenue, #2f7d57 profit, #b3412e loss,
 * #8c7b33 olive-gold stripe for inferred unit fixes).
 */
export default function FinancialChart({
  financialSeries,
  unitMode,
  applyUnitFix,
  hasSuspectedUnitError,
  onToggleUnitFix,
  selectedFy,
  onSelectFy,
  compact = false,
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

  const activeFy = hoveredFy || selectedFy || validEntries[validEntries.length - 1]?.financialYear;
  const activeEntry =
    financialSeries.find((item) => item.financialYear === activeFy) ||
    validEntries[validEntries.length - 1] ||
    null;

  if (financialSeries.length === 0) {
    return (
      <div className={compact ? '' : 'rounded-2xl border border-[#e2e0d6] bg-white p-6'}>
        <h2 className="text-lg font-medium text-[#10292d]">Revenue &amp; Profit Over Time</h2>
        <div className="mt-4 rounded-xl border border-dashed border-[#e2e0d6] bg-[#f5f4ee] p-8 text-center">
          <p className="text-sm font-medium text-[#10292d]">
            No <code className="font-mono text-xs">Accounts</code> filings are present in this
            dataset yet.
          </p>
          <p className="mt-1 text-xs text-[#66726f]">
            Once audited accounts are filed, revenue and profit trends will appear here.
          </p>
        </div>
      </div>
    );
  }

  const svgHeight = compact ? 255 : 295;
  const padTop = 26;
  const padBottom = 42;
  const padLeft = 78;
  const padRight = 22;
  const plotHeight = svgHeight - padTop - padBottom;

  const colCount = financialSeries.length;
  const slotWidth = colCount > 10 ? 74 : 84;
  const svgWidth = Math.max(620, padLeft + padRight + colCount * slotWidth);
  const plotWidth = svgWidth - padLeft - padRight;
  const colWidth = plotWidth / colCount;

  const allValues = validEntries.flatMap((d) => [d.revenueLakhs, d.profitLakhs]);
  const rawMax = Math.max(10, ...allValues);
  const rawMin = Math.min(0, ...allValues);

  const maxVal = rawMax * 1.15;
  const minVal = rawMin < 0 ? rawMin * 1.25 : 0;
  const range = maxVal - minVal || 1;

  const valueToY = (val) => padTop + ((maxVal - val) / range) * plotHeight;
  const zeroY = valueToY(0);

  const ticks = [maxVal * 0.85, maxVal * 0.425, 0];
  if (minVal < -0.5) {
    ticks.push(minVal * 0.8);
  }

  const wrapperClass = compact
    ? 'bg-white'
    : 'rounded-2xl border border-[#e2e0d6] bg-white p-5 sm:p-6';

  return (
    <div className={wrapperClass}>
      {/* Header & Legend */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-base font-medium tracking-tight text-[#10292d] sm:text-lg">
            Revenue &amp; Net Profit by Financial Year
          </h3>
          <p className="mt-0.5 text-xs text-[#66726f]">
            All rupees, lakhs &amp; crores standardized. Tap any column to inspect the source filing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11.5px] text-[#66726f]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#0f3238]" />
            Revenue
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#2f7d57]" />
            Profit
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#b3412e]" />
            Loss
          </span>
          {hasSuspectedUnitError && (
            <span className="inline-flex items-center gap-1.5">
              <span className="bg-inferred-stripe h-2.5 w-2.5 rounded-xs border border-[#8c7b33]" />
              Inferred Fix
            </span>
          )}
        </div>
      </div>

      {/* Interactive Toggle when a suspected crores-vs-lakhs typo exists */}
      {hasSuspectedUnitError && firstSuspect && (
        <div className="mt-3.5 flex flex-col gap-2.5 rounded-xl border border-[#8c7b33]/35 bg-[#f5f4ee] p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#8c7b33]" aria-hidden="true" />
            <div className="text-xs text-[#10292d]">
              <strong className="font-semibold">Suspected unit typo:</strong>{' '}
              {applyUnitFix
                ? `FY ${firstSuspect.financialYear} (${firstSuspect.activeFiling.id}) was entered as "${firstSuspect.activeFiling.unit}" (${firstSuspect.activeFiling.rawRevenue}). Displayed as ${formatFromLakhs(
                    firstSuspect.suspectedUnitError.correctedRevenueLakhs,
                    'crores'
                  )}.`
                : `Showing literal as-filed value (${formatRawReported(
                    firstSuspect.activeFiling.rawRevenue,
                    firstSuspect.activeFiling.unit
                  )} in FY ${firstSuspect.financialYear}).`}
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleUnitFix}
            className="shrink-0 rounded-full border border-[#0f3238] bg-[#0f3238] px-3 py-1 text-[11.5px] font-medium text-white transition-opacity hover:opacity-90 cursor-pointer"
          >
            {applyUnitFix
              ? `Show Literal ${formatFromLakhs(firstSuspect.reportedRevenueLakhs, 'lakhs')}`
              : `Apply ${formatFromLakhs(
                  firstSuspect.suspectedUnitError.correctedRevenueLakhs,
                  'crores'
                )} Fix`}
          </button>
        </div>
      )}

      {/* Scrollable SVG Canvas */}
      <div className="mt-4 overflow-x-auto pb-1">
        <div style={{ minWidth: `${Math.max(520, svgWidth)}px` }}>
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="h-auto w-full select-none"
            role="img"
            aria-label="Year by year revenue and net profit chart"
          >
            <defs>
              <pattern
                id="ttlInferredPattern"
                width="8"
                height="8"
                patternTransform="rotate(45 0 0)"
                patternUnits="userSpaceOnUse"
              >
                <rect width="8" height="8" fill="#f5f4ee" />
                <line x1="0" y1="0" x2="0" y2="8" stroke="#8c7b33" strokeWidth="3.5" />
              </pattern>
            </defs>

            {/* Horizontal Grid Lines & Ticks */}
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
                    stroke={isZero ? '#66726f' : '#e2e0d6'}
                    strokeWidth={isZero ? 1.3 : 1}
                    strokeDasharray={isZero ? undefined : '3 3'}
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-[#66726f] text-[10px] font-medium tabular-nums"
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

            {/* Year Columns */}
            {financialSeries.map((item, idx) => {
              const colX = padLeft + idx * colWidth;
              const centerX = colX + colWidth / 2;
              const isSelected = activeEntry?.financialYear === item.financialYear;

              if (item.isMissing) {
                const ghostWidth = Math.min(34, colWidth * 0.5);
                const ghostHeight = plotHeight * 0.54;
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
                        fill="#f5f4ee"
                        stroke="#e2e0d6"
                      />
                    )}
                    <rect
                      x={centerX - ghostWidth / 2}
                      y={ghostY}
                      width={ghostWidth}
                      height={ghostHeight}
                      rx="4"
                      fill="#f5f4ee"
                      stroke="#8c7b33"
                      strokeOpacity="0.6"
                      strokeWidth="1.4"
                      strokeDasharray="4 3"
                    />
                    <text
                      x={centerX}
                      y={ghostY + ghostHeight / 2 - 4}
                      textAnchor="middle"
                      className="fill-[#66726f] text-[9px] font-medium"
                    >
                      No
                    </text>
                    <text
                      x={centerX}
                      y={ghostY + ghostHeight / 2 + 8}
                      textAnchor="middle"
                      className="fill-[#66726f] text-[9px] font-medium"
                    >
                      Filing
                    </text>
                    <text
                      x={centerX}
                      y={svgHeight - 16}
                      textAnchor="middle"
                      className="fill-[#8c7b33] text-[10px] font-semibold"
                    >
                      {item.financialYear}
                    </text>
                    <text
                      x={centerX}
                      y={svgHeight - 4}
                      textAnchor="middle"
                      className="fill-[#8c7b33] text-[8.5px]"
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
                  <rect
                    x={colX + 4}
                    y={padTop - 8}
                    width={colWidth - 8}
                    height={plotHeight + 16}
                    rx="8"
                    fill={isSelected ? '#f5f4ee' : 'transparent'}
                    stroke={isSelected ? '#e2e0d6' : 'transparent'}
                  />

                  <rect
                    x={revX}
                    y={revY}
                    width={barWidth}
                    height={revHeight}
                    rx="3"
                    fill={item.usingInferredUnitFix ? 'url(#ttlInferredPattern)' : '#0f3238'}
                    stroke={item.usingInferredUnitFix ? '#8c7b33' : 'none'}
                    strokeWidth={item.usingInferredUnitFix ? 1.5 : 0}
                  />

                  <rect
                    x={profX}
                    y={profY}
                    width={barWidth}
                    height={profHeight}
                    rx="3"
                    fill={isLoss ? '#b3412e' : '#2f7d57'}
                  />

                  <text
                    x={centerX}
                    y={Math.min(revY, profY) - 6}
                    textAnchor="middle"
                    className={`text-[9.5px] font-medium tabular-nums ${
                      item.usingInferredUnitFix ? 'fill-[#8c7b33]' : 'fill-[#66726f]'
                    }`}
                  >
                    {formatFromLakhs(item.revenueLakhs, unitMode, { decimals: 1 }).replace(
                      '₹',
                      ''
                    )}
                  </text>

                  <text
                    x={centerX}
                    y={svgHeight - 16}
                    textAnchor="middle"
                    className={`text-[10.5px] tabular-nums ${
                      isSelected ? 'fill-[#10292d] font-semibold' : 'fill-[#66726f]'
                    }`}
                  >
                    {item.financialYear}
                  </text>

                  {(item.isRevised || item.suspectedUnitError || item.isLateFiling) && (
                    <text
                      x={centerX}
                      y={svgHeight - 4}
                      textAnchor="middle"
                      className="fill-[#8c7b33] text-[8.5px] font-semibold"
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

      {/* Selected Year Inspector Strip */}
      {activeEntry && (
        <div className="mt-3 rounded-xl border border-[#e2e0d6] bg-[#f5f4ee]/70 p-3.5">
          {activeEntry.isMissing ? (
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#8c7b33]" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold text-[#10292d]">
                  FY {activeEntry.financialYear} · Missing Accounts Filing
                </p>
                <p className="mt-0.5 text-xs text-[#66726f]">
                  No Accounts statement was filed for FY {activeEntry.financialYear}. Shown as an
                  explicit gap so multi-year comparisons stay honest.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-[#10292d]">
                    FY {activeEntry.financialYear}
                  </span>
                  <span className="rounded border border-[#e2e0d6] bg-white px-1.5 py-0.5 font-mono text-[10.5px] text-[#10292d]">
                    {activeEntry.activeFiling.id}
                  </span>
                  <span className="text-[11.5px] text-[#66726f]">
                    Filed {formatDisplayDate(activeEntry.activeFiling.filed)}
                  </span>
                  {activeEntry.isRevised && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#cdc8f6]/50 px-2 py-0.5 text-[10.5px] font-medium text-[#1e1a44]">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      Revised
                    </span>
                  )}
                  {activeEntry.suspectedUnitError && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#8c7b33]/15 px-2 py-0.5 text-[10.5px] font-medium text-[#8c7b33]">
                      <Info className="h-3 w-3" aria-hidden="true" />
                      {activeEntry.usingInferredUnitFix ? '100× Cr Fix' : 'Literal'}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-[#66726f]">
                  Raw filing:{' '}
                  <strong className="font-medium text-[#10292d]">
                    {formatRawReported(
                      activeEntry.activeFiling.rawRevenue,
                      activeEntry.activeFiling.unit
                    )}
                  </strong>{' '}
                  rev /{' '}
                  <strong className="font-medium text-[#10292d]">
                    {formatRawReported(
                      activeEntry.activeFiling.rawProfit,
                      activeEntry.activeFiling.unit
                    )}
                  </strong>{' '}
                  profit.
                  {activeEntry.supersededFilings.length > 0 &&
                    ` Supersedes ${activeEntry.supersededFilings[0].id}.`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 border-t border-[#e2e0d6] pt-2.5 sm:border-t-0 sm:pt-0">
                <div>
                  <p className="ttl-k">Revenue</p>
                  <p className="text-sm font-semibold text-[#10292d] tabular-nums">
                    {formatFromLakhs(activeEntry.revenueLakhs, unitMode)}
                  </p>
                  {activeEntry.revenueGrowthPct !== null && (
                    <p className="text-[11px] text-[#66726f] tabular-nums">
                      {formatPercent(activeEntry.revenueGrowthPct, { showPlus: true })}{' '}
                      {activeEntry.growthLabel}
                    </p>
                  )}
                </div>

                <div>
                  <p className="ttl-k">Net Profit</p>
                  <p
                    className={`text-sm font-semibold tabular-nums ${
                      activeEntry.profitLakhs < 0 ? 'text-[#b3412e]' : 'text-[#2f7d57]'
                    }`}
                  >
                    {formatFromLakhs(activeEntry.profitLakhs, unitMode)}
                  </p>
                  {activeEntry.profitMarginPct !== null && (
                    <p className="text-[11px] text-[#66726f] tabular-nums">
                      {activeEntry.profitMarginPct}% margin
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
