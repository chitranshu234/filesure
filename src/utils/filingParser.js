/**
 * Low-level parser, validator, date normalizer, deduplicator, and unit converter.
 * Handles real-world messy inputs: empty strings, broken JSON, non-ISO dates,
 * mixed INR units (rupees, lakhs, crores), duplicate rows, and partially corrupt arrays.
 */

const UNIT_MULTIPLIERS_TO_LAKHS = {
  rupee: 1 / 100000,
  rupees: 1 / 100000,
  inr: 1 / 100000,
  rs: 1 / 100000,
  lakh: 1,
  lakhs: 1,
  lac: 1,
  lacs: 1,
  l: 1,
  crore: 100,
  crores: 100,
  cr: 100,
};

/**
 * Checks whether a calendar year/month/day triplet is a real date (e.g., rejects Feb 30).
 */
function isValidCalendarDate(year, month, day) {
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const test = new Date(Date.UTC(year, month - 1, day));
  return (
    test.getUTCFullYear() === year &&
    test.getUTCMonth() === month - 1 &&
    test.getUTCDate() === day
  );
}

/**
 * Parses common date formats found in Indian corporate records:
 * - Standard ISO: "2019-10-29" or "2019-10-29T00:00:00Z"
 * - Slash DMY:    "29/10/2019"
 * - Dash DMY:     "29-10-2019"
 */
export function parseFilingDate(rawDate) {
  if (typeof rawDate !== 'string' || !rawDate.trim()) {
    return { valid: false, iso: null, format: 'missing', raw: rawDate };
  }

  const trimmed = rawDate.trim();

  // 1. Standard ISO YYYY-MM-DD (optionally with timestamp)
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/.exec(trimmed);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    if (!isValidCalendarDate(year, month, day)) {
      return { valid: false, iso: null, format: 'invalid_calendar', raw: rawDate };
    }
    return {
      valid: true,
      iso: `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`,
      format: 'iso',
      raw: rawDate,
    };
  }

  // 2. Non-standard DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = /^(\d{1,2})([/-])(\d{1,2})\2(\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const separator = dmyMatch[2];
    const month = Number(dmyMatch[3]);
    const year = Number(dmyMatch[4]);
    if (!isValidCalendarDate(year, month, day)) {
      return { valid: false, iso: null, format: 'invalid_calendar', raw: rawDate };
    }
    const mm = String(month).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    return {
      valid: true,
      iso: `${year}-${mm}-${dd}`,
      format: separator === '/' ? 'dmy_slash' : 'dmy_dash',
      raw: rawDate,
    };
  }

  return { valid: false, iso: null, format: 'unrecognized', raw: rawDate };
}

/**
 * Converts a numeric monetary amount from its reported unit into canonical Lakhs.
 */
export function convertToLakhs(value, rawUnit) {
  if (typeof value !== 'number' || Number.isNaN(value) || !Number.isFinite(value)) {
    return { valid: false, lakhs: null, normalizedUnit: 'unknown' };
  }
  const key = typeof rawUnit === 'string' ? rawUnit.trim().toLowerCase() : 'rupees';
  const multiplier = UNIT_MULTIPLIERS_TO_LAKHS[key];
  if (multiplier === undefined) {
    return { valid: true, lakhs: value / 100000, normalizedUnit: 'unknown_assumed_rupees' };
  }
  return {
    valid: true,
    lakhs: Number((value * multiplier).toFixed(4)),
    normalizedUnit: key,
  };
}

/**
 * Normalizes an Indian financial year label like "2016-17" or "2016-2017" to "2016-17"
 * and extracts its numeric start year (2016) for chronological sorting and gap detection.
 */
export function parseFinancialYear(rawFy) {
  if (typeof rawFy !== 'string' || !rawFy.trim()) return null;
  const match = /^(\d{4})\s*[-–/]\s*(\d{2}|\d{4})$/.exec(rawFy.trim());
  if (!match) return null;

  const startYear = Number(match[1]);
  const endPart = match[2].length === 4 ? match[2].slice(2) : match[2];
  const expectedEndShort = String((startYear + 1) % 100).padStart(2, '0');
  // Keep label clean even if input was "2021-2022"
  return {
    label: `${startYear}-${endPart}`,
    startYear,
    isConsecutiveSpan: endPart === expectedEndShort,
  };
}

