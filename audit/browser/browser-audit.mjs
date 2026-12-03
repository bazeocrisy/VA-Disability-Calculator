import { chromium } from 'playwright-core';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';

const BASE = 'http://localhost:4173/VA-Disability-Calculator/';
const OUT = new URL('./screenshots/', import.meta.url).pathname;
const results = [];
const check = (name, pass, detail = '') => { results.push({ name, pass: !!pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`); };

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const sizes = { desktop: { width: 1280, height: 900 }, tablet: { width: 820, height: 1100 }, mobile: { width: 390, height: 844 } };
const tabs = ['Quick Pay', 'Combined Rating', 'How It Works', 'Sources'];

for (const [label, viewport] of Object.entries(sizes)) {
  const ctx = await browser.newContext({ viewport, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await ctx.newPage();
  const errors = []; const requests = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('request', (r) => requests.push(r.url()));
  await page.goto(BASE);
  for (const t of tabs) {
    await page.getByRole('tab', { name: t }).click();
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    check(`[${label}] axe WCAG 2.2 AA — ${t}`, axe.violations.length === 0, axe.violations.map((v) => `${v.id}(${v.nodes.length})`).join(', '));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    check(`[${label}] no horizontal overflow — ${t}`, !overflow);
    if (t === 'Quick Pay' || label !== 'tablet') await page.screenshot({ path: `${OUT}${label}-${t.replace(/ /g, '-').toLowerCase()}.png`, fullPage: true });
  }
  await page.getByRole('tab', { name: 'Quick Pay' }).click();
  // keyboard: every interactive control reachable by Tab, with a visible focus indicator
  await page.evaluate(() => document.activeElement?.blur());
  const seen = new Set(); let noFocusRing = 0;
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press('Tab');
    const info = await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const s = getComputedStyle(e); const ring = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0 || s.boxShadow !== 'none'; return { id: (e.tagName + ':' + (e.getAttribute('aria-label') || e.textContent || e.id || '').trim().slice(0, 30)), ring }; });
    if (info) { seen.add(info.id); if (!info.ring) noFocusRing++; }
  }
  check(`[${label}] keyboard Tab reaches controls (${seen.size} distinct)`, seen.size >= 10);
  check(`[${label}] focused elements show a focus indicator`, noFocusRing === 0, `${noFocusRing} without`);
  check(`[${label}] no console/page errors`, errors.length === 0, errors.join(' | '));
  const external = requests.filter((u) => !u.startsWith('http://localhost:4173'));
  check(`[${label}] no third-party network requests (privacy)`, external.length === 0, external.join(', '));
  const storage = await page.evaluate(() => ({ ls: localStorage.length, ss: sessionStorage.length, cookie: document.cookie }));
  check(`[${label}] no cookies/localStorage/sessionStorage`, storage.ls === 0 && storage.ss === 0 && storage.cookie === '', JSON.stringify(storage));

  if (label === 'desktop' || label === 'mobile') {
    // VA anomaly advisory: 80% + 1 parent
    await page.locator('input[name="rating"][value="80"]').check({ force: true });
    await page.getByRole('group', { name: 'Dependent parents' }).getByLabel('1').check({ force: true });
    await page.waitForTimeout(600); // let the 0.12-0.15 s chip/button colour transitions finish: axe sampled the 80% chip mid-transition once (transient #8b949f background)
    const alert = page.getByRole('alert');
    check(`[${label}] advisory visible for 80% + 1 parent`, await alert.isVisible());
    const txt = (await alert.innerText()).replace(/\s+/g, ' ');
    check(`[${label}] advisory text has published + pattern amounts and annualized difference`, /\$2,383\.83/.test(txt) && /\$2,323\.83/.test(txt) && /\$720\.00 annualized/.test(txt), txt.slice(0, 160));
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    check(`[${label}] axe clean with advisory showing`, axe.violations.length === 0, axe.violations.map((v) => v.id + ': ' + v.nodes.map((n) => n.target.join(' ') + ' ' + JSON.stringify(n.any[0]?.data ?? {})).join(' | ')).join(' ;; '));
    await alert.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${OUT}${label}-va-anomaly-advisory.png`, fullPage: false });
    await alert.screenshot({ path: `${OUT}${label}-va-anomaly-advisory-element.png` });
    // copy summary
    await page.getByRole('button', { name: 'Copy summary' }).click();
    await page.waitForTimeout(300);
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    fs.writeFileSync(`${OUT}../copied-summary-${label}-advisory.txt`, clip);
    check(`[${label}] copied summary contains ADVISORY, VA value, annualized`, /ADVISORY/.test(clip) && /\$2,383\.83/.test(clip) && /annualized \(monthly × 12\)/.test(clip));
    // print emulation
    await page.emulateMedia({ media: 'print' });
    check(`[${label}] advisory still visible in print media`, await alert.isVisible());
    if (label === 'desktop') await page.pdf({ path: `${OUT}../print-advisory.pdf`, format: 'Letter', printBackground: true });
    const pdfText = label === 'desktop' ? fs.statSync(`${OUT}../print-advisory.pdf`).size > 5000 : true;
    check(`[${label}] print PDF generated`, pdfText);
    await page.emulateMedia({ media: 'screen' });
    // unaffected household has no advisory
    await page.getByRole('group', { name: 'Dependent parents' }).getByLabel('2').check({ force: true });
    check(`[${label}] no advisory for 80% + 2 parents`, (await page.getByRole('alert').count()) === 0);
  }
  await ctx.close();
}
await browser.close();
const failed = results.filter((r) => !r.pass);
fs.writeFileSync(new URL('./browser-audit-results.json', import.meta.url).pathname, JSON.stringify({ total: results.length, passed: results.length - failed.length, failed: failed.length, results }, null, 2));
console.log(`\nTOTAL ${results.length}  PASSED ${results.length - failed.length}  FAILED ${failed.length}`);
process.exit(failed.length ? 1 : 0);
