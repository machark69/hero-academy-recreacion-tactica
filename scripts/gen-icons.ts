// Genera los iconos PNG de la PWA a partir del emblema SVG original (usa el Chromium de Playwright).
import { writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { logoSVG } from '../src/ui/art';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Pw = { chromium: { launch(): Promise<any> } };
const { chromium } = createRequire(import.meta.url)('playwright') as Pw;

const logo = logoSVG().replace('class="logo-gem"', 'width="100%" height="100%"');

function page(size: number, pad: number): string {
  return `<!doctype html><html><body style="margin:0;background:transparent">
  <div style="width:${size}px;height:${size}px;overflow:hidden;
    background: radial-gradient(circle at 50% 40%, #8496ab, #4a6079 42%, #27364a 78%, #141c28);
    display:flex;align-items:center;justify-content:center;">
    <div style="width:${size * (1 - pad * 2)}px;height:${size * (1 - pad * 2)}px;filter:drop-shadow(0 ${size * 0.03}px 0 rgba(20,28,40,.5))">${logo}</div>
  </div></body></html>`;
}

const out = 'public/icons';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({ deviceScaleFactor: 1 });
const p = await ctx.newPage();
const shots: [string, number, number][] = [
  ['icon-192.png', 192, 0.1],
  ['icon-512.png', 512, 0.1],
  ['icon-maskable-512.png', 512, 0.2],
  ['apple-touch-icon.png', 180, 0.1],
];
for (const [name, size, pad] of shots) {
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(page(size, pad));
  await p.screenshot({ path: `${out}/${name}`, omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
}
await browser.close();
writeFileSync(`${out}/favicon.svg`, logoSVG().replace(' class="logo-gem" aria-hidden="true"', ' xmlns="http://www.w3.org/2000/svg"'));
console.log('Iconos generados en', out);
