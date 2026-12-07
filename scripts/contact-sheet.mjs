// Puts every screenshot from `npm run shots` on one page per viewport → shots/sheet-<vp>.png and shots/index.html
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';

const OUT = new URL('../shots/', import.meta.url).pathname;
const { shots } = JSON.parse(readFileSync(OUT + 'journeys.json', 'utf8'));
const groups = {};
for (const s of shots) (groups[`${s.vp}-${s.theme}`] ??= []).push(s);

const page = (title, items, width) => `<!doctype html><meta charset="utf-8"><title>${title}</title>
<style>body{margin:0;padding:16px;font:13px system-ui;background:#888}h1{font-size:16px;margin:0 0 12px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(${width}px,1fr));gap:12px}
figure{margin:0;background:#fff;padding:6px;border-radius:6px}img{width:100%;display:block}figcaption{padding-top:4px}</style>
<h1>${title}</h1><div class="grid">${items.map((s) => `<figure><img src="${s.file}"><figcaption>${s.name}</figcaption></figure>`).join('')}</div>`;

writeFileSync(OUT + 'index.html', Object.entries(groups).map(([g, items]) => page(g, items, items[0].vp === 'desktop' || items[0].vp === 'landscape' ? 380 : 190)).join('\n'));
const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: { width: 1600, height: 900 } });
for (const [g, items] of Object.entries(groups)) {
  const wide = items[0].vp === 'desktop' || items[0].vp === 'landscape';
  writeFileSync(OUT + `sheet-${g}.html`, page(g, items, wide ? 380 : 190));
  await tab.goto('file://' + OUT + `sheet-${g}.html`);
  await tab.waitForLoadState('load');
  await tab.screenshot({ path: OUT + `sheet-${g}.png`, fullPage: true });
}
await browser.close();
console.log(Object.keys(groups).map((g) => OUT + `sheet-${g}.png`).join('\n'));
