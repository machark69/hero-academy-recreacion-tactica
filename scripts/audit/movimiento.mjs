// Movimiento con intención, comprobado en el navegador:
//   1. todo lo que se anima (CSS y Web Animations) mueve solo `transform` y `opacity`;
//   2. con la pestaña oculta no queda ninguna animación en marcha;
//   3. con «reducir movimiento» no hay bucles ni animaciones de `transform`: solo fundidos;
//   4. las pistas (la mano) aparecen cuando deben;
//   5. al andar se mueven las piernas y al llegar la figura vuelve a ser una pieza;
//   6. la entrada animada no deja el arranque sin «primer pintado», ni a medias si la pestaña nace oculta.
//
//   node scripts/audit/movimiento.mjs [carpeta-construida=dist]
import { chromium, FIRST_RUN, fixture, open, serve, settle, sleep, VIEWPORTS, waitReady } from './lib.mjs';

const dist = process.argv[2] ?? 'dist';
const srv = await serve(dist);
let fail = 0;
const note = (ok, text) => {
  console.log(`${ok ? 'OK ' : 'ERR'} ${text}`);
  if (!ok) fail++;
};

/** Propiedades animadas ahora mismo y cuántas animaciones no terminan nunca. */
const census = (page) =>
  page.evaluate(() => {
    const props = {};
    let loops = 0;
    let running = 0;
    for (const a of document.getAnimations()) {
      const t = a.effect?.getComputedTiming();
      if (t?.iterations === Infinity) loops++;
      if (a.playState === 'running') running++;
      for (const k of a.effect?.getKeyframes?.() ?? []) {
        for (const p of Object.keys(k)) {
          if (['offset', 'computedOffset', 'easing', 'composite'].includes(p)) continue;
          props[p] = (props[p] ?? 0) + 1;
        }
      }
    }
    const moving = document
      .getAnimations()
      .filter((a) => (a.effect?.getKeyframes?.() ?? []).some((k) => Object.keys(k).some((p) => !['offset', 'computedOffset', 'easing', 'composite', 'opacity'].includes(p))))
      .map((a) => `${a.animationName ?? a.transitionProperty ?? 'código'} en .${(a.effect?.target?.getAttribute?.('class') ?? '').split(' ')[0]}`);
    return { props, loops, running, moving, total: document.getAnimations().length };
  });

/** Recorre las pantallas con movimiento y junta lo que se anima en cada una. */
async function tour(page, press, each) {
  await each('menú');
  await press('[data-act="play"]');
  await page.waitForSelector('[data-screen="pick"]');
  await sleep(120);
  await each('elegir (entrando)');
  await press('[data-faction="marea"]');
  await sleep(120);
  await each('elegir (cambio de personaje)');
  await press('[data-act="go"]');
  await page.waitForSelector('.game');
  await sleep(150);
  await each('batalla (entrando)');
  await waitReady(page);
  await each('batalla (mano guía)');
  // Una jugada completa con sus efectos: lo que señala la mano, hasta gastar una acción.
  const ap0 = await page.evaluate(() => window.__cristalia.state().ap);
  for (let i = 0; i < 6; i++) {
    const next = page.locator('[data-next]').first();
    if (!(await next.count())) {
      await sleep(150);
      continue;
    }
    await next.tap({ timeout: 3000 }).catch(() => {});
    await sleep(140);
    await each(`batalla (toque ${i + 1})`);
    if ((await page.evaluate(() => window.__cristalia.state().ap)) < ap0) break;
  }
  await waitReady(page);
  await press('[data-act="menu"]');
  await page.waitForSelector('.overlay[data-kind="pause"]');
  await sleep(100);
  await each('pausa');
  await press('[data-act="surrender"]');
  await sleep(600);
  await press('[data-act="surrender"]');
  await page.waitForSelector('.overlay[data-kind="result"]');
  await sleep(400);
  await each('resultado');
}

