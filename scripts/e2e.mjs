// Prueba de interfaz de extremo a extremo con Playwright (Chromium sin cabeza).
// Juega partidas COMPLETAS con clics/toques reales en tamaño móvil y escritorio y guarda capturas.
//
//   npm run build && npm run e2e            (lanza `vite preview` automáticamente)
//   node scripts/e2e.mjs http://localhost:5173/   (contra un servidor ya arrancado)
//
// Requiere el paquete `playwright` con Chromium instalado (npx playwright install chromium).
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium, fixture, open, sleep, waitReady } from './audit/lib.mjs';

const OUT = 'screenshots';
mkdirSync(OUT, { recursive: true });
const MAX_MS = Number(process.env.E2E_MAX_MS ?? 15 * 60_000);

async function startPreview() {
  // Se lanza el binario de Vite directamente (sin `npx`) para que kill() detenga el servidor y no solo un envoltorio.
  const proc = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', '4173', '--strictPort'], { stdio: ['ignore', 'pipe', 'pipe'] });
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('vite preview no arrancó')), 20_000);
    proc.stdout.on('data', (d) => {
      if (String(d).includes('4173')) {
        clearTimeout(t);
        resolve();
      }
    });
    proc.on('exit', (c) => reject(new Error(`vite preview terminó (${c})`)));
  });
  return proc;
}

class Player {
  constructor(page, touch, name) {
    this.page = page;
    this.touch = touch;
    this.name = name;
    this.actions = 0;
    this.shots = 0;
  }

  async press(selector) {
    const el = this.page.locator(selector).first();
    await el.waitFor({ state: 'visible', timeout: 10_000 });
    if (this.touch) await el.tap();
    else await el.click();
  }

  async cell(x, y) {
    await this.press(`.cell[data-x="${x}"][data-y="${y}"]`);
  }

  async shot(label) {
    await sleep(350);
    const file = `${OUT}/${this.name}-${String(++this.shots).padStart(2, '0')}-${label}.png`;
    await this.page.screenshot({ path: file });
    return file;
  }

  /** Espera a que la interfaz acepte una acción humana o muestre una superposición. */
  async waitTurn(timeout = 120_000) {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      const st = await this.page.evaluate(() => {
        const c = window.__cristalia;
        if (!c) return { ready: false, overlay: null };
        return { ready: c.ready(), overlay: c.overlay() };
      });
      if (st.overlay === 'result' || st.overlay === 'curtain' || st.ready) return st;
      await sleep(80);
    }
    throw new Error(`${this.name}: la interfaz no respondió en ${timeout} ms`);
  }

  async perform(a) {
    const p = this.page;
    const state = await p.evaluate(() => window.__cristalia.state());
    const sel = await p.evaluate(() => window.__cristalia.sel());
    // Cada figura tiene su barra de vida en el sitio y dice todo el equipo que lleva (medallones + «+N»).
    const wrong = await p.evaluate(() => {
      const units = window.__cristalia.state().units;
      const bars = [...document.querySelectorAll('.bars .hp')].map((b) => b.style.transform);
      if (bars.length !== units.length) return `${bars.length} barras para ${units.length} figuras`;
      return units
        .filter((u) => {
          const el = document.querySelector(`.piece[data-uid="${u.id}"]`);
          const more = parseInt(el.querySelector('.gear .more')?.textContent ?? '0', 10);
          return !bars.includes(el.style.transform) || el.querySelectorAll('.gear i:not(.more)').length + more !== u.items.length;
        })
        .map((u) => u.def)
        .join(', ');
    });
    if (wrong) throw new Error(`${this.name}: barra de vida o equipo mal dibujados: ${wrong}`);
    const ensureUnit = async (id) => {
      if (sel.kind === 'unit' && sel.id === id) return;
      const u = state.units.find((k) => k.id === id);
      if (sel.kind !== 'none') await p.keyboard.press('Escape');
      await this.cell(u.x, u.y);
    };
    const ensureHand = async (i) => {
      if (sel.kind === 'hand' && sel.index === i) return;
      await this.press(`[data-hand="${i}"]`);
    };
    const confirmIfAsked = async () => {
      const c = p.locator('[data-act="confirm"]');
      if (await c.isVisible().catch(() => false)) {
        if (this.actions % 9 === 3 && this.shots < 12) await this.shot('vista-previa');
        await this.press('[data-act="confirm"]');
      }
    };
    switch (a.type) {
      case 'deploy':
        await ensureHand(a.hand);
        await this.cell(a.x, a.y);
        break;
      case 'move':
        await ensureUnit(a.unit);
        await this.cell(a.x, a.y);
        break;
      case 'attack':
      case 'heal':
        await ensureUnit(a.unit);
        await this.cell(a.x, a.y);
        await confirmIfAsked();
        break;
      case 'item':
        await ensureHand(a.hand);
        await this.cell(a.x, a.y);
        await confirmIfAsked();
        break;
      case 'discard':
        await ensureHand(a.hand);
        await this.press('[data-act="discard"]');
        break;
      case 'end':
        await this.press('[data-act="end"]');
        if (state.ap > 0) {
          // La confirmación ignora un segundo toque demasiado rápido (protección contra el doble toque).
          await this.page.waitForTimeout(500);
          await this.press('[data-act="end"]');
        }
        break;
    }
    this.actions++;
  }
}

