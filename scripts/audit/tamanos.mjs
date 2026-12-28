// De 320 × 568 a 2560 × 1440, y girando la pantalla: nada se corta, nada se sale y nada se pisa.
//
//   node scripts/audit/tamanos.mjs [carpeta-construida=dist] [carpeta-de-capturas]
import { mkdirSync } from 'node:fs';
import { fixture, open, serve, settle, waitReady } from './lib.mjs';

const [dist = 'dist', shots] = process.argv.slice(2);
const SIZES = [
  [320, 568], [360, 640], [375, 667], [390, 844], [430, 932],
  [568, 320], [667, 375], [844, 390], [932, 430],
  [768, 1024], [1024, 768], [820, 1180], [1180, 820], [1032, 1376],
  [1280, 800], [1366, 768], [1920, 1080], [2560, 1440],
];
const srv = await serve(dist);
const save = fixture('partida-media.json');
if (shots) mkdirSync(shots, { recursive: true });
let fail = 0;
let checks = 0;

/**
 * Dentro de la página: comprueba que cada selector de `inside` cae entero en la ventana, que los pares de
 * `apart` no se pisan y que ningún texto de `text` queda recortado. `scrolls` indica que la pantalla puede
 * desplazarse en vertical (entonces solo se exige que nada se salga por los lados).
 */
function probe({ inside = [], apart = [], text = [], scrolls = false }) {
  const vw = innerWidth;
  const vh = innerHeight;
  const out = [];
  const box = (e) => e.getBoundingClientRect();
  const name = (e) => `${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : ''}${e.dataset?.act ? `[${e.dataset.act}]` : ''}`;
  const all = (sel) => [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length);
  for (const sel of inside) {
    const els = all(sel);
    if (!els.length) out.push(`falta ${sel}`);
    for (const e of els) {
      const b = box(e);
      if (b.left < -1 || b.right > vw + 1 || (!scrolls && (b.top < -1 || b.bottom > vh + 1))) out.push(`${name(e)} se sale (${Math.round(b.left)},${Math.round(b.top)} → ${Math.round(b.right)},${Math.round(b.bottom)})`);
    }
  }
  for (const [a, b] of apart) {
    for (const ea of all(a)) {
      for (const eb of all(b)) {
        if (ea === eb || ea.contains(eb) || eb.contains(ea)) continue;
        const x = box(ea);
        const y = box(eb);
        const ox = Math.min(x.right, y.right) - Math.max(x.left, y.left);
        const oy = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top);
        if (ox > 2 && oy > 2) out.push(`${name(ea)} pisa ${name(eb)} (${Math.round(ox)}×${Math.round(oy)} px)`);
      }
    }
  }
  // Un texto solo se corta si su caja recorta lo que no cabe; si no, lo que importa es que no se salga de la ventana.
  for (const sel of text) {
    for (const e of all(sel)) {
      // El texto solo para lectores de pantalla (`.sr`) está recortado a propósito.
      if (e.classList.contains('sr')) continue;
      const st = getComputedStyle(e);
      if (st.overflowX !== 'visible' && e.scrollWidth > e.clientWidth + 1) out.push(`texto recortado en ${name(e)}`);
      if (st.overflowY !== 'visible' && e.scrollHeight > e.clientHeight + 1) out.push(`texto recortado en ${name(e)}`);
      // Se mide solo lo que se ve: el texto para lectores de pantalla no ocupa sitio.
      const hidden = [...e.querySelectorAll('.sr')];
      for (const x of hidden) x.style.display = 'none';
      const range = document.createRange();
      range.selectNodeContents(e);
      const r = range.getBoundingClientRect();
      for (const x of hidden) x.style.display = '';
      if (r.width && (r.left < -1 || r.right > vw + 1)) out.push(`el texto de ${name(e)} se sale por un lado`);
    }
  }
  const doc = document.scrollingElement;
  if (doc.scrollWidth > vw + 1 || doc.scrollHeight > vh + 1) out.push(`la página entera se desplaza (${doc.scrollWidth}×${doc.scrollHeight})`);
  const screen = document.querySelector('.screen');
  if (screen && !/hidden|clip/.test(getComputedStyle(screen).overflowX) && screen.scrollWidth > screen.clientWidth + 1) out.push('la pantalla se desplaza en horizontal');
  return out;
}

