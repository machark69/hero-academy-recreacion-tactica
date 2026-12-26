// Cuenta las palabras que se ven en cada pantalla y las compara con la línea base de `main`.
//
//   node scripts/audit/palabras.mjs                 mide `dist/` y compara con palabras-main.json
//   node scripts/audit/palabras.mjs --base <dir>    mide otra carpeta construida y guarda la línea base
//
// Una «palabra» es un trozo de texto con alguna letra; las cifras sueltas se cuentan aparte.
// El «párrafo más largo» es el texto seguido de un mismo bloque. Fuera de privacidad y licencias, el tope es 12.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { FIRST_RUN, fixture, open, serve, settle, sleep, VIEWPORTS, visibleText, waitReady } from './lib.mjs';

const args = process.argv.slice(2);
const baseDir = args.includes('--base') ? args[args.indexOf('--base') + 1] : null;
const BASE_FILE = new URL('./palabras-main.json', import.meta.url);
const LIMITS = { menu: 12, 'batalla-reposo': 15 };
const MAX_PARAGRAPH = 12;
const JOURNEY = ['menu', 'elegir', 'batalla-entrada', 'batalla-reposo', 'resultado'];

const distDir = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--base') ?? 'dist';
const srv = await serve(baseDir ?? distDir);
const out = {};
const measure = async (page, name) => {
  // Se mide con la pantalla ya asentada: las animaciones de entrada esconden texto mientras duran.
  await settle(page, 200);
  out[name] = await page.evaluate(visibleText);
};

/** ¿Es la interfaz antigua (la de `main`)? Tiene el botón «Jugar contra la IA». */
const isOld = (page) => page.evaluate(() => !!document.querySelector('[data-act="vs-ai"]'));

// 1) Recorrido de quien abre el juego por primera vez: menú → elegir → batalla → resultado.
{
  const { browser, page, press } = await open(srv.url, { viewport: VIEWPORTS.movil, settings: FIRST_RUN });
  const old = await isOld(page);
  await measure(page, 'menu');
  if (old) {
    await press('[data-act="vs-ai"]');
    await page.waitForSelector('[data-screen="setup"]');
    await measure(page, 'elegir');
    await press('[data-first="0"]');
    await press('[data-act="start"]');
    await page.waitForSelector('.overlay[data-kind="tutorial"]');
    await measure(page, 'batalla-entrada');
    await press('[data-act="tutorial-ok"]');
  } else {
    await press('[data-act="play"]');
    await page.waitForSelector('[data-screen="pick"]');
    await measure(page, 'elegir');
    await press('[data-act="go"]');
    await page.waitForSelector('.game');
    await measure(page, 'batalla-entrada');
  }
  await waitReady(page);
  await measure(page, 'batalla-reposo');
  await press('[data-hand="0"]');
  await measure(page, 'batalla-mano');
  await press('[data-hand="0"]');
  await press('[data-act="menu"]');
  await page.waitForSelector('.overlay[data-kind="pause"]');
  await measure(page, 'pausa');
  await press('[data-act="surrender"]');
  await sleep(200);
  await press('[data-act="surrender"]');
  await page.waitForSelector('.overlay[data-kind="result"]');
  await measure(page, 'resultado');
  await browser.close();
}

