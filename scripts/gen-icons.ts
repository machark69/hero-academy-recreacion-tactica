// Genera los iconos PNG de la PWA a partir del emblema SVG original (usa el Chromium de Playwright).
import { writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { logoSVG } from '../src/ui/art';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Pw = { chromium: { launch(): Promise<any> } };
const { chromium } = createRequire(import.meta.url)('playwright') as Pw;

const logo = logoSVG().replace('class="logo-gem"', 'width="100%" height="100%"');

function page(size: number, pad: number, rounded: boolean): string {
  const r = rounded ? size * 0.22 : 0;
  return `<!doctype html><html><body style="margin:0;background:transparent">
  <div style="width:${size}px;height:${size}px;border-radius:${r}px;overflow:hidden;
    background: radial-gradient(circle at 50% 30%, #3b2f7a, #141831 60%, #0b0d18);
    display:flex;align-items:center;justify-content:center;">
    <div style="width:${size * (1 - pad * 2)}px;height:${size * (1 - pad * 2)}px;filter:drop-shadow(0 ${size * 0.02}px ${size * 0.05}px rgba(123,92,255,.7))">${logo}</div>
  </div></body></html>`;
}

const out = 'public/icons';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({ deviceScaleFactor: 1 });
const p = await ctx.newPage();
const shots: [string, number, number, boolean][] = [
  ['icon-192.png', 192, 0.14, false],
  ['icon-512.png', 512, 0.14, false],
  ['icon-maskable-512.png', 512, 0.24, false],
  ['apple-touch-icon.png', 180, 0.14, false],
  ['icon-64.png', 64, 0.1, true],
];
for (const [name, size, pad, rounded] of shots) {
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(page(size, pad, rounded));
  await p.screenshot({ path: `${out}/${name}`, omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
}
await browser.close();
writeFileSync(`${out}/favicon.svg`, logoSVG().replace(' class="logo-gem" aria-hidden="true"', ' xmlns="http://www.w3.org/2000/svg"'));
console.log('Iconos generados en', out);
