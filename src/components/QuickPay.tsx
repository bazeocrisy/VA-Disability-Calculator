import { useId, useMemo, useState } from 'react';
import { RATES_2026 } from '../data/rates2026';
import { RATES_2027 } from '../data/rates2027';
import { COLA_2027 } from '../data/cola';
import { COLA_LAW_2026, RATE_SOURCES, formatLongDate, formatShortDate } from '../data/provenance';
import type { Advisory } from '../lib/advisories';
import { PAYABLE_RATINGS, type PayableRating } from '../data/types';
import { calculateCompensation, MAX_CHILDREN, type CompensationResult, type Household } from '../lib/compensation';
import { formatCents, formatPercentFromBasisPoints, formatSignedCents } from '../lib/money';
import { buildSummary } from '../lib/summary';

export const DEFAULT_HOUSEHOLD: Household = {
  rating: 70,
  hasSpouse: false,
  spouseAidAndAttendance: false,
  dependentParents: 0,
  childrenUnder18: 0,
  schoolChildren: 0,
  receivesSMC: false,
  permanentlyIncapableAdultChild: false,
};

interface Props {
  household: Household;
  onChange: (h: Household) => void;
}

function Stepper({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  value: number;
  onChange: (v: number) => void;
}) {
  const id = useId();
  const hintId = `${id}-hint`;
  const clamp = (v: number) => Math.max(0, Math.min(MAX_CHILDREN, Number.isFinite(v) ? Math.trunc(v) : 0));
  return (
    <div className="field">
      <label htmlFor={id} className="field__label">
        {label}
      </label>
      {hint && (
        <p id={hintId} className="field__hint">
          {hint}
        </p>
      )}
      <div className="stepper">
        <button
          type="button"
          className="stepper__btn"
          onClick={() => onChange(clamp(value - 1))}
          disabled={value <= 0}
          aria-label={`Decrease ${label}`}
        >
          −
        </button>
        <input
          id={id}
          className="stepper__input"
          type="number"
          inputMode="numeric"
          min={0}
          max={MAX_CHILDREN}
          step={1}
          value={value}
          aria-describedby={hint ? hintId : undefined}
          onChange={(e) => onChange(clamp(Number(e.target.value)))}
        />
        <button
          type="button"
          className="stepper__btn"
          onClick={() => onChange(clamp(value + 1))}
          disabled={value >= MAX_CHILDREN}
          aria-label={`Increase ${label}`}
        >
          +
        </button>
      </div>
    </div>
  );
}

