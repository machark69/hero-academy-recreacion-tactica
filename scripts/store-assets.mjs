// Genera los recursos de las tiendas a partir del juego real (build de producción servida en BASE):
//   store/icon-1024.png            App Store (sin transparencia)
//   store/icon-512.png             Google Play
//   store/feature-graphic.png      Google Play, 1024 × 500
//   store/ios-6.9/*.png            iPhone 6,9" (1320 × 2868)
//   store/ipad-13/*.png            iPad 13" (2064 × 2752)
//   store/android/*.png            teléfono Android (1080 × 1920)
//
//   npm run build && npx vite preview --port 4173 &   y después:   node scripts/store-assets.mjs [BASE]
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const BASE = process.argv[2] ?? 'http://localhost:4173/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Jugador que ya terminó la primera batalla guiada y sin pistas: las capturas muestran una partida normal.
const SETTINGS = { sound: false, volume: 0.5, fast: true, firstTurnAp: 3, showThreat: true, flip: true, tutorialSeen: true, guideDone: true, hints: false, games: 9 };

const browser = await chromium.launch();

async function open(viewport, dpr) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: dpr, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript((s) => {
    if (!sessionStorage.getItem('init')) {
      sessionStorage.setItem('init', '1');
      localStorage.clear();
      localStorage.setItem('cristalia.settings.v1', JSON.stringify(s));
    }
  }, SETTINGS);
  await page.goto(`${BASE}?e2e`);
  await page.waitForSelector('[data-screen="menu"]');
  await page.evaluate(() => document.fonts.ready);
  return { ctx, page, errors };
}

const ready = async (page) => {
  for (let i = 0; i < 1200; i++) {
    const st = await page.evaluate(() => (window.__cristalia ? { r: window.__cristalia.ready(), o: window.__cristalia.overlay() } : { r: false }));
    if (st.r || st.o === 'result') return st;
    await sleep(50);
  }
  throw new Error('la partida no responde');
};
/** Espera a que terminen las animaciones de entrada (las de ambiente no cuentan). */
const settle = async (page, extra = 150) => {
  await sleep(120);
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))));
  await sleep(extra);
};
const center = (page, sel) =>
  page.evaluate((sel) => {
    const b = document.querySelector(sel)?.getBoundingClientRect();
    return b ? [b.x + b.width / 2, b.y + b.height / 2] : null;
  }, sel);
const tap = async (page, sel) => {
  const p = await center(page, sel);
  if (p) await page.touchscreen.tap(p[0], p[1]);
  return !!p;
};
const cell = (x, y) => `.cell[data-x="${x}"][data-y="${y}"]`;

/**
 * Juega las acciones que propone la IA tocando la interfaz hasta que `stop(estado, siguienteAcción)`
 * se cumple; devuelve esa acción sin jugarla (o null si la partida termina antes).
 */
async function playUntil(page, stop) {
  for (let guard = 0; guard < 600; guard++) {
    const st = await ready(page);
    if (st.o === 'result') return null;
    const [s, sel] = await page.evaluate(() => [window.__cristalia.state(), window.__cristalia.sel()]);
    const a = (await page.evaluate(() => window.__cristalia.plan()))[0];
    if (stop(s, a)) return a;
    if (a.type === 'end') {
      await tap(page, '[data-act="end"]');
      if (s.ap > 0) {
        await sleep(520);
        await tap(page, '[data-act="end"]');
      }
      continue;
    }
    // Tocar la unidad o ficha ya seleccionada la deselecciona: solo se toca si hace falta.
    const clear = async () => {
      if (sel.kind !== 'none') {
        await page.keyboard.press('Escape');
        await sleep(60);
      }
    };
    if (a.type === 'deploy' || a.type === 'item' || a.type === 'discard') {
      if (!(sel.kind === 'hand' && sel.index === a.hand)) {
        await clear();
        await tap(page, `[data-hand="${a.hand}"]`);
      }
    } else if (!(sel.kind === 'unit' && sel.id === a.unit)) {
      await clear();
      const u = s.units.find((v) => v.id === a.unit);
      await tap(page, cell(u.x, u.y));
    }
    await sleep(80);
    if (a.type === 'discard') await tap(page, '[data-act="discard"]');
    else await tap(page, cell(a.x, a.y));
    await sleep(80);
    if (await page.$('[data-act="confirm"]')) await tap(page, '[data-act="confirm"]');
    // La acción tiene que haberse aplicado (gasta una acción); si no, el guion se ha desincronizado.
    const applied = await page
      .waitForFunction((ap) => window.__cristalia.state().ap < ap, s.ap, { timeout: 5000 })
      .then(() => true, () => false);
    if (!applied) throw new Error(`la acción no se aplicó: ${JSON.stringify(a)}`);
  }
  return null;
}

async function startGame(page) {
  await tap(page, '[data-act="play"]');
  await page.waitForSelector('[data-screen="pick"]');
  await settle(page);
  await tap(page, '[data-act="more"]');
  await page.waitForSelector('[data-screen="setup"]');
  await settle(page);
  await tap(page, '[data-faction="0:forja"]');
  await tap(page, '[data-faction="1:espinas"]');
  await tap(page, '[data-map="faro"]');
  await tap(page, '[data-first="0"]');
  await tap(page, '[data-act="start"]');
  await page.waitForSelector('.game');
}

/** Muestra el ataque que la IA haría: la unidad seleccionada con sus objetivos y, si se pide, la vista previa. */
async function showAttack(page, a, preview) {
  const [s, sel] = await page.evaluate(() => [window.__cristalia.state(), window.__cristalia.sel()]);
  if (!(sel.kind === 'unit' && sel.id === a.unit)) {
    if (sel.kind !== 'none') await page.keyboard.press('Escape');
    const u = s.units.find((v) => v.id === a.unit);
    await tap(page, cell(u.x, u.y));
  }
  await page.waitForSelector('.hlc.attack');
  if (preview) {
    await tap(page, cell(a.x, a.y));
    await page.waitForSelector('[data-act="confirm"]');
  }
}

