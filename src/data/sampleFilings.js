/**
 * Official sample dataset from the FileSure take-home prompt,
 * plus realistic edge-case presets so anyone evaluating the app
 * can test empty, malformed, partially corrupted, and very long inputs in one click.
 */

export const OFFICIAL_FILINGS = {
  note: 'This company and every figure are made up.',
  company: 'Tarangini Packaging Private Limited',
  filings: [
    {
      id: 'S1001',
      form: 'Incorporation',
      filed: '2016-07-11',
      financial_year: null,
      directors: ['Meera Joshi', 'Arvind Rao'],
      capital_inr: 100000,
    },
    {
      id: 'S1014',
      form: 'Accounts',
      filed: '2017-10-28',
      financial_year: '2016-17',
      unit: 'rupees',
      revenue: 1840000,
      profit: -310000,
    },
    {
      id: 'S1015',
      form: 'Annual return',
      filed: '2017-11-26',
      financial_year: '2016-17',
      shareholders: 2,
    },
    {
      id: 'S1042',
      form: 'Accounts',
      filed: '2018-10-30',
      financial_year: '2017-18',
      unit: 'lakhs',
      revenue: 96.4,
      profit: 4.1,
    },
    {
      id: 'S1043',
      form: 'Annual return',
      filed: '2018-11-29',
      financial_year: '2017-18',
      shareholders: 2,
    },
    {
      id: 'S1077',
      form: 'Share allotment',
      filed: '2019-02-15',
      financial_year: null,
      shares: 15000,
      raised_inr: 4500000,
    },
    {
      id: 'S1081',
      form: 'Accounts',
      filed: '29/10/2019',
      financial_year: '2018-19',
      unit: 'lakhs',
      revenue: 214.7,
      profit: 18.2,
    },
    {
      id: 'S1081',
      form: 'Accounts',
      filed: '2019-10-29',
      financial_year: '2018-19',
      unit: 'lakhs',
      revenue: 214.7,
      profit: 18.2,
    },
    {
      id: 'S1102',
      form: 'Loan registered',
      filed: '2020-01-20',
      financial_year: null,
      lender: 'Sample Bank',
      amount_inr: 12000000,
    },
    {
      id: 'S1129',
      form: 'Accounts',
      filed: '2021-01-12',
      financial_year: '2019-20',
      unit: 'lakhs',
      revenue: 198.3,
      profit: -22.6,
    },
    {
      id: 'S1130',
      form: 'Director left',
      filed: '2020-12-02',
      financial_year: null,
      name: 'Arvind Rao',
    },
    {
      id: 'S1131',
      form: 'Director joined',
      filed: '2020-12-02',
      financial_year: null,
      name: 'Farah Khan',
    },
    {
      id: 'S1166',
      form: 'Accounts',
      filed: '2022-10-27',
      financial_year: '2021-22',
      unit: 'lakhs',
      revenue: 402.9,
      profit: 31.5,
    },
    {
      id: 'S1171',
      form: 'Accounts',
      filed: '2022-12-15',
      financial_year: '2021-22',
      unit: 'lakhs',
      revenue: 412.9,
      profit: 29.8,
      note: 'Revised',
    },
    {
      id: 'S1190',
      form: 'Loan repaid',
      filed: '2019-06-30',
      financial_year: null,
      lender: 'Sample Bank',
      amount_inr: 12000000,
    },
    {
      id: 'S1204',
      form: 'Accounts',
      filed: '2023-10-29',
      financial_year: '2022-23',
      unit: 'crores',
      revenue: 6.38,
      profit: 0.54,
    },
    {
      id: 'S1205',
      form: 'Annual return',
      filed: '2023-11-28',
      financial_year: '2022-23',
      shareholders: 5,
    },
    {
      id: 'S1239',
      form: 'Accounts',
      filed: '2024-10-30',
      financial_year: '2023-24',
      unit: 'lakhs',
      revenue: 8.91,
      profit: 0.77,
    },
    {
      id: 'S1266',
      form: 'Accounts',
      filed: '2025-10-30',
      financial_year: '2024-25',
      unit: 'lakhs',
      revenue: 1124.6,
      profit: 102.3,
    },
  ],
};