// 2) Partida a medias (con piezas en el tablero) y el resto de pantallas.
{
  const { browser, page, press } = await open(srv.url, { viewport: VIEWPORTS.movil, save: fixture('partida-media.json'), settings: { guideDone: true, games: 9 } });
  const old = await isOld(page);
  await press('[data-act="continue"]');
  await waitReady(page);
  await measure(page, 'partida-media');
  const s = await page.evaluate(() => window.__cristalia.state());
  const mine = s.units.find((u) => u.owner === s.current && !u.ko);
  await press(`.cell[data-x="${mine.x}"][data-y="${mine.y}"]`);
  await measure(page, 'partida-unidad');
  const more = page.locator('.info .more, [data-act="details"]').first();
  if (await more.count()) {
    await more.tap();
    await measure(page, 'partida-detalles');
  }
  await press('[data-act="menu"]');
  await press('[data-act="quit"]');
  await page.waitForSelector('[data-screen="menu"]');
  await measure(page, 'menu-con-partida');
  await press('[data-act="rules"]');
  await page.waitForSelector('[data-screen="rules"]');
  await measure(page, 'reglas');
  // Las hojas que se abren con un toque (reglas completas, cada personaje y cada objeto) también cuentan.
  const sheet = async (opener, name) => {
    await opener.tap();
    await page.waitForSelector('.overlay');
    await measure(page, name);
    await press('.overlay [data-act="dlg-ok"]');
    await page.waitForSelector('.overlay', { state: 'detached' });
  };
  if (!old) await sheet(page.locator('[data-act="all-rules"]'), 'hoja-reglas');
  const tabs = page.locator('[data-screen="rules"] [data-tab]');
  for (let i = 1; i < (await tabs.count()); i++) {
    await tabs.nth(i).tap();
    await measure(page, `reglas-${await tabs.nth(i).getAttribute('data-tab')}`);
    if (old) continue;
    for (const kind of ['unit', 'item']) {
      const cards = page.locator(`[data-screen="rules"] [data-${kind}]`);
      for (let k = 0; k < (await cards.count()); k++) await sheet(cards.nth(k), `hoja-${await cards.nth(k).getAttribute(`data-${kind}`)}`);
    }
  }
  await press('[data-act="back"]');
  await press('[data-act="settings"]');
  await page.waitForSelector('[data-screen="settings"]');
  await measure(page, 'ajustes');
  await press('[data-act="back"]');
  if (old) {
    await press('[data-act="local"]');
  } else {
    await press('[data-act="new"]');
    await press('[data-act="more"]');
  }
  await page.waitForSelector('[data-screen="setup"]');
  await measure(page, 'mas-opciones');
  await browser.close();
}
await srv.close();

const journey = JOURNEY.reduce((t, k) => t + (out[k]?.words ?? 0), 0);
const result = { journey, screens: out };
const row = (k, v, b) => `${k.padEnd(20)} ${String(v.words).padStart(5)} palabras ${String(v.numbers).padStart(4)} cifras  párrafo más largo ${String(v.longest).padStart(3)}${b ? `   (antes ${b.words})` : ''}`;

if (baseDir) {
  writeFileSync(BASE_FILE, JSON.stringify(result, null, 1));
  for (const [k, v] of Object.entries(out)) console.log(row(k, v));
  console.log(`\nRecorrido (${JOURNEY.join(' + ')}): ${journey} palabras. Línea base guardada.`);
  process.exit(0);
}

const base = existsSync(BASE_FILE) ? JSON.parse(readFileSync(BASE_FILE, 'utf8')) : null;
let fail = 0;
const sheets = Object.entries(out).filter(([k]) => k.startsWith('hoja-'));
for (const [k, v] of Object.entries(out)) {
  if (!k.startsWith('hoja-')) console.log(row(k, v, base?.screens[k]));
  if (LIMITS[k] !== undefined && v.words > LIMITS[k]) {
    fail++;
    console.log(`   ✗ supera el tope de ${LIMITS[k]} palabras`);
  }
  if (v.longest > MAX_PARAGRAPH) {
    fail++;
    console.log(`   ✗ párrafo de ${v.longest} palabras: «${v.longestText}»`);
  }
}
if (sheets.length) {
  const worst = sheets.map(([k, v]) => ({ k, n: v.longest })).sort((a, b) => b.n - a.n)[0];
  console.log(`${String(sheets.length).padStart(3)} hojas de detalle (reglas, personajes y objetos): párrafo más largo ${worst.n} palabras (${worst.k})`);
}
if (base) {
  const cut = 1 - journey / base.journey;
  console.log(`\nRecorrido (${JOURNEY.join(' + ')}): ${journey} palabras, antes ${base.journey} → ${(cut * 100).toFixed(1)} % menos (objetivo: 60 %).`);
  if (cut < 0.6) fail++;
}
console.log(fail ? `\n${fail} incumplimientos.` : '\nTodo dentro de los topes.');
process.exit(fail ? 1 : 0);