function ResultCard({ result, year }: { result: CompensationResult; year: 2026 | 2027 }) {
  const kind = `official-${year}`;
  const title = `${year} Official`;
  return (
    <article className={`result-card result-card--${kind}`} aria-labelledby={`card-${kind}`}>
      <header className="result-card__head">
        <h3 id={`card-${kind}`} className="result-card__title">
          {title}
        </h3>
        <span className="badge badge--official">Official VA rate</span>
      </header>
      <p className="result-card__meta">
        Rates effective {formatShortDate(RATE_SOURCES[year].effectiveDate)} · checked against VA.gov on{' '}
        {formatShortDate(RATE_SOURCES[year].verifiedDate)}
        {year === 2027 ? ` · ${formatPercentFromBasisPoints(COLA_2027.basisPoints)} COLA` : ''}
      </p>
      {result.kind === 'ok' ? (
        <>
          <p className="result-card__amount">
            <span className="visually-hidden">Monthly: </span>
            {formatCents(result.monthly)}
            <span className="result-card__per">/month</span>
          </p>
          <p className="result-card__annual">
            {formatCents(result.annualized)} <span>annualized (monthly × 12)</span>
          </p>
          <details className="breakdown">
            <summary>Itemized breakdown</summary>
            <table>
              <caption className="visually-hidden">{title} itemized monthly breakdown</caption>
              <thead>
                <tr>
                  <th scope="col">Item</th>
                  <th scope="col" className="num">
                    Monthly
                  </th>
                </tr>
              </thead>
              <tbody>
                {result.lines.map((l) => (
                  <tr key={l.label}>
                    <th scope="row">
                      {l.label}
                      <span className="breakdown__src">{l.source}</span>
                    </th>
                    <td className="num">{formatCents(l.cents)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Total monthly</th>
                  <td className="num">{formatCents(result.monthly)}</td>
                </tr>
                <tr>
                  <th scope="row">Annualized (monthly × 12)</th>
                  <td className="num">{formatCents(result.annualized)}</td>
                </tr>
              </tfoot>
            </table>
          </details>
        </>
      ) : result.kind === 'unsupported' ? (
        <div className="alert alert--warn" role="note">
          <strong>No estimate shown.</strong>
          <ul>
            {result.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="alert alert--error">
          <ul>
            {result.errors.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}

function AdvisoryBox({ advisories }: { advisories: Advisory[] }) {
  return (
    <>
      {advisories.map((a) => (
        <section key={a.id} className="advisory" role="alert" aria-labelledby={`advisory-${a.id}`} data-advisory={a.id}>
          <h3 id={`advisory-${a.id}`} className="advisory__title">
            <span aria-hidden="true">⚠ </span>
            <span className="advisory__label">Advisory: </span>
            {a.title}
          </h3>
          {a.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </section>
      ))}
    </>
  );
}

export function QuickPay({ household: h, onChange }: Props) {
  const [copied, setCopied] = useState<'idle' | 'ok' | 'fail'>('idle');
  const set = (patch: Partial<Household>) => {
    setCopied('idle');
    onChange({ ...h, ...patch });
  };
  const r2026 = useMemo(() => calculateCompensation(h, RATES_2026), [h]);
  const r2027 = useMemo(() => calculateCompensation(h, RATES_2027), [h]);
  const both = r2026.kind === 'ok' && r2027.kind === 'ok';
  const diffMonthly = both ? r2027.monthly - r2026.monthly : 0;
  const lowRating = h.rating === 10 || h.rating === 20;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(buildSummary(h, r2026, r2027));
      setCopied('ok');
    } catch {
      setCopied('fail');
    }
  };

  return (
    <div className="calc">
      <form className="calc__form panel" onSubmit={(e) => e.preventDefault()} aria-label="Compensation inputs">
        <fieldset className="field">
          <legend className="field__label">Your VA disability rating</legend>
          <p className="field__hint">Your combined rating from VA (10% to 100%).</p>
          <div className="chips">
            {PAYABLE_RATINGS.map((r) => (
              <label key={r} className="chip">
                <input
                  type="radio"
                  name="rating"
                  value={r}
                  checked={h.rating === r}
                  onChange={() => set({ rating: r as PayableRating })}
                />
                <span>{r}%</span>
              </label>
            ))}
          </div>
        </fieldset>

        {lowRating && (
          <p className="alert alert--info" role="note">
            At 10% and 20%, VA does not pay more for a spouse, children, or parents. Dependent answers below won’t change
            your amount.
          </p>
        )}

        <fieldset className="field">
          <legend className="field__label">Are you married?</legend>
          <div className="segmented">
            {[
              { v: false, l: 'No spouse' },
              { v: true, l: 'Married' },
            ].map((o) => (
              <label key={String(o.v)} className="segmented__opt">
                <input
                  type="radio"
                  name="spouse"
                  checked={h.hasSpouse === o.v}
                  onChange={() => set({ hasSpouse: o.v, spouseAidAndAttendance: o.v ? h.spouseAidAndAttendance : false })}
                />
                <span>{o.l}</span>
              </label>
            ))}
          </div>
          {h.hasSpouse && (
            <label className="check">
              <input
                type="checkbox"
                checked={h.spouseAidAndAttendance}
                onChange={(e) => set({ spouseAidAndAttendance: e.target.checked })}
              />
              <span>
                My spouse receives <strong>Aid and Attendance</strong> (VA has approved it)
              </span>
            </label>
          )}
        </fieldset>

        <div className="field-row">
          <Stepper
            label="Children under 18"
            value={h.childrenUnder18}
            onChange={(v) => set({ childrenUnder18: v })}
          />
          <Stepper
            label="Children 18–23 in school"
            hint="In a VA-approved school program"
            value={h.schoolChildren}
            onChange={(v) => set({ schoolChildren: v })}
          />
        </div>

        <fieldset className="field">
          <legend className="field__label">Dependent parents</legend>
          <div className="segmented">
            {([0, 1, 2] as const).map((p) => (
              <label key={p} className="segmented__opt">
                <input
                  type="radio"
                  name="parents"
                  checked={h.dependentParents === p}
                  onChange={() => set({ dependentParents: p })}
                />
                <span>{p}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="field field--special">
          <legend className="field__label">Special situations</legend>
          <label className="check">
            <input type="checkbox" checked={!!h.receivesSMC} onChange={(e) => set({ receivesSMC: e.target.checked })} />
            <span>
              VA has awarded me Special Monthly Compensation (SMC) — <strong>not estimated here</strong>
            </span>
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={!!h.permanentlyIncapableAdultChild}
              onChange={(e) => set({ permanentlyIncapableAdultChild: e.target.checked })}
            />
            <span>
              VA has recognized one of my children, age 18 or older, as <strong>permanently incapable of self-support</strong>
            </span>
          </label>
          <p className="field__hint">Just yes or no — we never ask for medical details.</p>
          <p className="tdiu-note">
            <strong>TDIU:</strong> if VA has granted Total Disability based on Individual Unemployability, VA pays at the
            100% rate — select 100% only if VA has granted it. This calculator never assumes TDIU or SMC.
          </p>
        </fieldset>

        <div className="calc__actions">
          <button type="button" className="btn btn--secondary" onClick={() => onChange(DEFAULT_HOUSEHOLD)}>
            Reset calculator
          </button>
        </div>
      </form>

      <section className="calc__results" aria-labelledby="results-title">
        <h2 id="results-title" className="section-subtitle">
          Your estimated compensation at {h.rating}%
        </h2>
        <p className="visually-hidden" aria-live="polite">
          {r2026.kind === 'ok'
            ? `2026 official monthly amount ${formatCents(r2026.monthly)}.`
            : 'No estimate shown for this situation.'}
          {r2027.kind === 'ok' ? ` 2027 official monthly amount ${formatCents(r2027.monthly)}.` : ''}
        </p>
        <p className="tdiu-inline">
          <strong>Granted TDIU?</strong> VA pays it at the 100% rate — choose 100% only if VA has granted it.
        </p>
        <AdvisoryBox advisories={r2027.kind === 'ok' ? r2027.advisories : []} />
        <div className="result-grid">
          <ResultCard result={r2026} year={2026} />
          <ResultCard result={r2027} year={2027} />
        </div>

        {both && (
          <article className="cola-card" aria-labelledby="cola-title">
            <h3 id="cola-title">COLA difference (2027 official − 2026 official)</h3>
            <dl>
              <div>
                <dt>Monthly</dt>
                <dd>{formatSignedCents(diffMonthly)}</dd>
              </div>
              <div>
                <dt>Annualized (× 12)</dt>
                <dd>{formatSignedCents(diffMonthly * 12)}</dd>
              </div>
              <div>
                <dt>COLA used</dt>
                <dd>{formatPercentFromBasisPoints(COLA_2027.basisPoints)}</dd>
              </div>
            </dl>
          </article>
        )}

        {r2026.kind === 'ok' && r2026.notes.length > 0 && (
          <ul className="notes">
            {r2026.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        )}

        <div className="source-note" role="note">
          <strong>About these figures:</strong> The Social Security Administration announced a{' '}
          {formatPercentFromBasisPoints(COLA_2027.basisPoints)} cost-of-living adjustment on October 14, 2026. The{' '}
          {COLA_LAW_2026.title} ({COLA_LAW_2026.bill}, Public Law {COLA_LAW_2026.publicLawNumber}), signed{' '}
          {formatLongDate(COLA_LAW_2026.signedDate)}, applies it to VA compensation from {formatLongDate(COLA_LAW_2026.effectiveDate)}. The 2027
          amounts are the tables published on VA.gov, checked {formatLongDate(RATE_SOURCES[2027].verifiedDate)}. VA decides your exact payment.
          <span className="annualized-note">
            {' '}
            “Annualized” means the monthly amount × 12. It is an illustration, not a guaranteed calendar-year payment: what you
            actually receive depends on your effective dates, VA decisions, and future rate changes.
          </span>
        </div>

        <div className="calc__actions no-print">
          <button type="button" className="btn btn--secondary" onClick={copy}>
            Copy summary
          </button>
          <button type="button" className="btn btn--secondary" onClick={() => {
              document.querySelectorAll('details.breakdown').forEach((d) => ((d as HTMLDetailsElement).open = true));
              window.print();
            }}>
            Print summary
          </button>
          <span className="copy-status" role="status">
            {copied === 'ok' ? 'Summary copied to clipboard.' : copied === 'fail' ? 'Copy failed — try Print instead.' : ''}
          </span>
        </div>
        <p className="fineprint">
          Estimates use VA’s published tables for your rating and household. VA determines your actual payment. Nothing
          you enter leaves your device.
        </p>
      </section>
    </div>
  );
}
