import { formatCurrencyINR, formatFromLakhs } from '../utils/formatters.js';

/**
 * Scroll-inked 60-second executive narrative (each word fades in from 0.16 -> 1 opacity
 * as the reader scrolls) paired with 3 headline stats over animated hairlines.
 */
export default function StoryBenefits({ analysis, unitMode }) {
  const { narrative, kpis, cleanedCount } = analysis;
  const { firstYear, latestYear } = kpis;

  const words = narrative.trim().split(/\s+/);

  const expansionMultiple =
    firstYear && latestYear && firstYear !== latestYear && firstYear.revenueLakhs > 0
      ? `${(latestYear.revenueLakhs / firstYear.revenueLakhs).toFixed(1)}×`
      : null;

  const stats = [
    {
      value: latestYear
        ? formatFromLakhs(latestYear.revenueLakhs, unitMode)
        : `${cleanedCount} filings`,
      label: latestYear
        ? `FY ${latestYear.financialYear} revenue`
        : 'Cleaned corporate filings',
    },
    {
      value:
        expansionMultiple ||
        (kpis.totalEquityFundingInr > 0
          ? formatCurrencyINR(kpis.totalEquityFundingInr, unitMode)
          : `${kpis.activeDirectorsCount}`),
      label: expansionMultiple
        ? `Revenue growth since FY ${firstYear.financialYear}`
        : kpis.totalEquityFundingInr > 0
        ? 'Total equity funding recorded'
        : 'Active directors on board',
    },
    {
      value: `${kpis.issueCount}`,
      label: `Data anomalies detected & explained`,
    },
  ];

  return (
    <section id="story" className="ttl-sec ttl-benefits" data-sec="story">
      <div className="ttl-wrap ttl-split">
        <div className="ttl-label">The 1-Minute Story</div>
        <div>
          <p className="ttl-benefits-text">
            {words.map((word, idx) => (
              <span key={`${word}-${idx}`}>
                <span className="ttl-bword">{word}</span>
                {idx < words.length - 1 ? ' ' : ''}
              </span>
            ))}
          </p>

          <div className="ttl-stats">
            {stats.map((stat) => (
              <div key={stat.label} className="ttl-stat">
                <span className="ttl-stat-rule" aria-hidden="true" />
                <b>{stat.value}</b>
                <span>{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
