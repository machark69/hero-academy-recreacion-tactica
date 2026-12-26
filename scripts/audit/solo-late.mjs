// «Solo toco lo que late»: un bot que únicamente toca el elemento marcado con `data-next`
// abre el juego por primera vez y termina la primera batalla guiada.
//
//   node scripts/audit/solo-late.mjs [carpeta-construida=dist] [carpeta-de-capturas]
//
// Con una carpeta de capturas guarda 10 momentos de la batalla con todo el texto oculto
// (para la prueba «sin leer») y un `momentos.json` con lo que había que tocar en cada uno.
import { mkdirSync, writeFileSync } from 'node:fs';
import { FIRST_RUN, open, serve, settle, sleep, VIEWPORTS } from './lib.mjs';

const [dist = 'dist', shotsDir] = process.argv.slice(2);
const MAX_TAPS = 2500;
const MAX_MS = 12 * 60_000;
const srv = await serve(dist);
const { browser, page, errors } = await open(srv.url, { viewport: VIEWPORTS.movil, settings: { ...FIRST_RUN, fast: true } });
if (shotsDir) mkdirSync(shotsDir, { recursive: true });

const t0 = Date.now();
let taps = 0;
let done = null;
const kinds = {};
const moments = [];
// Momentos repartidos por la batalla: uno por cada tipo de toque, las primeras veces que aparece.
const wanted = { play: 1, go: 1, hand: 2, cell: 3, confirm: 2, end: 1 };

const describe = () =>
  page.evaluate(() => {
    const el = document.querySelector('[data-next]');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const act = el.getAttribute('data-act');
    const kind = el.classList.contains('cell') ? 'cell' : el.hasAttribute('data-hand') ? 'hand' : (act ?? el.className);
    return { kind, label: el.getAttribute('aria-label') ?? el.textContent.trim(), box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], count: document.querySelectorAll('[data-next]').length };
  });

while (taps < MAX_TAPS && Date.now() - t0 < MAX_MS) {
  const overlay = await page.evaluate(() => document.querySelector('.overlay')?.dataset.kind ?? null);
  if (overlay === 'result') {
    done = await page.evaluate(() => {
      const s = window.__cristalia.state();
      return { winner: s.winner, reason: s.winReason, turn: s.turn };
    });
    break;
  }
  const next = await describe();
  if (!next) {
    await sleep(60);
    continue;
  }
  if (next.count !== 1) {
    errors.push(`hay ${next.count} elementos con data-next a la vez`);
    break;
  }
  if (shotsDir && (wanted[next.kind] ?? 0) > 0 && moments.length < 10 && (next.kind === 'play' || next.kind === 'go' || taps > 2)) {
    wanted[next.kind]--;
    await settle(page, 250);
    // Sin leer: se oculta todo el texto (las formas, los colores y la mano se quedan).
    await page.addStyleTag({ content: '#app *{color:transparent!important;text-shadow:none!important} #app svg{color:initial} .pointer{visibility:hidden!important} [data-next]::after{display:none!important}' }).then(async (tag) => {
      const n = String(moments.length + 1).padStart(2, '0');
      await page.screenshot({ path: `${shotsDir}/${n}-sin-pista.png` });
      await tag.evaluate((t) => t.remove());
      await page.addStyleTag({ content: '#app *{color:transparent!important;text-shadow:none!important} #app svg{color:initial}' }).then(async (tag2) => {
        await page.screenshot({ path: `${shotsDir}/${n}-con-pista.png` });
        await tag2.evaluate((t) => t.remove());
      });
      moments.push({ n: moments.length + 1, ...next });
    });
  }
  kinds[next.kind] = (kinds[next.kind] ?? 0) + 1;
  // Toca en el centro del elemento marcado; si en ese instante deja de estarlo, se vuelve a mirar.
  const ok = await page
    .locator('[data-next]')
    .first()
    .tap({ timeout: 4000 })
    .then(() => true)
    .catch(() => false);
  if (ok) taps++;
  await sleep(40);
}

if (shotsDir) writeFileSync(`${shotsDir}/momentos.json`, JSON.stringify(moments, null, 2));
await browser.close();
await srv.close();
const secs = Math.round((Date.now() - t0) / 1000);
if (done && !errors.length) {
  console.log(`OK  solo toco lo que late: batalla terminada en ${taps} toques y ${secs} s (gana ${done.winner === 0 ? 'quien sigue la mano' : 'el rival'}, turno ${done.turn}, ${done.reason})`);
  console.log(`    toques por tipo: ${JSON.stringify(kinds)}`);
} else {
  console.log(`ERR solo toco lo que late: ${done ? 'terminó con errores' : `no terminó (${taps} toques, ${secs} s)`}`);
  for (const e of errors.slice(0, 10)) console.log('    ' + e);
  process.exitCode = 1;
}
