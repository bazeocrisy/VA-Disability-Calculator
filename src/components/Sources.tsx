import { RATES_2026 } from '../data/rates2026';
import { RATES_2027 } from '../data/rates2027';
import { COLA_2027 } from '../data/cola';
import { formatPercentFromBasisPoints } from '../lib/money';

const SOURCES = [
  {
    group: 'VA compensation rates',
    links: [
      { href: 'https://www.va.gov/disability/compensation-rates/veteran-rates/', label: 'VA.gov — Current Veterans disability compensation rates' },
      { href: 'https://www.va.gov/disability/compensation-rates/veteran-rates/past-rates-2026/', label: 'VA.gov — Past rates: 2026 Veterans disability compensation rates' },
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
    group: 'Cost-of-living adjustment',
    links: [
      { href: COLA_2027.sourceUrl, label: 'SSA — Social Security Announces 3.6 Percent Benefit Increase for 2027 (Oct 14, 2026)' },
      { href: 'https://www.ssa.gov/news/en/cola/index.html', label: 'SSA — Cost-of-Living Adjustment (COLA) information' },
      { href: 'https://www.congress.gov/bill/119th-congress/house-bill/8552', label: 'Congress.gov — H.R. 8552, Veterans’ Compensation Cost-of-Living Adjustment Act of 2026 (Public Law 119-149, Nov 23, 2026)' },
      { href: 'https://www.whitehouse.gov/briefings-statements/2026/11/congressional-bills-h-r-1550-h-r-4930-and-h-r-8552-signed-into-law/', label: 'White House — H.R. 8552 signed into law (Nov 23, 2026)' },
      { href: 'https://www.govinfo.gov/app/details/BILLS-119hr8552enr', label: 'GovInfo — H.R. 8552 enrolled bill text' },
    ],
  },
];

export function Sources() {
  return (
    <div className="sources">
      <div className="verify-grid">
        <div className="verify">
          <span className="badge badge--official">Official</span>
          <h3>2026 VA rates</h3>
          <p>
            Effective December 1, 2025 (now VA’s past rates). Every one of the 122 published cells was copied from VA.gov
            and checked against saved copies of VA’s page from November 18, 2026 and of VA’s past-rates page from{' '}
            {RATES_2026.retrievedDate}.
          </p>
        </div>
        <div className="verify">
          <span className="badge badge--official">Official</span>
          <h3>2027 VA rates</h3>
          <p>
            Effective December 1, 2026. VA applied the {formatPercentFromBasisPoints(COLA_2027.basisPoints)} cost-of-living
            adjustment announced by Social Security on October 14, 2026, as required by Public Law 119-149, and published
            its 2027 tables on VA.gov. All 122 cells were checked against a saved copy of VA’s page from{' '}
            {RATES_2027.retrievedDate}.
          </p>
        </div>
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
