// Jerarquía de botones: en cada pantalla y estado hay exactamente UN botón principal
// (relleno, grande, el que hay que tocar ahora). Dos estados de la partida no tienen ninguno
// a propósito, porque lo que toca no es un botón: con acciones por gastar se tocan figuras, y
// en el turno del rival no hay nada que tocar. Lo destructivo solo aparece dentro de la pausa.
//
//   node scripts/audit/jerarquia.mjs [carpeta-construida=dist]
import { FIRST_RUN, fixture, open, serve, settle, VIEWPORTS, waitReady } from './lib.mjs';

const dist = process.argv[2] ?? 'dist';
const srv = await serve(dist);
const rows = [];
let fail = 0;

/** Botones principales visibles en la capa activa: el diálogo de arriba o, si no hay, la pantalla. */
const census = (page) =>
  page.evaluate(() => {
    const overlays = document.querySelectorAll('.overlay');
    const layer = overlays.length ? overlays[overlays.length - 1] : document.querySelector('#app');
    const seen = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
    const list = (sel) => [...layer.querySelectorAll(sel)].filter(seen);
    return {
      primary: list('.btn.primary').map((b) => ({ label: b.textContent.trim() || b.getAttribute('aria-label'), h: Math.round(b.getBoundingClientRect().height), icon: !!b.querySelector('svg') })),
      danger: list('.btn.danger').length,
      inOverlay: overlays.length > 0,
      kind: overlays.length ? (overlays[overlays.length - 1].dataset.kind ?? 'dialog') : (document.querySelector('[data-screen]')?.dataset.screen ?? 'game'),
    };
  });

async function check(page, name, expected = 1, { dangerOk = false } = {}) {
  await settle(page);
  const c = await census(page);
  const problems = [];
  if (c.primary.length !== expected) problems.push(`${c.primary.length} principales (se esperaba ${expected})`);
  for (const b of c.primary) {
    if (b.h < 56) problems.push(`«${b.label}» mide ${b.h} px de alto (mínimo 56)`);
    if (!b.icon) problems.push(`«${b.label}» no lleva icono`);
    if ((b.label ?? '').split(/\s+/).filter(Boolean).length > 2) problems.push(`«${b.label}» tiene más de dos palabras`);
  }
  if (c.danger && !dangerOk) problems.push('hay un botón destructivo fuera de la pausa o de una confirmación');
  rows.push({ name, primary: c.primary.map((b) => b.label).join(', ') || '—', ok: !problems.length, problems });
  if (problems.length) fail++;
}

// ── Pantallas, primera vez ──
{
  const { browser, page, press } = await open(srv.url, { viewport: VIEWPORTS.movil, settings: FIRST_RUN });
  await check(page, 'Menú (primera vez)');
  await press('[data-act="play"]');
  await page.waitForSelector('[data-screen="pick"]');
  await check(page, 'Elegir equipo');
  await press('[data-act="more"]');
  await page.waitForSelector('[data-screen="setup"]');
  await check(page, 'Más opciones');
  await press('[data-act="back"]');
  await press('[data-act="back"]');
  await page.waitForSelector('[data-screen="menu"]');
  await press('[data-act="local"]');
  await page.waitForSelector('[data-screen="pick"]');
  await check(page, 'Dos jugadores: elige Azul');
  await press('[data-act="go"]');
  await settle(page);
  await check(page, 'Dos jugadores: elige Rojo');
  await press('[data-act="go"]');
  await page.waitForSelector('.overlay[data-kind="curtain"]');
  await check(page, 'Dos jugadores: pasa el dispositivo');
  await browser.close();
}

