import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { OFFICIAL_FILINGS, EDGE_CASE_PRESETS } from '../data/sampleFilings.js';
import { analyzeCompanyFilings } from './filingAnalyzer.js';
import { formatCurrencyINR, formatDisplayDate, formatExactINR } from './formatters.js';

describe('analyzeCompanyFilings - Official Tarangini Packaging dataset', () => {
  it('cleans duplicates, sorts chronologically, and preserves all valid records', () => {
    const result = analyzeCompanyFilings(OFFICIAL_FILINGS);
    assert.equal(result.status, 'ok');
    assert.equal(result.company, 'Tarangini Packaging Private Limited');
    assert.equal(result.rawCount, 19);
    assert.equal(result.duplicateCount, 1);
    assert.equal(result.cleanedCount, 18);

    // Ensure duplicate S1081 was merged and normalized to ISO date
    const s1081Items = result.filings.filter((f) => f.id === 'S1081');
    assert.equal(s1081Items.length, 1);
    assert.equal(s1081Items[0].filed, '2019-10-29');
  });

  it('normalizes rupees, lakhs, and crores and flags FY 2023-24 unit typo', () => {
    const withFix = analyzeCompanyFilings(OFFICIAL_FILINGS, { applyUnitFix: true });
    const literal = analyzeCompanyFilings(OFFICIAL_FILINGS, { applyUnitFix: false });

    const fy16 = withFix.financialSeries.find((y) => y.financialYear === '2016-17');
    assert.equal(fy16.revenueLakhs, 18.4);
    assert.equal(fy16.profitLakhs, -3.1);

    const fy22 = withFix.financialSeries.find((y) => y.financialYear === '2022-23');
    assert.equal(fy22.revenueLakhs, 638);
    assert.equal(fy22.profitLakhs, 54);

    // FY 2021-22 revised filing (S1171) supersedes S1166
    const fy21 = withFix.financialSeries.find((y) => y.financialYear === '2021-22');
    assert.equal(fy21.activeFiling.id, 'S1171');
    assert.equal(fy21.revenueLakhs, 412.9);
    assert.equal(fy21.supersededFilings.length, 1);

    // Missing FY 2020-21 gap slot is explicitly present
    const fy20 = withFix.financialSeries.find((y) => y.financialYear === '2020-21');
    assert.equal(fy20.isMissing, true);

    // FY 2023-24 suspected unit error switches cleanly via toggle
    const fy23Fix = withFix.financialSeries.find((y) => y.financialYear === '2023-24');
    const fy23Lit = literal.financialSeries.find((y) => y.financialYear === '2023-24');
    assert.ok(fy23Fix.suspectedUnitError);
    assert.equal(fy23Fix.revenueLakhs, 891);
    assert.equal(fy23Lit.revenueLakhs, 8.91);
  });

  it('catches the loan repayment timeline paradox and board transitions', () => {
    const result = analyzeCompanyFilings(OFFICIAL_FILINGS);
    assert.equal(result.loanAnalysis.loanRecords.length, 1);
    const loan = result.loanAnalysis.loanRecords[0];
    assert.equal(loan.status, 'paradox');
    assert.ok(loan.idClue.includes('S1171'));

    // Governance: Meera Joshi + Farah Khan active, Arvind Rao resigned
    const activeNames = result.governance.activeDirectors.map((d) => d.name);
    assert.deepEqual(activeNames.sort(), ['Farah Khan', 'Meera Joshi']);

    const issueTypes = new Set(result.issues.map((i) => i.type));
    assert.ok(issueTypes.has('loan_paradox'));
    assert.ok(issueTypes.has('unit_error'));
    assert.ok(issueTypes.has('revision'));
    assert.ok(issueTypes.has('missing_accounts'));
    assert.ok(issueTypes.has('duplicate'));
    assert.ok(issueTypes.has('date_format'));
    assert.ok(issueTypes.has('mixed_units'));
    assert.ok(issueTypes.has('missing_annual_return'));
    assert.ok(issueTypes.has('late_filing'));
  });
});

describe('analyzeCompanyFilings - Edge cases (empty, wrong, partial, very long)', () => {
  it('handles blank strings and empty filings cleanly without throwing', () => {
    const blank = analyzeCompanyFilings('   ');
    assert.equal(blank.status, 'empty');

    const emptyPreset = EDGE_CASE_PRESETS.find((p) => p.id === 'empty').getRawText();
    const emptyRes = analyzeCompanyFilings(emptyPreset);
    assert.equal(emptyRes.status, 'empty');
    assert.equal(emptyRes.company, 'Aarav Mobility Ventures Private Limited');
  });

  it('returns clear error metadata on malformed JSON or wrong schema', () => {
    const malformed = EDGE_CASE_PRESETS.find((p) => p.id === 'malformed').getRawText();
    const errRes = analyzeCompanyFilings(malformed);
    assert.equal(errRes.status, 'error');
    assert.equal(errRes.reason, 'invalid_json');

    const wrongShape = analyzeCompanyFilings('{"hello": "world"}');
    assert.equal(wrongShape.status, 'error');
    assert.equal(wrongShape.reason, 'missing_filings_array');
  });

  it('recovers valid rows from partially corrupted arrays', () => {
    const partial = EDGE_CASE_PRESETS.find((p) => p.id === 'partial').getRawText();
    const res = analyzeCompanyFilings(partial);
    assert.equal(res.status, 'ok');
    assert.equal(res.cleanedCount, 2);
    assert.equal(res.rejectedCount, 2);
    assert.ok(res.issues.some((i) => i.type === 'corrupt_rows'));
  });

  it('scales cleanly on 100+ filings stress-test dataset without false unit errors', () => {
    const longText = EDGE_CASE_PRESETS.find((p) => p.id === 'long').getRawText();
    const res = analyzeCompanyFilings(longText);
    assert.equal(res.status, 'ok');
    assert.ok(res.cleanedCount >= 100);
    assert.equal(res.hasSuspectedUnitError, false);
  });
});

describe('formatters - Indian numbering and dates', () => {
  it('formats crores, lakhs, and exact INR with en-IN grouping', () => {
    assert.equal(formatExactINR(12000000), '₹1,20,00,000');
    assert.equal(formatCurrencyINR(112460000, 'auto'), '₹11.25 Cr');
    assert.equal(formatCurrencyINR(112460000, 'lakhs'), '₹1,124.6 L');
    assert.equal(formatCurrencyINR(-310000, 'auto'), '-₹3.10 L');
    assert.equal(formatDisplayDate('2016-07-11'), '11 Jul 2016');
  });
});
