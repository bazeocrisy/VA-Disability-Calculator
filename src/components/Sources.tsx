import { COLA_2027 } from '../data/cola';
import { COLA_LAW_2026, RATE_SOURCES, SSA_COLA_ANNOUNCEMENT, formatLongDate } from '../data/provenance';
import { formatPercentFromBasisPoints } from '../lib/money';

const SOURCES = [
  {
    group: 'VA compensation rates',
    links: [
      { href: RATE_SOURCES[2027].sourceUrl, label: 'VA.gov — Current (2027) Veterans disability compensation rates' },
      { href: RATE_SOURCES[2026].sourceUrl, label: 'VA.gov — Past rates: 2026 Veterans disability compensation rates' },
      { href: 'https://www.va.gov/disability/compensation-rates/special-monthly-compensation-rates/', label: 'VA.gov — Special monthly compensation (SMC) rates' },
      { href: 'https://www.va.gov/disability/about-disability-ratings/', label: 'VA.gov — About disability ratings' },
      { href: 'https://www.va.gov/disability/eligibility/special-claims/unemployability/', label: 'VA.gov — Individual Unemployability (TDIU)' },
    ],
  },
  {
    group: 'Federal regulations',
    links: [
      { href: 'https://www.ecfr.gov/current/title-38/chapter-I/part-4/subpart-A/section-4.25', label: '38 CFR § 4.25 — Combined ratings table' },
      { href: 'https://www.ecfr.gov/current/title-38/chapter-I/part-4/subpart-A/section-4.26', label: '38 CFR § 4.26 — Bilateral factor' },
    ],
  },
  {
    group: 'Cost-of-living adjustment and the enacting law',
    links: [
      { href: SSA_COLA_ANNOUNCEMENT.url, label: SSA_COLA_ANNOUNCEMENT.label },
      { href: 'https://www.ssa.gov/news/en/cola/index.html', label: 'SSA — Cost-of-Living Adjustment (COLA) information' },
      ...COLA_LAW_2026.sources.map((l) => ({ href: l.url, label: l.label })),
    ],
  },
];

export function Sources() {
  return (
    <div className="sources">
      <div className="verify-grid">
        {([2026, 2027] as const).map((y) => (
          <div className="verify" key={y}>
            <span className="badge badge--official">Official</span>
            <h3>{y} VA rates</h3>
            <dl className="verify__dates">
              <div>
                <dt>Rates effective</dt>
                <dd>{formatLongDate(RATE_SOURCES[y].effectiveDate)}</dd>
              </div>
              <div>
                <dt>VA page “Last updated”</dt>
                <dd>{formatLongDate(RATE_SOURCES[y].sourcePageLastUpdated)}</dd>
              </div>
              <div>
                <dt>Checked by us against VA.gov</dt>
                <dd>{formatLongDate(RATE_SOURCES[y].verifiedDate)}</dd>
              </div>
            </dl>
            <p>
              Every published cell (122) was compared with the live VA page.{' '}
              {y === 2027
                ? `VA applied the ${formatPercentFromBasisPoints(COLA_2027.basisPoints)} cost-of-living adjustment announced by Social Security on ${formatLongDate(SSA_COLA_ANNOUNCEMENT.date)}, under Public Law ${COLA_LAW_2026.publicLawNumber} (${COLA_LAW_2026.bill}), signed ${formatLongDate(COLA_LAW_2026.signedDate)}.`
                : 'These are VA’s archived 2026 tables.'}
            </p>
          </div>
        ))}
      </div>
      {SOURCES.map((s) => (
        <section key={s.group} className="source-group" aria-label={s.group}>
          <h3>{s.group}</h3>
          <ul>
            {s.links.map((l) => (
              <li key={l.href}>
                <a href={l.href} target="_blank" rel="noopener noreferrer">
                  {l.label}
                  <span className="visually-hidden"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section className="source-group" aria-label="Privacy">
        <h3>Your privacy</h3>
        <p>
          VeteranPay has no accounts, no analytics, no cookies, and no server. Everything you enter stays in your browser
          and disappears when you close the page. We never ask for your name, Social Security number, claim number, or
          medical records.
        </p>
      </section>
    </div>
  );
}