/**
 * Generates a large 22-year, 100+ filing stress-test dataset with long names,
 * long notes, and multi-crore numbers to prove layout and chart scalability.
 */
export function buildVeryLongDataset() {
  const filings = [
    {
      id: 'V1001',
      form: 'Incorporation',
      filed: '2004-04-12',
      financial_year: null,
      directors: [
        'Dr. Subramanian Venkataramanan Iyer',
        'Ananya Deshmukh-Chatterjee',
        'Rajeshwar Pratap Singhania',
      ],
      capital_inr: 2500000,
    },
  ];

  let seq = 1010;
  let revenueLakhs = 42.5;
  for (let i = 0; i < 25; i += 1) {
    const startYear = 2000 + i;
    const endShort = String((startYear + 1) % 100).padStart(2, '0');
    const fy = `${startYear}-${endShort}`;
    const filingYear = startYear + 1;

    // Simulate a recession dip in 2008-09 and COVID dip in 2020-21
    const growthFactor = i === 4 ? 0.84 : i === 16 ? 0.78 : 1.24;
    revenueLakhs = Number((revenueLakhs * growthFactor).toFixed(2));
    const margin = i === 4 || i === 16 ? -0.04 : 0.085 + (i % 4) * 0.012;
    const profitLakhs = Number((revenueLakhs * margin).toFixed(2));

    // Mix units intentionally across years to stress-test normalization
    const useCrores = revenueLakhs >= 500;
    const unit = useCrores ? 'crores' : 'lakhs';
    const revenue = useCrores ? Number((revenueLakhs / 100).toFixed(2)) : revenueLakhs;
    const profit = useCrores ? Number((profitLakhs / 100).toFixed(2)) : profitLakhs;

    filings.push({
      id: `V${seq++}`,
      form: 'Accounts',
      filed: `${filingYear}-10-${String(14 + (i % 14)).padStart(2, '0')}`,
      financial_year: fy,
      unit,
      revenue,
      profit,
      note:
        i === 12
          ? 'Revised after statutory audit reclassification of export incentives and deferred tax adjustments across three manufacturing plants'
          : undefined,
    });

    filings.push({
      id: `V${seq++}`,
      form: 'Annual return',
      filed: `${filingYear}-11-${String(10 + (i % 15)).padStart(2, '0')}`,
      financial_year: fy,
      shareholders: 3 + Math.floor(i / 3),
    });

    // Add periodic funding, loans, and board changes so timeline stays rich (~105+ items)
    if (i % 3 === 1) {
      filings.push({
        id: `V${seq++}`,
        form: 'Share allotment',
        filed: `${startYear}-08-18`,
        financial_year: null,
        shares: 25000 * (1 + Math.floor(i / 4)),
        raised_inr: 15000000 * (1 + Math.floor(i / 5)),
      });
    }

    if (i % 4 === 2) {
      const bankName =
        'State Industrial Development & Export Finance Corporation of India (SIDEC) Consortium Branch';
      filings.push({
        id: `V${seq++}`,
        form: 'Loan registered',
        filed: `${startYear}-06-15`,
        financial_year: null,
        lender: bankName,
        amount_inr: 45000000 + i * 5000000,
      });
      filings.push({
        id: `V${seq++}`,
        form: 'Loan repaid',
        filed: `${startYear + 2}-03-28`,
        financial_year: null,
        lender: bankName,
        amount_inr: 45000000 + i * 5000000,
      });
    }

    if (i === 5) {
      filings.push({
        id: `V${seq++}`,
        form: 'Director left',
        filed: '2009-09-14',
        financial_year: null,
        name: 'Rajeshwar Pratap Singhania',
      });
      filings.push({
        id: `V${seq++}`,
        form: 'Director joined',
        filed: '2009-09-14',
        financial_year: null,
        name: 'Kavita Narayanamurthy-Krishnamurthy',
      });
    }

    if (i === 14) {
      filings.push({
        id: `V${seq++}`,
        form: 'Director joined',
        filed: '2018-07-02',
        financial_year: null,
        name: 'Vikramaditya Harshvardhan Gokhale',
      });
    }

    // Add extra compliance and GST/board filings so the timeline exceeds 100 items
    filings.push({
      id: `V${seq++}`,
      form: 'Charge modification',
      filed: `${startYear}-12-05`,
      financial_year: null,
      note: `Working capital limit renewal for ${fy} across Pune, Chennai, and Sanand packaging facilities with detailed collateral schedules`,
    });
    if (i % 2 === 0) {
      filings.push({
        id: `V${seq++}`,
        form: 'Board resolution',
        filed: `${startYear}-09-22`,
        financial_year: null,
        note: `Approved annual capex and statutory compliance calendar for ${fy}`,
      });
    }
  }

  return {
    note: 'Synthetic 21-year stress-test dataset (100+ filings, very long names, multi-crore figures).',
    company:
      'Sri Venkateshwara Precision Automotive Components & Industrial Packaging Solutions India Private Limited (Formerly SVPAC Exports)',
    filings,
  };
}

