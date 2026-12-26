// Movimiento con intención, comprobado en el navegador:
//   1. todo lo que se anima (CSS y Web Animations) mueve solo `transform` y `opacity`;
//   2. con la pestaña oculta no queda ninguna animación en marcha;
//   3. con «reducir movimiento» no hay bucles ni animaciones de `transform`: solo fundidos.
//
//   node scripts/audit/movimiento.mjs [carpeta-construida=dist]
import { FIRST_RUN, fixture, open, serve, settle, sleep, VIEWPORTS, waitReady } from './lib.mjs';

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
  note(hidden.running === 0, `Pestaña oculta: ${hidden.running} animaciones en marcha de ${hidden.total}`);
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

await srv.close();
console.log(fail ? `\n${fail} comprobaciones fallidas.` : '\nMovimiento correcto.');
process.exit(fail ? 1 : 0);