async function playGame({ name, viewport, touch, mode, factions, map, difficulty }) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.addInitScript(() => {
    if (!localStorage.getItem('cristalia.settings.v1')) {
      localStorage.setItem('cristalia.settings.v1', JSON.stringify({ sound: true, volume: 0.5, fast: true, firstTurnAp: 3, showThreat: true, flip: true, guideDone: true, hints: false, games: 9 }));
    }
  });
  const pl = new Player(page, touch, name);
  const t0 = Date.now();
  await page.goto(`${BASE}?e2e`);
  await page.waitForSelector('[data-screen="menu"]');
  await pl.shot('menu');
  // Menú → elegir equipo → «más opciones», donde se fijan equipos, mapa y nivel.
  await pl.press(mode === 'ai' ? '[data-act="play"]' : '[data-act="local"]');
  await page.waitForSelector('[data-screen="pick"]');
  await pl.shot('elegir');
  await pl.press('[data-act="more"]');
  await page.waitForSelector('[data-screen="setup"]');
  await pl.press(`[data-faction="0:${factions[0]}"]`);
  await pl.press(`[data-faction="1:${factions[1]}"]`);
  await pl.press(`[data-map="${map}"]`);
  if (mode === 'ai') await pl.press(`[data-diff="${difficulty}"]`);
  await pl.press('[data-first="0"]');
  await pl.shot('preparacion');
  await pl.press('[data-act="start"]');
  await page.waitForSelector('.game');

  let turnsSeen = 0;
  let lastTurn = -1;
  let result = null;
  let curtainShots = 0;
  for (;;) {
    if (Date.now() - t0 > MAX_MS) throw new Error(`${name}: partida demasiado larga`);
    const st = await pl.waitTurn();
    if (st.overlay === 'result') {
      await sleep(600);
      await pl.shot('resultado');
      result = await page.evaluate(() => {
        const s = window.__cristalia.state();
        return { winner: s.winner, reason: s.winReason, turn: s.turn };
      });
      break;
    }
    if (st.overlay === 'curtain') {
      if (curtainShots++ === 1) {
        await sleep(800); // el botón se activa a los 700 ms
        await pl.shot('cortina');
      }
      await pl.press('[data-act="reveal"]');
      await sleep(250);
      continue;
    }
    const s = await page.evaluate(() => window.__cristalia.state());
    if (s.turn !== lastTurn) {
      lastTurn = s.turn;
      turnsSeen++;
      if ([1, 5, 12, 22, 34].includes(turnsSeen)) await pl.shot(`turno-${s.turn}`);
    }
    const plan = await page.evaluate(() => window.__cristalia.plan());
    await pl.perform(plan[0]);
  }
  // Vuelve al menú desde el resultado.
  await pl.press('[data-act="to-menu"]');
  await page.waitForSelector('[data-screen="menu"]');
  await browser.close();
  return { name, result, actions: pl.actions, seconds: Math.round((Date.now() - t0) / 1000), errors };
}

