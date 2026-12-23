/**
 * Formatting helpers tailored for Indian corporate records (INR, Lakhs, Crores,
 * Indian 2,2,3 digit grouping, and human-friendly dates).
 */

const indianNumberFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 2,
});

const indianCompactIntegerFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * Formats an exact rupee amount using Indian comma grouping (e.g., 12000000 -> "₹1,20,00,000").
 */
export function formatExactINR(amountInr) {
  if (typeof amountInr !== 'number' || Number.isNaN(amountInr)) return '—';
  const sign = amountInr < 0 ? '-' : '';
  return `${sign}₹${indianCompactIntegerFormatter.format(Math.abs(amountInr))}`;
}

/**
 * Formats an INR value into the chosen display unit:
 * - 'auto': uses Crores for >= ₹1 Cr (100 Lakhs), Lakhs for >= ₹1 Lakh, else exact Rupees
 * - 'lakhs': always formats in Lakhs (e.g. "₹1,124.60 L")
 * - 'crores': always formats in Crores (e.g. "₹11.25 Cr")
 */
export function formatCurrencyINR(amountInr, unitMode = 'auto', { decimals } = {}) {
  if (typeof amountInr !== 'number' || Number.isNaN(amountInr)) return '—';

  const sign = amountInr < 0 ? '-' : '';
  const absVal = Math.abs(amountInr);
  const lakhs = absVal / 100000;
  const crores = absVal / 10000000;

  if (unitMode === 'crores' || (unitMode === 'auto' && crores >= 1)) {
    const dp = decimals ?? (crores >= 100 ? 1 : 2);
    return `${sign}₹${crores.toLocaleString('en-IN', {
      minimumFractionDigits: dp,
      maximumFractionDigits: dp,
    })} Cr`;
  }

  if (unitMode === 'lakhs' || (unitMode === 'auto' && lakhs >= 1)) {
    const dp = decimals ?? (lakhs >= 100 ? 1 : 2);
    return `${sign}₹${lakhs.toLocaleString('en-IN', {
      minimumFractionDigits: dp,
      maximumFractionDigits: dp,
    })} L`;
  }

  return `${sign}₹${indianCompactIntegerFormatter.format(Math.round(absVal))}`;
}

/**
 * Formats a Lakhs-denominated number using the active display unit ('auto' | 'lakhs' | 'crores').
 */
export function formatFromLakhs(lakhsValue, unitMode = 'auto', options = {}) {
  if (typeof lakhsValue !== 'number' || Number.isNaN(lakhsValue)) return '—';
  return formatCurrencyINR(lakhsValue * 100000, unitMode, options);
}

/**
 * Formats a raw reported value with its original unit label (for audit comparisons).
 */
export function formatRawReported(value, unit) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—';
  const sign = value < 0 ? '-' : '';
  const formatted = indianNumberFormatter.format(Math.abs(value));
  const cleanUnit = (unit || '').toLowerCase();
  if (cleanUnit === 'rupees' || cleanUnit === 'inr') {
    return `${sign}₹${formatted}`;
  }
  return `${sign}₹${formatted} ${unit || ''}`.trim();
}

/**
 * Formats an ISO "YYYY-MM-DD" date into "11 Jul 2016".
 */
export function formatDisplayDate(isoDate) {
  if (!isoDate || typeof isoDate !== 'string') return 'Unknown date';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (monthIdx < 0 || monthIdx > 11 || Number.isNaN(day) || Number.isNaN(year)) {
    return isoDate;
  }
  return `${day} ${MONTH_SHORT[monthIdx]} ${year}`;
}

/**
 * Formats a percentage value cleanly, adding a '+' prefix when positive if requested.
 */
export function formatPercent(value, { showPlus = false, decimals = 1 } = {}) {
  if (typeof value !== 'number' || Number.isNaN(value) || !Number.isFinite(value)) {
    return '—';
  }
  const prefix = showPlus && value > 0 ? '+' : '';
  return `${prefix}${value.toFixed(decimals)}%`;
}

/**
 * Formats an integer count using Indian grouping (e.g., 15000 -> "15,000").
 */
export function formatCount(num) {
  if (typeof num !== 'number' || Number.isNaN(num)) return '—';
  return indianCompactIntegerFormatter.format(num);
}