async function shots(dir, viewport, dpr) {
  mkdirSync(dir, { recursive: true });
  const { ctx, page, errors } = await open(viewport, dpr);
  const shot = async (name) => {
    await settle(page, 300);
    await page.screenshot({ path: `${dir}/${name}.png` });
  };
  await shot('05-menu');
  // Una partida a medias y sin decidir, en el momento en que la IA propone un ataque (desde el turno 9).
  // Si la partida termina antes, se empieza otra.
  let attack = null;
  for (let attempt = 1; !attack; attempt++) {
    if (attempt > 4) throw new Error('no se consiguió una partida en curso con un ataque a la vista');
    if (attempt > 1) {
      await page.evaluate(() => localStorage.removeItem('cristalia.save.v1'));
      await page.goto(`${BASE}?e2e`);
      await page.waitForSelector('[data-screen="menu"]');
    }
    await startGame(page);
    attack = await playUntil(page, (s, a) => s.turn >= 9 && a.type === 'attack' && s.winner === null);
  }
  await showAttack(page, attack, false);
  await shot('01-partida');
  await showAttack(page, attack, true);
  await shot('02-vista-previa');
  await ctx.close();
  // Elegir equipo y el álbum de personajes en una página limpia.
  const b = await open(viewport, dpr);
  await tap(b.page, '[data-act="play"]');
  await b.page.waitForSelector('[data-screen="pick"]');
  await settle(b.page);
  await tap(b.page, '[data-faction="marea"]');
  await settle(b.page, 500);
  await b.page.screenshot({ path: `${dir}/03-elegir.png` });
  await tap(b.page, '[data-act="back"]');
  await b.page.waitForSelector('[data-screen="menu"]');
  await settle(b.page);
  await tap(b.page, '[data-act="rules"]');
  await b.page.waitForSelector('[data-screen="rules"]');
  await settle(b.page);
  await tap(b.page, '[data-tab="espinas"]');
  await settle(b.page, 400);
  await b.page.screenshot({ path: `${dir}/04-personajes.png` });
  await b.ctx.close();
  console.log(dir, errors.length + b.errors.length ? [...errors, ...b.errors] : 'OK');
}

/** Icono y gráfico destacado, compuestos con el emblema y las tipografías del juego. */
async function brand() {
  mkdirSync('store', { recursive: true });
  const { ctx, page } = await open({ width: 1024, height: 1024 }, 1);
  const logo = await page.evaluate(() => document.querySelector('.logo-gem')?.outerHTML ?? '');
  const bg = 'radial-gradient(circle at 50% 40%, #8496ab, #4a6079 42%, #27364a 78%, #141c28)';
  const icon = (size) => `<div style="width:${size}px;height:${size}px;background:${bg};display:flex;align-items:center;justify-content:center">
      <div style="width:${size * 0.72}px;height:${size * 0.72}px;filter:drop-shadow(0 ${size * 0.03}px 0 rgba(20,28,40,.5))">${logo.replace('class="logo-gem"', 'width="100%" height="100%"')}</div></div>`;
  for (const size of [1024, 512]) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<body style="margin:0">${icon(size)}</body>`);
    await page.screenshot({ path: `store/icon-${size}.png`, clip: { x: 0, y: 0, width: size, height: size } });
  }
  // Gráfico destacado: el cielo del menú, el nombre y las cuatro capitanas.
  await page.goto(`${BASE}?e2e`);
  await page.waitForSelector('[data-screen="menu"]');
  await page.setViewportSize({ width: 1024, height: 500 });
  await settle(page, 300);
  await page.evaluate((logo) => {
    const heroes = [...document.querySelectorAll('.hill .hero')].map((el) => el.outerHTML).join('');
    const sky = document.querySelector('.screen > .scene')?.outerHTML ?? '';
    document.body.innerHTML = `<div style="position:fixed;inset:0;overflow:hidden">${sky}
      <div style="position:absolute;left:54px;top:92px;display:flex;align-items:center;gap:18px">
        <div style="width:108px;height:108px;flex:none">${logo.replace('class="logo-gem"', 'width="100%" height="100%"')}</div>
        <div style="font-family:var(--display);font-weight:900;font-size:82px;letter-spacing:.05em;text-transform:uppercase;line-height:1;color:#f4f6f8;text-shadow:0 3px 0 #a9b6c6,0 6px 0 #6d7d92">Cristalia</div>
      </div>
      <div style="position:absolute;left:62px;top:232px;font-family:var(--display);font-weight:900;font-size:38px;line-height:1.12;color:#d9dee5">Duelo táctico<br>por turnos</div>
      <div class="hill" style="--hw:184px;position:absolute;right:14px;bottom:0;width:610px">${heroes}</div></div>`;
    for (const el of document.querySelectorAll('.hill .hero')) el.style.animation = 'none';
  }, logo);
  await page.evaluate(() => document.fonts.ready);
  await sleep(300);
  await page.screenshot({ path: 'store/feature-graphic.png' });
  await ctx.close();
}

// `node scripts/store-assets.mjs <BASE> marca` regenera solo el icono y el gráfico destacado.
await brand();
if (process.argv[3] !== 'marca') {
  await shots('store/ios-6.9', { width: 440, height: 956 }, 3);
  await shots('store/ipad-13', { width: 1032, height: 1376 }, 2);
  await shots('store/android', { width: 360, height: 640 }, 3);
}
await browser.close();