// 1 y 2) Movimiento normal.
{
  const { browser, page, press, errors } = await open(srv.url, { viewport: VIEWPORTS.movil, settings: FIRST_RUN });
  const props = {};
  let loopsSeen = 0;
  await tour(page, press, async () => {
    const c = await census(page);
    loopsSeen = Math.max(loopsSeen, c.loops);
    for (const [k, v] of Object.entries(c.props)) props[k] = (props[k] ?? 0) + v;
  });
  const others = Object.keys(props).filter((p) => p !== 'transform' && p !== 'opacity');
  note(!others.length, `Solo transform y opacity (${Object.entries(props).map(([k, v]) => `${k}: ${v}`).join(', ')})${others.length ? ` — sobran: ${others.join(', ')}` : ''}`);
  note(loopsSeen > 0, `Hay vida en reposo: hasta ${loopsSeen} bucles a la vez`);

  // Pestaña oculta: nada sigue en marcha.
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await sleep(400);
  const hidden = await census(page);
  // Si algo sigue moviéndose, se dice qué es.
  const still = hidden.running
    ? await page.evaluate(() =>
        document
          .getAnimations()
          .filter((a) => a.playState === 'running')
          .map((a) => `${a.animationName ?? 'por código'} en ${a.effect?.target?.className || a.effect?.target?.tagName} (${a.effect?.getComputedTiming().iterations} × ${a.effect?.getComputedTiming().duration} ms)`)
          .join('; '),
      )
    : '';
  note(hidden.running === 0, `Pestaña oculta: ${hidden.running} animaciones en marcha de ${hidden.total}${still ? ` — ${still}` : ''}`);
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await sleep(300);
  const back = await census(page);
  note(back.running > 0, `Al volver se reanudan: ${back.running} en marcha`);
  note(!errors.length, `Sin errores de consola${errors.length ? ': ' + errors[0] : ''}`);
  await browser.close();
}

// 3) Reducir movimiento.
{
  const { browser, page, press, errors } = await open(srv.url, { viewport: VIEWPORTS.movil, settings: FIRST_RUN, reducedMotion: true });
  const props = {};
  let loops = 0;
  const where = new Set();
  await tour(page, press, async (name) => {
    const c = await census(page);
    if (c.loops) where.add(name);
    loops = Math.max(loops, c.loops);
    for (const [k, v] of Object.entries(c.props)) props[k] = (props[k] ?? 0) + v;
    for (const m of c.moving) where.add(`${name}: ${m}`);
  });
  const moving = Object.keys(props).filter((p) => p !== 'opacity');
  note(loops === 0, `Reducir movimiento: ${loops} bucles${loops ? ` (${[...where].join('; ')})` : ''}`);
  note(!moving.length, `Reducir movimiento: solo fundidos (${Object.entries(props).map(([k, v]) => `${k}: ${v}`).join(', ') || 'nada animado'})${moving.length ? ` — ${[...where].join('; ')}` : ''}`);
  note(!errors.length, `Sin errores de consola${errors.length ? ': ' + errors[0] : ''}`);
  await browser.close();
}

// La mano de pistas en una partida normal: aparece tras 6 s sin tocar y se esconde al tocar otra cosa.
{
  const { browser, page, press } = await open(srv.url, { viewport: VIEWPORTS.movil, save: fixture('partida-media.json'), settings: { hints: true } });
  await press('[data-act="continue"]');
  await waitReady(page);
  await settle(page);
  const before = await page.locator('[data-next]').count();
  await sleep(6600);
  const after = await page.locator('[data-next]').count();
  note(before === 0 && after === 1, `Pistas: sin mano al empezar (${before}) y una sugerencia tras 6 s (${after})`);
  await press('[data-act="menu"]');
  await page.waitForSelector('.overlay[data-kind="pause"]');
  await press('[data-act="resume"]');
  await sleep(400);
  note((await page.locator('[data-next]').count()) === 0, 'Pistas: al tocar otra cosa la mano se esconde');
  await browser.close();
}
{
  const { browser, page, press } = await open(srv.url, { viewport: VIEWPORTS.movil, save: fixture('partida-media.json'), settings: { hints: false } });
  await press('[data-act="continue"]');
  await waitReady(page);
  await sleep(6800);
  note((await page.locator('[data-next]').count()) === 0, 'Pistas apagadas en Ajustes: la mano no aparece');
  await browser.close();
}

