import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import App from '../App';
import { FLAG_GEOMETRY, FLAG_STAR_COUNT } from '../components/AmericanFlag';
import { BRANCHES } from '../components/Hero';

afterEach(() => {
  cleanup();
  window.location.hash = '';
});

describe('App', () => {
  it('shows the hero headline, both CTAs, and the independence disclaimer', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/You served\.\s*You earned it\./i);
    expect(screen.getByText('Know Your Rating. Understand Your Benefits. Calculate Your Compensation.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Calculate My VA Compensation' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Calculate My Combined Rating' })).toBeTruthy();
    expect(
      screen.getByText('Independent veteran resource. Not affiliated with the U.S. Department of Veterans Affairs.'),
    ).toBeTruthy();
  });

  it('represents all six branches', () => {
    render(<App />);
    const list = screen.getByRole('list', { name: /six branches/i });
    const names = within(list).getAllByRole('listitem').map((li) => li.textContent);
    for (const b of ['Army', 'Navy', 'Marine Corps', 'Air Force', 'Coast Guard', 'Space Force']) {
      expect(names.some((n) => n?.includes(b))).toBe(true);
    }
    expect(BRANCHES).toHaveLength(6);
  });

  it('shows the reviewed hero artwork with descriptive alt text and responsive sources', () => {
    const { container } = render(<App />);
    const img = screen.getByRole('img', { name: /Six Black American service members/i }) as HTMLImageElement;
    expect(img.getAttribute('alt')).toMatch(/Army, Navy, Marine Corps, Air Force, Coast Guard, and Space Force/);
    expect(img.getAttribute('src')).toMatch(/hero\/service-members-960\.jpg$/);
    const sources = container.querySelectorAll('.hero__art source');
    expect(sources).toHaveLength(2);
    expect(sources[0].getAttribute('srcset')).toMatch(/service-members-1600\.webp 1600w/);
    expect(screen.queryByRole('img', { name: /Placeholder for hero artwork/i })).toBeNull();
  });

  it('labels both 2026 and 2027 results as official VA rates with dates, and nothing is PROJECTED', () => {
    render(<App />);
    expect(screen.getAllByText('Official VA rate')).toHaveLength(2);
    expect(screen.getByText('2027 Official')).toBeTruthy();
    expect(screen.queryByText('PROJECTED')).toBeNull();
    expect(document.body.textContent).not.toMatch(/projected|projection/i);
    const text = document.body.textContent!.replace(/\s+/g, ' ');
    expect(text).toContain('Rates effective Dec 1, 2025 · checked against VA.gov on Dec 2, 2026');
    expect(text).toContain('Rates effective Dec 1, 2026 · checked against VA.gov on Dec 2, 2026 · 3.6% COLA');
  });
  it('2027 default 70% veteran-alone shows the official $1,873.55', () => {
    render(<App />);
    expect(screen.getAllByText('$1,873.55').length).toBeGreaterThan(0);
  });

  it('computes the default 70% veteran-alone amount and updates on input', () => {
    render(<App />);
    expect(screen.getAllByText('$1,808.45').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByLabelText('100%'));
    expect(screen.getAllByText('$3,938.58').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByLabelText('Married'));
    expect(screen.getAllByText('$4,158.17').length).toBeGreaterThan(0);
  });

  it('SMC label says it is not estimated; TDIU guidance is prominent and repeated by the result', () => {
    render(<App />);
    const smc = screen.getByLabelText(/Special Monthly Compensation \(SMC\)/);
    expect(smc.closest('label')!.textContent).toMatch(/not estimated here/);
    const note = document.querySelector('.tdiu-note')!;
    expect(note.textContent).toMatch(/VA pays at the\s+100% rate/);
    expect(note.classList.contains('field__hint')).toBe(false); // no longer muted small print
    const inline = document.querySelector('.calc__results .tdiu-inline')!;
    expect(inline.textContent).toMatch(/Granted TDIU\? VA pays it at the 100% rate/);
    // TDIU is never assumed: the selected rating is unchanged (70%) and its official amount still shows
    expect(screen.getByRole('heading', { name: /Your estimated compensation at 70%/ })).toBeTruthy();
    expect(screen.getAllByText('$1,808.45').length).toBeGreaterThan(0);
  });

  it('shows a warning and no amount for SMC', () => {
    render(<App />);
    fireEvent.click(screen.getByLabelText(/Special Monthly Compensation/));
    expect(screen.getAllByText('No estimate shown.').length).toBe(2);
    expect(screen.queryByText('$1,808.45')).toBeNull();
  });

  it('adult child permanently incapable of self-support: yes/no control, warning, no totals', () => {
    render(<App />);
    const box = screen.getByLabelText(/permanently incapable of self-support/);
    expect((box as HTMLInputElement).type).toBe('checkbox');
    fireEvent.click(box);
    expect(screen.getAllByText('No estimate shown.').length).toBe(2);
    expect(screen.queryByText('$1,808.45')).toBeNull();
    expect(screen.queryByText(/COLA difference/)).toBeNull();
    expect(screen.getAllByText(/does not yet include that dependent status/).length).toBe(2);
    expect(screen.getByText(/never ask for medical details/)).toBeTruthy();
    // no free-text or medical fields exist anywhere in the calculator
    expect(document.querySelectorAll('textarea, input[type="text"], input[type="file"], input[type="date"]').length).toBe(0);
  });

  it('Sources lists 2027 as official VA rates effective Dec 1, 2026, and cites H.R. 8552', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: 'Sources' }));
    const verify = document.querySelector('.verify-grid')!.textContent!.replace(/\s+/g, ' ');
    expect(verify).toContain('2027 VA rates');
    // three DIFFERENT dates, each labelled: effective date, VA page "Last updated", our verification date
    const dates = [...document.querySelectorAll('.verify')].map((v) =>
      Object.fromEntries([...v.querySelectorAll('.verify__dates div')].map((d) => [d.querySelector('dt')!.textContent, d.querySelector('dd')!.textContent])),
    );
    expect(dates).toEqual([
      { 'Rates effective': 'December 1, 2025', 'VA page “Last updated”': 'December 1, 2026', 'Checked by us against VA.gov': 'December 2, 2026' },
      { 'Rates effective': 'December 1, 2026', 'VA page “Last updated”': 'December 1, 2026', 'Checked by us against VA.gov': 'December 2, 2026' },
    ]);
    expect(verify).toContain('Public Law 119-149 (H.R. 8552), signed November 23, 2026');
    expect(verify).not.toMatch(/× 3\.6%/);
    const hrefs = [...document.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('https://www.va.gov/disability/compensation-rates/veteran-rates/past-rates-2026/');
    expect(hrefs).toContain('https://www.govinfo.gov/content/pkg/HOB-2026/html/HOB-2026-hr8552.htm');
    expect(hrefs).toContain('https://www.archives.gov/federal-register/laws/current.html');
    expect(hrefs.some((h) => h?.includes('whitehouse.gov'))).toBe(true);
    expect(document.body.textContent).not.toMatch(/unconfirmed|not yet confirmed|pending bill|S\. 4487/i);
  });

  it('renders without React warnings (incl. fetchpriority) and sets the hero image priority attribute', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container } = render(<App />);
    for (const t of ['Combined Rating', 'How It Works', 'Sources', 'Quick Pay']) {
      fireEvent.click(screen.getByRole('tab', { name: t }));
    }
    const calls = [...spy.mock.calls, ...warn.mock.calls].map((c) => String(c[0]));
    spy.mockRestore();
    warn.mockRestore();
    expect(calls).toEqual([]);
    expect(container.querySelector('.hero__art img')!.getAttribute('fetchpriority')).toBe('high');
  });

  it('tabs: keyboard arrows move between sections', () => {
    render(<App />);
    const tab = screen.getByRole('tab', { name: 'Quick Pay' });
    tab.focus();
    fireEvent.keyDown(tab, { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: 'Combined Rating' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('heading', { name: 'Combined Disability Rating Calculator' })).toBeTruthy();
  });

  it('combined rating defaults to 50/30/20 → 70% and can feed Quick Pay', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: 'Combined Rating' }));
    expect(screen.getByText('70%', { selector: '.combined-hero__value' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Use 70% in the compensation calculator/ }));
    expect(screen.getByRole('tab', { name: 'Quick Pay' }).getAttribute('aria-selected')).toBe('true');
  });
});

describe('American flag', () => {
  it('has 50 stars and official proportions', () => {
    expect(FLAG_STAR_COUNT).toBe(50);
    expect(FLAG_GEOMETRY.B / FLAG_GEOMETRY.A).toBeCloseTo(1.9);
    expect(FLAG_GEOMETRY.C / FLAG_GEOMETRY.A).toBeCloseTo(7 / 13);
    expect(FLAG_GEOMETRY.D / FLAG_GEOMETRY.A).toBeCloseTo(0.76);
  });
  it('renders 7 red stripes', () => {
    const { container } = render(<App />);
    const svg = container.querySelector('.hero__flag-svg')!;
    expect(svg.querySelectorAll('rect[fill="#B22234"]').length).toBe(7);
  });
});

describe('annualized wording in the rendered UI (VP-007)', () => {
  it('labels monthly × 12 as annualized everywhere and explains it is not a guaranteed yearly payment', () => {
    render(<App />);
    const text = document.body.textContent!.replace(/\s+/g, ' ');
    expect(text).toContain('annualized (monthly × 12)');
    expect(text).toContain('Annualized (× 12)');
    expect(text).toContain('not a guaranteed calendar-year payment');
    expect(text).not.toMatch(/per year|\/year|Annual \(×/);
  });
});