const report = (size, name, problems) => {
  checks++;
  if (!problems.length) return;
  fail++;
  console.log(`ERR ${size} · ${name}`);
  for (const p of [...new Set(problems)].slice(0, 6)) console.log(`      ✗ ${p}`);
};

const GAME = {
  inside: ['.hud', '.ground', '.piece image', '.info', '.bar', '.hand', '[data-act="end"]', '[data-act="undo"]', '[data-act="menu"]', '.hand .htile'],
  // `.ground` es la bandeja ya inclinada y `.piece image`, las figuras de pie; `.bar` y `.hand` se miden por lo que contienen.
  apart: [
    ['.hud', '.ground'], ['.hud .side', '.piece image'], ['.info', '.ground'], ['.info', '.piece image'], ['.info', '.bar > *'], ['.info', '.hand > *'],
    ['.ground', '.bar > *'], ['.ground', '.hand > *'], ['.piece image', '.hand > *'], ['.bar > :not(.spacer)', '.hand > *'],
    ['.hud .side', '.hud .side'], ['.hand .htile', '.hand .htile'],
  ],
  text: ['.bar .btn', '.info .ihead'],
};

/** Todas las piezas están sobre su casilla (tras un giro, por ejemplo). */
const aligned = (page) =>
  page.evaluate(() => {
    let worst = 0;
    for (const u of window.__cristalia.state().units) {
      const el = document.querySelector(`.piece.unit[data-uid="${u.id}"] .ped`);
      const cell = document.querySelector(`.cell[data-x="${u.x}"][data-y="${u.y}"]`);
      if (!el || !cell) continue;
      const a = el.getBoundingClientRect();
      const b = cell.getBoundingClientRect();
      worst = Math.max(worst, Math.abs(a.left + a.width / 2 - (b.left + b.width / 2)));
    }
    return Math.round(worst);
  });