/**
 * Named presets shown inside the JSON Inspector / Edge-Case Tester.
 */
export const EDGE_CASE_PRESETS = [
  {
    id: 'official',
    label: 'Tarangini (Default)',
    description: 'Official 19-filing dataset with hidden data issues',
    getRawText: () => JSON.stringify(OFFICIAL_FILINGS, null, 2),
  },
  {
    id: 'empty',
    label: 'Empty Filings',
    description: 'Valid JSON company wrapper with zero filings',
    getRawText: () =>
      JSON.stringify(
        {
          company: 'Aarav Mobility Ventures Private Limited',
          note: 'Newly incorporated entity with no MCA filings fetched yet.',
          filings: [],
        },
        null,
        2
      ),
  },
  {
    id: 'malformed',
    label: 'Wrong / Broken JSON',
    description: 'Invalid syntax to test graceful error recovery',
    getRawText: () => `{
  "company": "Broken Records Pvt Ltd",
  "filings": [
    {
      "id": "S1001",
      "form": "Accounts",
      "filed": "2024-10-15",
      "revenue": 142.5,
    // Oops: missing closing bracket & trailing comma below
    { "id": "S1002", "form": "Annual return",
}`,
  },
  {
    id: 'partial',
    label: 'Partially Corrupted',
    description: 'Mix of valid filings and broken rows with bad dates/numbers',
    getRawText: () =>
      JSON.stringify(
        {
          company: 'Navrang Textiles LLP',
          filings: [
            {
              id: 'N101',
              form: 'Incorporation',
              filed: '2021-05-10',
              financial_year: null,
              directors: ['Rohan Mehta', 'Priya Nair'],
              capital_inr: 500000,
            },
            {
              id: 'N102',
              form: 'Accounts',
              filed: 'not-a-real-date',
              financial_year: '2021-22',
              unit: 'lakhs',
              revenue: 'N/A',
              profit: 12.4,
            },
            'unexpected-string-row',
            {
              id: 'N103',
              form: 'Accounts',
              filed: '2023-10-20',
              financial_year: '2022-23',
              unit: 'lakhs',
              revenue: 84.2,
              profit: 9.6,
            },
          ],
        },
        null,
        2
      ),
  },
  {
    id: 'long',
    label: 'Very Long (100+ Filings)',
    description: '21 years, 100+ records, and ultra-long names/notes',
    getRawText: () => JSON.stringify(buildVeryLongDataset(), null, 2),
  },
];