// ── Pantallas con una partida guardada ──
{
  const { browser, page, press } = await open(srv.url, { viewport: VIEWPORTS.movil, save: fixture('partida-media.json') });
  await check(page, 'Menú con partida guardada');
  await press('[data-act="rules"]');
  await page.waitForSelector('[data-screen="rules"]');
  await check(page, 'Cómo se juega');
  await press('[data-act="all-rules"]');
  await page.waitForSelector('.overlay');
  await check(page, 'Todas las reglas (diálogo)');
  await press('.overlay [data-act="dlg-ok"]');
  await press('[data-tab="alba"]');
  await check(page, 'Álbum de personajes');
  await press('[data-unit]');
  await page.waitForSelector('.overlay');
  await check(page, 'Hoja de personaje (diálogo)');
  await press('.overlay [data-act="dlg-ok"]');
  await press('[data-item]');
  await page.waitForSelector('.overlay');
  await check(page, 'Hoja de objeto (diálogo)');
  await press('.overlay [data-act="dlg-ok"]');
  await press('[data-act="done"]');
  await page.waitForSelector('[data-screen="menu"]');
  await press('[data-act="settings"]');
  await page.waitForSelector('[data-screen="settings"]');
  await check(page, 'Ajustes');
  await press('[data-act="licenses"]');
  await page.waitForSelector('.overlay');
  await check(page, 'Licencias (diálogo)');
  await press('.overlay [data-act="dlg-ok"]');
  await press('[data-act="done"]');
  await page.waitForSelector('[data-screen="menu"]');
  await press('[data-act="new"]');
  await page.waitForSelector('[data-screen="pick"]');
  await press('[data-act="go"]');
  await page.waitForSelector('.overlay[data-kind="confirm"]');
  await check(page, 'Confirmar: empezar otra', 1, { dangerOk: true });
  await browser.close();
}

// ── Partida ──
{
  const { browser, page, press } = await open(srv.url, { viewport: VIEWPORTS.movil, save: fixture('partida-media.json') });
  await press('[data-act="continue"]');
  await waitReady(page);
  await check(page, 'Partida en reposo, con acciones (se tocan figuras)', 0);
  // Una vista previa: se busca en la mano o entre las figuras propias algo que pida confirmar.
  const s = await page.evaluate(() => window.__cristalia.state());
  const picks = [...s.players[s.current].hand.map((_, i) => `[data-hand="${i}"]`), ...s.units.filter((u) => u.owner === s.current && !u.ko).map((u) => `.cell[data-x="${u.x}"][data-y="${u.y}"]`)];
  let previewed = false;
  for (const sel of picks) {
    await press(sel);
    const t = (await page.evaluate(() => window.__cristalia.targets())).find((x) => x.kind !== 'move' && x.kind !== 'deploy');
    if (!t) continue;
    const [x, y] = t.key.split(',');
    await press(`.cell[data-x="${x}"][data-y="${y}"]`);
    if (await page.locator('[data-act="confirm"]').count()) {
      previewed = true;
      break;
    }
  }
  if (previewed) await check(page, 'Partida con vista previa abierta');
  else {
    rows.push({ name: 'Partida con vista previa abierta', primary: '—', ok: false, problems: ['no se pudo abrir ninguna vista previa'] });
    fail++;
  }
  await press('[data-act="cancel"]');
  await press('[data-act="menu"]');
  await page.waitForSelector('.overlay[data-kind="pause"]');
  await check(page, 'Pausa', 1, { dangerOk: true });
  await press('[data-act="surrender"]');
  await settle(page, 500);
  await press('[data-act="surrender"]');
  await page.waitForSelector('.overlay[data-kind="result"]');
  await check(page, 'Resultado (derrota)');
  await browser.close();
}

// ── Partida sin acciones: «Terminar» pasa a ser el principal ──
{
  const save = JSON.parse(fixture('partida-media.json'));
  save.state.ap = 0;
  const { browser, page, press } = await open(srv.url, { viewport: VIEWPORTS.movil, save });
  await press('[data-act="continue"]');
  await waitReady(page);
  await check(page, 'Partida con 0 acciones');
  await browser.close();
}

// ── Dos jugadores: el resultado tras rendirse uno de los dos ──
{
  const { browser, page, press } = await open(srv.url, { viewport: VIEWPORTS.movil });
  await press('[data-act="local"]');
  await press('[data-act="go"]');
  await settle(page, 500);
  await press('[data-act="go"]');
  await press('[data-act="reveal"]');
  await waitReady(page);
  await check(page, 'Dos jugadores: partida en reposo (se tocan figuras)', 0);
  await press('[data-act="menu"]');
  await press('[data-act="surrender"]');
  await settle(page, 500);
  await press('[data-act="surrender"]');
  await page.waitForSelector('.overlay[data-kind="result"]');
  await check(page, 'Resultado (dos jugadores)');
  await browser.close();
}

await srv.close();
for (const r of rows) {
  console.log(`${r.ok ? 'OK ' : 'ERR'} ${r.name.padEnd(52)} ${r.primary}`);
  for (const p of r.problems) console.log(`      ✗ ${p}`);
}
console.log(fail ? `\n${fail} estado(s) con problemas de ${rows.length}.` : `\n${rows.length} pantallas y estados: jerarquía correcta.`);
process.exit(fail ? 1 : 0);
