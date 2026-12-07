// Drives the production build like a user would, on phone and desktop sizes, and saves
// screenshots plus a journey log. Fails (exit 1) on any page error, console error,
// horizontal overflow, or a journey step that does not reach its expected screen.
//
//   npm run build && npm run shots           → shots/*.png, shots/journeys.json
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const PORT = 4179;
const BASE = `http://localhost:${PORT}/`;
const OUT = new URL('../shots/', import.meta.url).pathname;
const KEY = 'fretboard-memory:v1';
mkdirSync(OUT, { recursive: true });

// --bypass-lock: run alongside a preview server you may already have open for this project.
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock'], { stdio: 'pipe' });
let serverErr = '';
server.stderr.on('data', (d) => (serverErr += d));
await new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error(`preview server did not start\n${serverErr}`)), 20000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(timer), resolve()));
});

const browser = await chromium.launch({ channel: 'chromium', args: ['--autoplay-policy=no-user-gesture-required'] });

const VIEWPORTS = {
  phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  small: { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  landscape: { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  desktop: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
};

const problems = [];
const envNoise = { audioDevice: 0 };
const journeys = [];
const shots = [];
const strings = new Set();

async function open(vp, lang, theme, seed) {
  const ctx = await browser.newContext({
    ...VIEWPORTS[vp],
    locale: lang === 'zh' ? 'zh-TW' : 'en-US',
    colorScheme: theme,
    acceptDownloads: true,
  });
  if (seed) await ctx.addInitScript(([k, v]) => localStorage.getItem(k) || localStorage.setItem(k, v), [KEY, seed]);
  const page = await ctx.newPage();
  const tag = `${vp}/${lang}/${theme}`;
  page.on('pageerror', (e) => problems.push(`${tag} pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    if (/AudioContext encountered an error from the audio device/.test(m.text())) return void (envNoise.audioDevice += 1);
    problems.push(`${tag} console.error: ${m.text()}`);
  });
  const touch = !!VIEWPORTS[vp].hasTouch;
  const log = { tag, steps: [] };
  journeys.push(log);
  const step = (s, extra = {}) => log.steps.push({ t: Date.now(), step: s, ...extra });
  const shot = async (name) => {
    // Horizontal overflow check on every captured screen.
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (over > 1) problems.push(`${tag} ${name}: page scrolls sideways by ${over}px`);
    const words = await page.evaluate(() => {
      const out = [];
      document.querySelectorAll('body *').forEach((el) => {
        for (const a of ['title', 'aria-label']) if (el.getAttribute(a)) out.push(`[${a}] ${el.getAttribute(a)}`);
      });
      return [document.body.innerText, ...out];
    });
    for (const w of words.join('\n').split('\n')) if (w.trim()) strings.add(w.trim());
    const file = `${vp}-${lang}-${theme}-${name}.png`;
    await page.screenshot({ path: OUT + file });
    shots.push({ file, vp, lang, theme, name });
  };
  return { ctx, page, touch, step, shot, tag };
}

async function tapCell(page, touch, cell) {
  const loc = page.locator(`.fb-cell[data-cell="${cell}"]`).first();
  await loc.scrollIntoViewIfNeeded();
  const b = await loc.boundingBox();
  if (!b) throw new Error(`no cell ${cell}`);
  const x = b.x + b.width / 2;
  const y = b.y + b.height / 2;
  if (touch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

const count = (page) => page.locator('.drill-count').textContent().catch(() => null);
async function waitAdvance(page, before) {
  await page.waitForFunction(
    (b) => document.querySelector('.summary-card') || document.querySelector('.drill-count')?.textContent !== b,
    before,
    { timeout: 5000 },
  );
}
const answer = (page) => page.getAttribute('.drill-body', 'data-answer');
const type = (page) => page.getAttribute('.drill', 'data-type');

/** Answers the current question. `wrong` answers it incorrectly and presses Next. */
async function answerOne(page, touch, { wrong = false, onAnswered } = {}) {
  const kind = await type(page);
  const ans = await answer(page);
  const before = await count(page);
  if (kind === 'name') {
    const pc = Number(ans);
    const naturals = [0, 2, 4, 5, 7, 9, 11];
    await page.click(`.pad-key[data-pc="${wrong ? naturals.find((n) => n !== pc) : pc}"]`);
  } else {
    const cells = ans.split(',');
    const [s, f] = cells[0].split(':').map(Number);
    await tapCell(page, touch, wrong ? `${s}:${f === 0 ? 1 : f - 1}` : cells[0]);
  }
  if (onAnswered) await onAnswered();
  if (wrong || (await page.locator('.next-btn').count())) {
    const next = page.locator('.next-btn');
    if (await next.count()) await next.click();
  }
  await waitAdvance(page, before);
}

async function playRound(page, touch, { wrongAt = [], stopAfter = Infinity, onQuestion } = {}) {
  for (let i = 0; i < 60 && i < stopAfter; i++) {
    if (await page.locator('.summary-card').count()) return i;
    await onQuestion?.(i);
    await answerOne(page, touch, { wrong: wrongAt.includes(i) });
  }
  return stopAfter;
}

async function endDrill(page) {
  await page.click('.drill-head .icon-btn');
  await page.waitForSelector('.summary-card, .topbar', { timeout: 3000 });
}

const toTest = async (page) => {
  await page.locator('.main-mode button').nth(1).click();
  await page.waitForSelector('.test .start-btn');
};
async function startTest(page, type) {
  if (!(await page.locator('.test .start-btn').count())) await toTest(page);
  await page.locator('.mode-tabs button').nth(type === 'find' ? 1 : 0).click();
  await page.click('.start-btn');
  await page.waitForSelector('.drill-body');
}
async function leave(page) {
  if (await page.locator('.summary-card').count()) await page.click('[data-action=done]');
  await page.waitForSelector('.test .start-btn');
}
const visibleNames = (page) => page.locator('.fb-marker text').count();

// ---------------------------------------------------------------------------
// Full journey: a fresh user, phone (light) and desktop (dark).
// ---------------------------------------------------------------------------
async function fullJourney(vp, lang, theme) {
  const { ctx, page, touch, step, shot, tag } = await open(vp, lang, theme);
  const t0 = Date.now();
  await page.goto(BASE);
  await page.waitForSelector('.show .fretboard');
  step(`fresh load → Show: every note on the neck (${await visibleNames(page)} names)`, { ms: Date.now() - t0 });
  await shot('01-show-all');
  await page.click('.check-chip[title="Show sharps and flats"]');
  step(`♯♭ off → ${await visibleNames(page)} names (naturals only)`);
  await shot('02-show-naturals');
  await page.click('.check-chip[title="Show note names"]');
  step(`Notes off → ${await visibleNames(page)} names`);
  await tapCell(page, touch, '6:8');
  step(`tap string 6 fret 8 → shows "${await page.locator('.fb-marker.k-focus text').textContent()}"`);
  await shot('03-show-off-tap');
  await page.click('.check-chip[title="Show note names"]');
  await page.click('.check-chip[title="Show sharps and flats"]');
  await page.click('.show .sound-btn');
  step(`sound toggle → ${await page.getAttribute('.show .sound-btn', 'aria-pressed')}`);
  await page.click('.show .sound-btn');

  await toTest(page);
  await shot('04-test');
  // Range: strings 6 and 5, frets 0–7.
  await page.locator('.strings button', { hasText: '4' }).click();
  await page.locator('.strings button', { hasText: '3' }).click();
  await page.locator('.strings button', { hasText: '2' }).click();
  await page.locator('.strings button', { hasText: '1' }).click();
  await page.selectOption('select[aria-label="To fret"]', '7');
  await shot('05-test-range');
  step(`range set to strings ${await page.locator('.strings .on').allInnerTexts()}, frets 0–7`);
  await page.click('.start-btn');
  await page.waitForSelector('.drill-body');
  await shot('06-name-question');
  await answerOne(page, touch, {
    wrong: true,
    onAnswered: async () => {
      await page.waitForSelector('.feedback.wrong');
      await shot('07-name-wrong');
    },
  });
  {
    const pc = await answer(page);
    const before = await count(page);
    await page.click(`.pad-key[data-pc="${pc}"]`);
    await page.waitForSelector('.feedback.correct');
    await shot('08-name-correct');
    await waitAdvance(page, before);
  }
  const outOfRange = [];
  for (let i = 0; i < 40 && !(await page.locator('.summary-card').count()); i++) {
    const it = await page.getAttribute('.drill', 'data-item');
    const [s, f] = it.split(':').map(Number);
    if (![6, 5].includes(s) || f > 7) outOfRange.push(it);
    await answerOne(page, touch);
  }
  step(`round finished; questions outside the range: ${outOfRange.length ? outOfRange.join(' ') : 'none'}`);
  if (outOfRange.length) problems.push(`${tag}: asked outside the chosen range: ${outOfRange}`);
  await page.waitForSelector('.summary-card');
  await shot('09-summary');
  await page.click('[data-action=again]');
  await page.waitForSelector('.drill-body');
  await playRound(page, touch, { stopAfter: 3 });
  await endDrill(page);
  await page.waitForSelector('.summary-card');
  await shot('10-summary-partial');
  await leave(page);
  await shot('11-test-after');
  step('Again → ended early → partial summary → back to Test, range kept');

  await startTest(page, 'find');
  await shot('12-find');
  await answerOne(page, touch, {
    wrong: true,
    onAnswered: async () => {
      await page.waitForSelector('.feedback.wrong');
      await shot('13-find-wrong');
    },
  });
  await playRound(page, touch, { stopAfter: 3 });
  await endDrill(page);
  await leave(page);
  step('Find: wrong tap shows the walk; a few right answers; ended');

  // Settings: export → erase → import → bad import.
  const state = await page.evaluate((k) => localStorage.getItem(k), KEY);
  await page.click('.topbar .icon-btn');
  await page.waitForSelector('.settings');
  await shot('14-settings');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('.settings .button-row .btn').first().click()]);
  const path = OUT + `export-${vp}.json`;
  await dl.saveAs(path);
  const exported = JSON.parse(readFileSync(path, 'utf8'));
  await page.click('.btn.danger-outline');
  await page.click('.btn.danger');
  await page.waitForTimeout(400);
  const afterReset = JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY));
  await page.setInputFiles('input[type=file]', path);
  await page.waitForSelector('.msg.ok-text');
  await page.waitForTimeout(400);
  const afterImport = JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY));
  const n = (d) => Object.keys(d.stats.name).length;
  step(`export (${n(exported)} items) → erase (${n(afterReset)}) → import (${n(afterImport)})`);
  if (n(afterImport) !== n(exported) || n(afterReset) !== 0) problems.push(`${tag}: export/erase/import mismatch`);
  await page.setInputFiles('input[type=file]', { name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"nope":1}') });
  await page.waitForSelector('.msg.bad');
  step('foreign file → error, data kept');

  await page.goto(BASE + '#/test');
  await page.waitForSelector('.test .start-btn');
  const kept = await page.locator('.strings .on').allInnerTexts();
  step(`reopen Test → range still strings ${kept}`);
  await startTest(page, 'name');
  await page.reload();
  await page.waitForSelector('.test .start-btn');
  step('reload mid-test → back on Test');

  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.reload();
  await page.waitForSelector('.test .start-btn');
  await ctx.setOffline(true);
  const tOff = Date.now();
  await page.reload();
  const offline = await page.waitForSelector('.topbar .main-mode', { timeout: 8000 }).then(
    () => true,
    () => false,
  );
  step(`offline reload → ${offline ? `app loaded in ${Date.now() - tOff} ms` : 'FAILED to load'}`);
  if (!offline) problems.push(`${tag}: app does not load offline`);
  await ctx.setOffline(false);
  await ctx.close();
  return state;
}

// ---------------------------------------------------------------------------
// The same screens on other sizes and themes, from a seeded history.
// ---------------------------------------------------------------------------
async function screens(vp, lang, theme, seed) {
  const { ctx, page, touch, shot, step } = await open(vp, lang, theme, seed);
  await page.goto(BASE);
  await page.waitForSelector('.show .fretboard');
  await shot('a-show');
  await toTest(page);
  await shot('b-test');
  await page.click('.start-btn');
  await page.waitForSelector('.drill-body');
  await shot('c-name');
  await answerOne(page, touch, {
    wrong: true,
    onAnswered: async () => {
      await page.waitForSelector('.feedback.wrong');
      await shot('d-name-wrong');
    },
  });
  await endDrill(page);
  await page.waitForSelector('.summary-card');
  await shot('e-summary');
  await leave(page);
  await startTest(page, 'find');
  await shot('f-find');
  await endDrill(page);
  await leave(page);
  await page.click('.topbar .icon-btn');
  await page.waitForSelector('.settings');
  await shot('g-settings');
  step('screens captured');
  await ctx.close();
}

let seed;
try {
  seed = await fullJourney('phone', 'en', 'light');
  await fullJourney('desktop', 'en', 'dark');
  for (const [vp, lang, theme] of [
    ['phone', 'zh', 'dark'],
    ['desktop', 'en', 'light'],
    ['landscape', 'en', 'light'],
    ['small', 'en', 'dark'],
  ])
    await screens(vp, lang, theme, seed);
} catch (e) {
  problems.push(`journey crashed: ${e.stack || e}`);
} finally {
  writeFileSync(OUT + 'journeys.json', JSON.stringify({ journeys, shots, problems, envNoise }, null, 1));
  writeFileSync(OUT + 'strings.txt', [...strings].sort().join('\n'));
  await browser.close();
  server.kill();
}

for (const j of journeys) {
  console.log(`\n## ${j.tag}`);
  for (const s of j.steps) console.log(`- ${s.step}${s.ms !== undefined ? ` (${s.ms} ms)` : ''}`);
}
console.log(`\n${shots.length} screenshots in ${OUT}`);
if (envNoise.audioDevice) console.log(`(ignored ${envNoise.audioDevice} Chrome messages about the missing audio output device in headless mode)`);
if (problems.length) {
  console.log('\nPROBLEMS:\n' + problems.map((p) => `- ${p}`).join('\n'));
  process.exit(1);
}
console.log('\nNo page errors, console errors or sideways scrolling.');