/**
 * Maps an ISO filing date to the Indian Financial Year (1 April – 31 March) it falls in.
 * Used to place non-FY events (Incorporation, Share allotment, Director changes) into chapters.
 */
export function inferIndianFYFromDate(isoDate) {
  if (!isoDate) return null;
  const [yStr, mStr] = isoDate.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  if (Number.isNaN(year) || Number.isNaN(month)) return null;

  const fyStart = month >= 4 ? year : year - 1;
  const fyEndShort = String((fyStart + 1) % 100).padStart(2, '0');
  return {
    label: `${fyStart}-${fyEndShort}`,
    startYear: fyStart,
  };
}

/**
 * Builds a deterministic fingerprint for exact duplicate detection after normalizing
 * dates and monetary units.
 */
function buildFilingFingerprint(item, isoDate, fyLabel, revenueLakhs, profitLakhs) {
  return JSON.stringify([
    item.id || '',
    (item.form || '').trim().toLowerCase(),
    isoDate || '',
    fyLabel || '',
    revenueLakhs ?? null,
    profitLakhs ?? null,
    item.shareholders ?? null,
    item.shares ?? null,
    item.raised_inr ?? null,
    item.capital_inr ?? null,
    item.amount_inr ?? null,
    item.lender ?? null,
    item.name ?? null,
    Array.isArray(item.directors) ? item.directors.join(',') : null,
    item.note ?? null,
  ]);
}

/**
 * Parses, validates, normalizes, deduplicates, and sorts raw company filings JSON.
 * Never throws: returns structured status ('ok' | 'empty' | 'error') for every edge case.
 */