// 5) Andar: dos piernas que giran mientras dura el camino, y ni rastro al llegar. Con «reducir movimiento», nada.
for (const reducedMotion of [false, true]) {
  const { browser, page, press, errors } = await open(srv.url, { viewport: VIEWPORTS.escritorio, save: fixture('partida-media.json'), reducedMotion });
  await press('[data-act="continue"]');
  await waitReady(page);
  await settle(page);
  const middle = (key) => page.evaluate((k) => { const [x, y] = k.split(','); const b = document.querySelector(`.cell[data-x="${x}"][data-y="${y}"]`).getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, key);
  const mine = await page.evaluate(() => { const s = window.__cristalia.state(); return s.units.filter((u) => u.owner === s.current && !u.ko).map((u) => `${u.x},${u.y}`); });
  let goal;
  for (const k of mine) {
    await page.mouse.click(...(await middle(k)));
    goal = await page.evaluate(() => window.__cristalia.targets().find((t) => t.kind === 'move' && !window.__cristalia.state().units.some((u) => `${u.x - 1},${u.y}` === t.key || `${u.x},${u.y + 1}` === t.key))?.key);
    if (goal) break;
  }
  await page.evaluate(() => {
    window.__legs = new Set();
    const look = () => { for (const l of document.querySelectorAll('.pup .leg')) if (getComputedStyle(l).transform !== 'none' && l.getAnimations().length) window.__legs.add(l); requestAnimationFrame(look); };
    look();
  });
  await page.mouse.click(...(await middle(goal)));
  await sleep(150);
  await waitReady(page);
  await settle(page);
  const r = await page.evaluate((k) => ({ moved: window.__legs.size, left: document.querySelectorAll('.pup .leg, .pup image[clip-path]').length, there: window.__cristalia.state().units.some((u) => `${u.x},${u.y}` === k) }), goal);
  note(r.there && r.left === 0 && (reducedMotion ? r.moved === 0 : r.moved >= 2) && !errors.length, `Andar${reducedMotion ? ' con movimiento reducido' : ''}: ${r.moved} piernas en marcha, ${r.left} restos al llegar${r.there ? '' : ' — no llegó'}${errors.length ? ` — ${errors[0]}` : ''}`);
  await browser.close();
}

// 6) Arranque: la entrada animada no puede dejar la primera pantalla sin «primer pintado».
//    (Si todo nace con opacidad 0 y después solo lo mueve el compositor, el navegador a veces no registra
//    ningún pintado con contenido: Lighthouse da la carga por fallida y las métricas reales se quedan sin dato.)
{
  const COLD = 12;
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] } : {});
  let noFcp = 0;
  let noLcp = 0;
  for (let i = 0; i < COLD; i++) {
    const ctx = await browser.newContext({ viewport: { width: 412, height: 823 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      window.__lcp = 0;
      new PerformanceObserver((l) => (window.__lcp = l.getEntries().at(-1).startTime)).observe({ type: 'largest-contentful-paint', buffered: true });
    });
    await page.goto(srv.url);
    await sleep(1800);
    const r = await page.evaluate(() => ({ fcp: performance.getEntriesByName('first-contentful-paint').length, lcp: window.__lcp }));
    if (!r.fcp) noFcp++;
    if (!r.lcp) noLcp++;
    await ctx.close();
  }
  note(noFcp === 0 && noLcp === 0, `Arranque: ${COLD} cargas en frío, ${noFcp} sin primer pintado y ${noLcp} sin pintado principal`);

  // Y si arranca con la pestaña oculta, al mirarla el menú está entero (no a medio aparecer).
  const ctx = await browser.newContext({ viewport: { width: 412, height: 823 }, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
  });
  await page.goto(srv.url);
  await sleep(1800);
  const faint = await page.evaluate(() =>
    [...document.querySelectorAll('.screen, .logo, .hill .hero, .cta .giant')].filter((e) => Number(getComputedStyle(e).opacity) < 1).map((e) => e.className),
  );
  note(!faint.length, `Arranque con la pestaña oculta: el menú queda entero${faint.length ? ` — a medias: ${faint.join(', ')}` : ''}`);
  await browser.close();
}

await srv.close();
console.log(fail ? `\n${fail} comprobaciones fallidas.` : '\nMovimiento correcto.');
process.exit(fail ? 1 : 0);