const check = async ([width, height]) => {
  const size = `${width}×${height}`;
  const touch = width < 1300;
  const { browser, page, press, errors } = await open(srv.url, { viewport: { width, height, touch }, save });
  try {
  const shot = async (name) => shots && page.screenshot({ path: `${shots}/${width}x${height}-${name}.png` });
  const at = async (name, spec) => {
    await settle(page, 200);
    report(size, name, await page.evaluate(probe, spec));
    await shot(name);
  };

  await at('menú', {
    inside: ['.logo', '.hill .hero', '.cta .btn', '.corner .btn'],
    apart: [['.logo', '.corner .btn'], ['.cta .btn', '.hill .hero svg'], ['.logo', '.cta .btn'], ['.cta .btn', '.cta .btn']],
    text: ['.cta .btn'],
  });
  await press('[data-act="rules"]');
  await page.waitForSelector('[data-screen="rules"]');
  await at('cómo se juega', { inside: ['.topbar', '.tabs', '.how', '[data-act="done"]'], text: ['.how p'], scrolls: true });
  await press('[data-tab="marea"]');
  await at('álbum', { inside: ['.acard', '.aitem', '[data-act="done"]'], text: ['.acard b', '.acard small', '.acard q'], scrolls: true });
  await press('[data-unit]');
  await page.waitForSelector('.overlay');
  await at('hoja de personaje', { inside: ['.overlay .modal', '.overlay [data-act="dlg-ok"]'] });
  await press('.overlay [data-act="dlg-ok"]');
  await press('[data-act="done"]');
  await page.waitForSelector('[data-screen="menu"]');
  await press('[data-act="settings"]');
  await page.waitForSelector('[data-screen="settings"]');
  await at('ajustes', { inside: ['.setting', '.toggle', '[data-act="done"]'], apart: [['.setting', '.setting']], scrolls: true });
  await press('[data-act="done"]');
  await page.waitForSelector('[data-screen="menu"]');
  await press('[data-act="new"]');
  await page.waitForSelector('[data-screen="pick"]');
  await at('elegir', {
    inside: ['.topbar .btn', '.bubble', '.pfig', '.pstage h2', '.picks button', '[data-act="go"]'],
    apart: [['.bubble', '.topbar .btn'], ['.pfig', '.picks button'], ['.pstage h2', '.picks button'], ['.picks button', '[data-act="go"]'], ['.bubble', '.pstage h2']],
    text: ['.bubble', '.pstage h2'],
  });
  await press('[data-act="more"]');
  await page.waitForSelector('[data-screen="setup"]');
  await at('más opciones', { inside: ['.fopt', '.mapcard', '.chip', '[data-act="start"]'], scrolls: true });
  await press('[data-act="back"]');
  await press('[data-act="back"]');
  await page.waitForSelector('[data-screen="menu"]');

  // La partida.
  await press('[data-act="continue"]');
  await waitReady(page);
  await at('partida', GAME);
  const s = await page.evaluate(() => window.__cristalia.state());
  const mine = s.units.find((u) => u.owner === s.current && !u.ko);
  await press(`.cell[data-x="${mine.x}"][data-y="${mine.y}"]`);
  await at('partida con figura elegida', GAME);
  await press('[data-act="details"]');
  await at('partida con detalles', { ...GAME, apart: GAME.apart.filter(([a, b]) => a !== '.info' && b !== '.info' && a !== '.board') });
  await press('[data-act="menu"]');
  await page.waitForSelector('.overlay[data-kind="pause"]');
  await at('pausa', { inside: ['.overlay .modal', '.overlay .btn'], text: ['.overlay .btn'] });
  await press('[data-act="resume"]');

  // Giro: la misma partida, con la selección puesta, en la orientación contraria y de vuelta.
  for (const [w, h] of [[height, width], [width, height]]) {
    await page.setViewportSize({ width: w, height: h });
    await settle(page, 350);
    const problems = await page.evaluate(probe, GAME);
    const off = await aligned(page);
    if (off > 2) problems.push(`las figuras quedan a ${off} px de su casilla`);
    if ((await page.evaluate(() => window.__cristalia.sel().kind)) !== 'unit') problems.push('se pierde la selección al girar');
    report(`${w}×${h}`, `giro desde ${size}`, problems);
    if (shots) await page.screenshot({ path: `${shots}/${width}x${height}-giro-${w}x${h}.png` });
  }

  await press('[data-act="menu"]');
  await press('[data-act="surrender"]');
  await settle(page, 500);
  await press('[data-act="surrender"]');
  await page.waitForSelector('.overlay[data-kind="result"]');
  await at('resultado', { inside: ['.overlay .modal', '.overlay .btn', '.rfig'], text: ['.overlay .btn'] });
  if (errors.length) report(size, 'consola', errors);
  } catch (e) {
    report(size, 'no se pudo recorrer', [String(e.message).split('\n').filter((l, i) => !i || /intercepts|waiting for locator/.test(l)).slice(0, 3).join(' | ')]);
    if (shots) await page.screenshot({ path: `${shots}/${width}x${height}-ERROR.png` }).catch(() => {});
  }
  await browser.close();
  console.log(`    ${size} revisado`);
};
// Tres a la vez: cada tamaño lleva su navegador.
const todo = [...SIZES];
await Promise.all([0, 1, 2].map(async () => { while (todo.length) await check(todo.shift()); }));

await srv.close();
console.log(fail ? `\n${fail} problemas en ${checks} comprobaciones.` : `\n${SIZES.length} tamaños y sus giros, ${checks} comprobaciones: nada se corta ni se sale.`);
process.exit(fail ? 1 : 0);