export function parseAndCleanInput(rawInput) {
  // 1. Handle completely empty text or null input
  if (rawInput === null || rawInput === undefined) {
    return {
      status: 'empty',
      reason: 'empty_input',
      message: 'No filings data was provided.',
    };
  }

  let parsed = rawInput;
  if (typeof rawInput === 'string') {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        status: 'empty',
        reason: 'empty_input',
        message: 'The JSON input is blank. Paste company filings JSON or load a sample preset.',
      };
    }

    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      return {
        status: 'error',
        reason: 'invalid_json',
        message: 'The input is not valid JSON syntax.',
        detail: err.message,
      };
    }
  }

  // 2. Validate root structure (supports { company, filings } or a bare array of filings)
  let companyName = '';
  let sourceNote = '';
  let rawFilings = null;

  if (Array.isArray(parsed)) {
    companyName = 'Unnamed Company';
    rawFilings = parsed;
  } else if (parsed && typeof parsed === 'object') {
    companyName =
      typeof parsed.company === 'string' && parsed.company.trim()
        ? parsed.company.trim()
        : 'Unnamed Company';
    sourceNote = typeof parsed.note === 'string' ? parsed.note.trim() : '';
    if (Array.isArray(parsed.filings)) {
      rawFilings = parsed.filings;
    } else if (Object.keys(parsed).length === 0) {
      return {
        status: 'empty',
        reason: 'empty_object',
        message: 'The JSON object is empty ({}). Expected a "company" name and a "filings" array.',
      };
    } else {
      return {
        status: 'error',
        reason: 'missing_filings_array',
        message: 'Valid JSON was found, but it does not contain a "filings" array.',
        detail: 'Expected structure: { "company": "...", "filings": [ ... ] }',
      };
    }
  } else {
    return {
      status: 'error',
      reason: 'wrong_root_type',
      message: 'Input JSON must be an object containing a "filings" array.',
      detail: `Received JSON type: ${typeof parsed}`,
    };
  }

  if (rawFilings.length === 0) {
    return {
      status: 'empty',
      reason: 'empty_filings_array',
      company: companyName,
      note: sourceNote,
      message: `${companyName} has zero filings recorded so far.`,
    };
  }

  // 3. Clean each filing row, quarantine malformed rows, normalize dates & units, deduplicate
  const cleaned = [];
  const rejectedRows = [];
  const parserIssues = [];
  const seenFingerprints = new Map();
  const nonIsoDates = [];
  const duplicateEvents = [];
  const outOfOrderIds = [];

  let prevIsoDate = null;

  rawFilings.forEach((row, index) => {
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      rejectedRows.push({
        index,
        raw: row,
        reason: 'Row is not a JSON object.',
      });
      return;
    }

    const formRaw = typeof row.form === 'string' ? row.form.trim() : '';
    if (!formRaw) {
      rejectedRows.push({
        index,
        id: row.id || `row-${index + 1}`,
        raw: row,
        reason: 'Missing required "form" field.',
      });
      return;
    }

    const dateInfo = parseFilingDate(row.filed);
    if (!dateInfo.valid) {
      rejectedRows.push({
        index,
        id: row.id || `row-${index + 1}`,
        raw: row,
        reason: `Invalid or missing "filed" date (${JSON.stringify(row.filed)}).`,
      });
      return;
    }

    if (dateInfo.format !== 'iso') {
      nonIsoDates.push({
        id: row.id || `row-${index + 1}`,
        rawDate: row.filed,
        normalizedDate: dateInfo.iso,
      });
    }

    const formKey = formRaw.toLowerCase();
    const fyParsed = parseFinancialYear(row.financial_year);

    // Validate numeric financial fields on Accounts filings
    let revenueLakhs = null;
    let profitLakhs = null;
    let unitNormalized = null;

    if (formKey === 'accounts') {
      const revConv = convertToLakhs(row.revenue, row.unit);
      const profConv = convertToLakhs(row.profit, row.unit);
      if (!revConv.valid || !profConv.valid) {
        rejectedRows.push({
          index,
          id: row.id || `row-${index + 1}`,
          raw: row,
          reason: 'Accounts filing has non-numeric revenue or profit.',
        });
        return;
      }
      if (!fyParsed) {
        rejectedRows.push({
          index,
          id: row.id || `row-${index + 1}`,
          raw: row,
          reason: 'Accounts filing is missing a valid "financial_year".',
        });
        return;
      }
      revenueLakhs = revConv.lakhs;
      profitLakhs = profConv.lakhs;
      unitNormalized = revConv.normalizedUnit;
    }

    const fyLabel = fyParsed ? fyParsed.label : null;
    const fingerprint = buildFilingFingerprint(row, dateInfo.iso, fyLabel, revenueLakhs, profitLakhs);

    if (seenFingerprints.has(fingerprint)) {
      const firstSeen = seenFingerprints.get(fingerprint);
      duplicateEvents.push({
        id: row.id || `row-${index + 1}`,
        form: formRaw,
        isoDate: dateInfo.iso,
        firstRawDate: firstSeen.rawFiled,
        duplicateRawDate: row.filed,
        financialYear: fyLabel,
      });
      return;
    }
    seenFingerprints.set(fingerprint, { rawFiled: row.filed });

    if (prevIsoDate && dateInfo.iso < prevIsoDate) {
      outOfOrderIds.push({
        id: row.id || `row-${index + 1}`,
        form: formRaw,
        isoDate: dateInfo.iso,
        precededByIsoDate: prevIsoDate,
      });
    }
    prevIsoDate = dateInfo.iso;

    const inferredFy = fyParsed || inferIndianFYFromDate(dateInfo.iso);

    cleaned.push({
      id: typeof row.id === 'string' && row.id.trim() ? row.id.trim() : `ROW-${index + 1}`,
      sourceIndex: index,
      form: formRaw,
      formKey,
      filed: dateInfo.iso,
      rawFiled: row.filed,
      dateFormat: dateInfo.format,
      financialYear: fyLabel,
      chapterFy: inferredFy ? inferredFy.label : 'Unclassified',
      chapterStartYear: inferredFy ? inferredFy.startYear : 9999,
      unit: typeof row.unit === 'string' ? row.unit.trim() : null,
      normalizedUnit: unitNormalized,
      rawRevenue: typeof row.revenue === 'number' ? row.revenue : null,
      rawProfit: typeof row.profit === 'number' ? row.profit : null,
      revenueLakhs,
      profitLakhs,
      directors: Array.isArray(row.directors)
        ? row.directors.filter((d) => typeof d === 'string' && d.trim()).map((d) => d.trim())
        : null,
      name: typeof row.name === 'string' ? row.name.trim() : null,
      shareholders: typeof row.shareholders === 'number' ? row.shareholders : null,
      shares: typeof row.shares === 'number' ? row.shares : null,
      raisedInr: typeof row.raised_inr === 'number' ? row.raised_inr : null,
      capitalInr: typeof row.capital_inr === 'number' ? row.capital_inr : null,
      lender: typeof row.lender === 'string' ? row.lender.trim() : null,
      amountInr: typeof row.amount_inr === 'number' ? row.amount_inr : null,
      note: typeof row.note === 'string' ? row.note.trim() : null,
    });
  });

  if (cleaned.length === 0) {
    return {
      status: 'error',
      reason: 'all_rows_invalid',
      company: companyName,
      message: `Found ${rawFilings.length} filing(s), but none could be parsed into valid records.`,
      detail: rejectedRows.map((r) => `${r.id || `Row ${r.index + 1}`}: ${r.reason}`).join(' '),
      rejectedRows,
    };
  }

  // Record parser-level hygiene issues cleanly
  if (rejectedRows.length > 0) {
    parserIssues.push({
      id: 'issue-corrupt-rows',
      type: 'corrupt_rows',
      severity: 'warning',
      title: `${rejectedRows.length} malformed filing row${rejectedRows.length > 1 ? 's' : ''} isolated`,
      affectedIds: rejectedRows.map((r) => r.id || `Row ${r.index + 1}`),
      whatWeFound: rejectedRows
        .map((r) => `${r.id || `Row ${r.index + 1}`}: ${r.reason}`)
        .join(' '),
      howHandled:
        'Excluded unreadable entries from financial totals while recovering all remaining valid records so the story still renders.',
    });
  }

  if (nonIsoDates.length > 0) {
    parserIssues.push({
      id: 'issue-date-format',
      type: 'date_format',
      severity: 'info',
      title: 'Inconsistent filing date format normalized',
      affectedIds: nonIsoDates.map((d) => d.id),
      whatWeFound: nonIsoDates
        .map((d) => `${d.id} used "${d.rawDate}" (DD/MM/YYYY) instead of ISO YYYY-MM-DD.`)
        .join(' '),
      howHandled:
        'Parsed DD/MM/YYYY safely into canonical ISO dates before sorting and deduplicating records.',
    });
  }

  if (duplicateEvents.length > 0) {
    parserIssues.push({
      id: 'issue-duplicates',
      type: 'duplicate',
      severity: 'warning',
      title: `${duplicateEvents.length} duplicate filing record${duplicateEvents.length > 1 ? 's' : ''} merged`,
      affectedIds: duplicateEvents.map((d) => d.id),
      whatWeFound: duplicateEvents
        .map((d) => {
          const fyText = d.financialYear ? ` for FY ${d.financialYear}` : '';
          if (d.firstRawDate !== d.duplicateRawDate) {
            return `${d.id} (${d.form}${fyText}) appeared twice with identical numbers—first as "${d.firstRawDate}" and again as "${d.duplicateRawDate}".`;
          }
          return `${d.id} (${d.form}${fyText}) appeared twice on ${d.isoDate} with identical values.`;
        })
        .join(' '),
      howHandled:
        'Deduplicated after date and unit normalization so revenue, profit, and counts are never double-counted.',
    });
  }

  if (outOfOrderIds.length > 0) {
    parserIssues.push({
      id: 'issue-out-of-order',
      type: 'out_of_order',
      severity: 'info',
      title: 'Out-of-order records re-sorted chronologically',
      affectedIds: outOfOrderIds.map((o) => o.id),
      whatWeFound: `${outOfOrderIds
        .map((o) => `${o.id} (${o.isoDate}) appeared after ${o.precededByIsoDate}`)
        .join('; ')} in the raw filings array.`,
      howHandled:
        'Sorted the timeline chronologically by normalized filing date while keeping original source order as a tie-breaker.',
    });
  }

  // Sort chronologically by ISO filing date, using original index to preserve same-day sequence
  const chronologicalFilings = [...cleaned].sort((a, b) => {
    if (a.filed !== b.filed) return a.filed.localeCompare(b.filed);
    return a.sourceIndex - b.sourceIndex;
  });

  return {
    status: 'ok',
    company: companyName,
    note: sourceNote,
    rawCount: rawFilings.length,
    cleanedCount: chronologicalFilings.length,
    duplicateCount: duplicateEvents.length,
    rejectedRows,
    filings: chronologicalFilings,
    originalOrderFilings: cleaned,
    parserIssues,
  };
}