async function checkScreens({ name, viewport, touch }) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  // Sin la primera batalla guiada ni pistas: aquí se prueban las pantallas y el guardado.
  await page.addInitScript(() => {
    if (!localStorage.getItem('cristalia.settings.v1')) {
      localStorage.setItem('cristalia.settings.v1', JSON.stringify({ sound: true, volume: 0.5, fast: false, firstTurnAp: 3, showThreat: true, flip: true, guideDone: true, hints: false, games: 9 }));
    }
  });
  const pl = new Player(page, touch, `${name}-pantallas`);
  await page.goto(`${BASE}?e2e`);
  await page.waitForSelector('[data-screen="menu"]');
  let offline = false;
  if (!BASE.includes('5173')) {
    // Build de producción: espera al service worker y sigue TODA la prueba sin red.
    const ok = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return false;
      await navigator.serviceWorker.ready;
      for (let i = 0; i < 50 && !navigator.serviceWorker.controller; i++) await new Promise((r) => setTimeout(r, 100));
      return true;
    });
    if (!ok) errors.push('No hay service worker');
    await page.reload();
    await page.waitForSelector('[data-screen="menu"]');
    await ctx.setOffline(true);
    await page.reload();
    await page.waitForSelector('[data-screen="menu"]', { timeout: 10_000 }).catch(() => errors.push('Sin conexión, la app no carga'));
    offline = true;
  }
  await pl.press('[data-act="rules"]');
  await page.waitForSelector('[data-screen="rules"]');
  await pl.shot('reglas');
  await pl.press('[data-tab="forja"]');
  await pl.shot('enciclopedia');
  await pl.press('[data-act="back"]');
  await pl.press('[data-act="settings"]');
  await page.waitForSelector('[data-screen="settings"]');
  await pl.press('[data-setting="fast"]');
  await pl.shot('ajustes');
  // Acerca de: las licencias se leen también sin conexión (están precacheadas).
  await pl.press('[data-act="licenses"]');
  await page
    .waitForFunction(() => document.querySelector('pre.licenses')?.textContent?.includes('SIL OPEN FONT LICENSE'), null, { timeout: 5000 })
    .catch(() => errors.push('Las licencias no se cargaron'));
  await page.keyboard.press('Escape');
  await page.waitForSelector('pre.licenses', { state: 'detached', timeout: 3000 }).catch(() => errors.push('Escape no cerró las licencias'));
  await pl.press('[data-act="back"]');
  await page.waitForSelector('[data-screen="menu"]');
  // Autoguardado: empieza una partida, recarga y continúa.
  await pl.press('[data-act="play"]');
  await pl.press('[data-act="more"]');
  await pl.press('[data-first="0"]');
  await pl.press('[data-act="start"]');
  await page.waitForSelector('.game');
  await pl.waitTurn();
  const plan = await page.evaluate(() => window.__cristalia.plan());
  await pl.perform(plan[0]);
  await pl.waitTurn();
  // Leer las reglas y volver no borra el registro.
  await pl.press('[data-act="menu"]');
  const log = () => page.textContent('#plog');
  const logged = await log();
  await pl.press('[data-act="rules"]');
  await page.goBack();
  await pl.press('[data-act="menu"]');
  if (/no hay jugadas/.test(logged) || (await log()) !== logged) errors.push('El registro no sobrevivió a las reglas');
  await pl.press('[data-act="resume"]');
  const before = await page.evaluate(() => JSON.stringify(window.__cristalia.state()));
  await page.reload();
  await pl.press('[data-act="continue"]');
  await pl.waitTurn();
  const after = await page.evaluate(() => JSON.stringify(window.__cristalia.state()));
  if (before !== after) errors.push('El autoguardado no restauró el mismo estado');
  // Deshacer.
  await pl.press('[data-act="undo"]');
  const undone = await page.evaluate(() => window.__cristalia.state().ap);
  if (undone !== JSON.parse(before).ap + 1) errors.push('Deshacer no devolvió la acción');
  // Menú de pausa.
  await pl.press('[data-act="menu"]');
  await pl.shot('pausa');
  await pl.press('[data-act="resume"]');
  // Botón «atrás» del sistema: en la partida abre la pausa y la vuelve a cerrar; nunca sale del juego.
  await page.goBack();
  await page.waitForSelector('.overlay[data-kind="pause"]', { timeout: 5000 }).catch(() => errors.push('Atrás no abrió la pausa'));
  await page.goBack();
  await page.waitForSelector('.overlay[data-kind="pause"]', { state: 'detached', timeout: 5000 }).catch(() => errors.push('Atrás no cerró la pausa'));
  // Con una partida guardada, empezar otra pide confirmación; cancelar la conserva.
  await pl.press('[data-act="menu"]');
  await pl.press('[data-act="quit"]');
  await pl.press('[data-act="new"]');
  await pl.press('[data-act="go"]');
  await page.waitForSelector('[data-act="dlg-cancel"]', { timeout: 5000 }).catch(() => errors.push('No avisó antes de sobrescribir la partida'));
  await pl.press('[data-act="dlg-cancel"]');
  if (!(await page.$('[data-screen="pick"]'))) errors.push('Cancelar no volvió a elegir equipo');
  await page.goBack();
  await page.waitForSelector('[data-screen="menu"]', { timeout: 5000 }).catch(() => errors.push('Atrás no volvió al menú'));
  if (!(await page.$('[data-act="continue"]'))) errors.push('La partida guardada se perdió');
  await browser.close();
  return { name: `${name} (pantallas, guardado, deshacer${offline ? ', sin conexión' : ''})`, errors };
}

