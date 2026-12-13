import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import App from '../App';

afterEach(() => {
  cleanup();
  window.location.hash = '';
});

const parentsGroup = () => screen.getByRole('group', { name: 'Dependent parents' });
const affect = () => {
  fireEvent.click(screen.getByLabelText('80%'));
  fireEvent.click(within(parentsGroup()).getByLabelText('1'));
};

describe('VP-002 advisory in the UI (accessible, prominent, only for the affected household)', () => {
  it('is absent for the default household', () => {
    render(<App />);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(document.querySelector('[data-advisory]')).toBeNull();
  });

  it('appears for 80% + 1 parent + no spouse/children, as an alert with a heading, and keeps VA’s published amount', () => {
    render(<App />);
    affect();
    const alert = screen.getByRole('alert');
    expect(alert.getAttribute('data-advisory')).toBe('VA-2027-80-1-PARENT-ONLY');
    // accessible name comes from its heading, and the heading is a real heading (screen readers can jump to it)
    const heading = within(alert).getByRole('heading', { level: 3 });
    expect(alert.getAttribute('aria-labelledby')).toBe(heading.id);
    expect(heading.textContent).toContain('Advisory:');
    expect(heading.textContent).toContain('Check this amount');
    // the warning symbol is decorative; the word "Advisory" carries the meaning (not colour or icon alone)
    expect(heading.querySelector('[aria-hidden="true"]')?.textContent).toContain('⚠');
    const text = alert.textContent!;
    expect(text).toContain('$2,383.83');
    expect(text).toContain('$2,323.83');
    expect(text).toContain('$60.00 less per month ($720.00 annualized)');
    // the displayed 2027 amount is VA's published figure
    expect(screen.getAllByText('$2,383.83').length).toBeGreaterThan(1);
    expect(screen.queryAllByText('$2,323.83').filter((e) => !alert.contains(e))).toHaveLength(0);
  });

  it('is rendered before the result cards (prominent) and not hidden from assistive technology or print', () => {
    render(<App />);
    affect();
    const alert = screen.getByRole('alert');
    const grid = document.querySelector('.result-grid')!;
    expect(alert.compareDocumentPosition(grid) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(alert.closest('[aria-hidden="true"]')).toBeNull();
    expect(alert.closest('.no-print')).toBeNull();
    const css = readFileSync(resolve(__dirname, '../styles.css'), 'utf8');
    const printBlock = css.slice(css.indexOf('@media print'));
    const hiddenInPrint = printBlock.slice(0, printBlock.indexOf('{'));
    expect(hiddenInPrint).not.toMatch(/advisory/);
    expect(css).toMatch(/\.advisory\s*{[^}]*border: 3px solid/); // a visible border, so it survives black-and-white print
    expect(css).toMatch(/\.advisory\s*{[^}]*break-inside: avoid/);
  });

  it('disappears as soon as the household changes (any neighbouring input)', () => {
    render(<App />);
    affect();
    expect(screen.getByRole('alert')).toBeTruthy();
    fireEvent.click(within(parentsGroup()).getByLabelText('2'));
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.click(within(parentsGroup()).getByLabelText('1'));
    expect(screen.getByRole('alert')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('70%'));
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.click(screen.getByLabelText('80%'));
    fireEvent.click(screen.getByLabelText('Married'));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('Copy summary includes the advisory for the affected household', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<App />);
    affect();
    fireEvent.click(screen.getByRole('button', { name: 'Copy summary' }));
    await waitFor(() => expect(writeText).toHaveBeenCalled());
    const copied = writeText.mock.calls[0][0] as string;
    expect(copied).toContain('ADVISORY — Check this amount');
    expect(copied).toContain('$2,383.83');
    expect(copied).toContain('annualized (monthly × 12)');
  });

  it('Copy summary has no advisory for an unaffected household', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Copy summary' }));
    await waitFor(() => expect(writeText).toHaveBeenCalled());
    expect(writeText.mock.calls[0][0]).not.toContain('ADVISORY');
  });
});