/** Los instantes en que la partida ya cambió pero la pantalla aún cuenta lo anterior: final de turno largo, rendirse y revancha. */
async function turnEdges() {
  const errors = [];
  const save = JSON.parse(fixture('partida-media.json'));
  // Veneno en todo el equipo que va a jugar: el cambio de turno dura más de un segundo.
  for (const u of save.state.units) if (u.owner !== save.state.current) Object.assign(u, { poison: 2, poisonDmg: 50 });
  const game = async (o) => {
    const g = await open(BASE, { settings: { sound: true }, save: { ...save, ...o } });
    await g.press('[data-act="continue"]');
    return g;
  };
  const endTurn = async (g) => {
    await waitReady(g.page);
    await g.press('[data-act="end"]');
    await sleep(500);
    await g.press('[data-act="end"]');
  };
  {
    const g = await game({ mode: 'local', ai: [false, false] });
    await sleep(800);
    await g.press('[data-act="reveal"]');
    await endTurn(g);
    await g.press('[data-act="menu"]');
    if ((await g.page.evaluate(() => window.__cristalia.overlay())) === 'pause') errors.push('Entre turnos se abre la pausa: se rendiría el otro jugador');
    await g.browser.close();
  }
  const g = await game({});
  await endTurn(g);
  const after = await g.page.evaluate(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const tap = (act) => document.querySelector(`[data-act="${act}"]`).click();
    tap('menu');
    tap('surrender');
    await wait(480);
    tap('surrender');
    await wait(350); // lo que ya estaba en el aire
    const heard = [];
    const play = window.__audio.play.bind(window.__audio);
    window.__audio.play = (n) => (heard.push(n), play(n));
    await wait(1500);
    return heard;
  });
  if (after.length) errors.push(`Tras rendirse siguen sonando golpes: ${after}`);
  const games = () => g.page.evaluate(() => JSON.parse(localStorage.getItem('cristalia.settings.v1')).games);
  const n = await games();
  await g.press('[data-act="rematch"]');
  await waitReady(g.page);
  if ((await games()) !== n + 1) errors.push('La revancha no cuenta como partida');
  await g.browser.close();
  return { name: 'finales de turno, rendirse y revancha', errors: [...errors, ...g.errors] };
}

let BASE = process.argv[2];
let preview = null;
if (!BASE) {
  preview = await startPreview();
  BASE = 'http://localhost:4173/';
}

const PHONE = { width: 390, height: 844 };
const DESK = { width: 1440, height: 900 };
const ALL = [
  ['movil', () => checkScreens({ name: 'movil', viewport: PHONE, touch: true })],
  ['escritorio', () => checkScreens({ name: 'escritorio', viewport: DESK, touch: false })],
  ['finales', turnEdges],
  ['movil-vs-ia', () => playGame({ name: 'movil-vs-ia', viewport: PHONE, touch: true, mode: 'ai', factions: ['alba', 'forja'], map: 'vado', difficulty: 'medium' })],
  ['escritorio-2j', () => playGame({ name: 'escritorio-2j', viewport: DESK, touch: false, mode: 'local', factions: ['teatro', 'espinas'], map: 'faro', difficulty: 'medium' })],
];
// E2E_ONLY=movil-vs-ia,escritorio-2j limita las pruebas que se ejecutan.
const only = process.env.E2E_ONLY?.split(',').map((s) => s.trim());
const runs = ALL.filter(([n]) => !only || only.includes(n)).map(([, run]) => run);
const REASON = { crystals: 'cristales', units: 'eliminación', surrender: 'rendición' };
let failed = 0;
try {
  for (const run of runs) {
    try {
      const r = await run();
      const ok = r.errors.length === 0;
      if (!ok) failed++;
      console.log(`${ok ? 'OK ' : 'ERR'} ${r.name}${r.result ? ` · gana J${r.result.winner + 1} por ${REASON[r.result.reason] ?? r.result.reason} en el turno ${r.result.turn} · ${r.actions} acciones humanas · ${r.seconds} s` : ''}`);
      for (const e of r.errors) console.log('    ', e);
    } catch (e) {
      failed++;
      console.log('ERR', e.message);
    }
  }
} finally {
  preview?.kill();
}
console.log(failed ? `${failed} prueba(s) con errores` : 'Todas las pruebas de interfaz pasaron');
process.exit(failed ? 1 : 0);
