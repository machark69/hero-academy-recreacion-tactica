// Capturas de las pantallas principales en móvil, tableta y escritorio, para comparar antes y después.
//
//   node scripts/audit/capturas.mjs <carpeta-de-salida> [carpeta-construida=dist] [escala=1]
import { mkdirSync } from 'node:fs';
import { FIRST_RUN, fixture, open, serve, settle, sleep, VIEWPORTS, waitReady } from './lib.mjs';

const [outDir = 'screenshots/audit', dist = 'dist', scale = '1'] = process.argv.slice(2);
const srv = await serve(dist);
const save = fixture('partida-media.json');

for (const [name, viewport] of Object.entries(VIEWPORTS)) {
  const dir = `${outDir}/${name}`;
  mkdirSync(dir, { recursive: true });
  let n = 0;
  const shot = async (page, label) => {
    await settle(page, 350);
    await page.screenshot({ path: `${dir}/${String(++n).padStart(2, '0')}-${label}.png` });
  };

  // Primera vez: menú → elegir → batalla.
  {
    const { browser, page, press } = await open(srv.url, { viewport, scale: Number(scale), settings: FIRST_RUN });
    const old = await page.evaluate(() => !!document.querySelector('[data-act="vs-ai"]'));
    await shot(page, 'menu');
    if (old) {
      await press('[data-act="vs-ai"]');
      await shot(page, 'elegir');
      await press('[data-first="0"]');
      await press('[data-act="start"]');
      await page.waitForSelector('.overlay[data-kind="tutorial"]');
      await shot(page, 'primera-batalla');
    } else {
      await press('[data-act="play"]');
      await shot(page, 'elegir');
      await press('[data-act="go"]');
      await page.waitForSelector('.game');
      await sleep(1200);
      await shot(page, 'primera-batalla');
    }
    await browser.close();
  }

  // Partida a medias: tablero, unidad elegida, vista previa, pausa, resultado, reglas y ajustes.
  {
    const { browser, page, press } = await open(srv.url, { viewport, scale: Number(scale), save, settings: { guideDone: true, games: 9, hints: false } });
    await press('[data-act="continue"]');
    await waitReady(page);
    await shot(page, 'partida');
    const s = await page.evaluate(() => window.__cristalia.state());
    // Una unidad propia con algún enemigo al que atacar, si la hay.
    const plan = await page.evaluate(() => window.__cristalia.plan());
    const atk = plan.find((a) => a.type === 'attack');
    const u = atk ? s.units.find((k) => k.id === atk.unit) : s.units.find((k) => k.owner === s.current && !k.ko);
    await press(`.cell[data-x="${u.x}"][data-y="${u.y}"]`);
    await shot(page, 'unidad');
    if (atk) {
      if (viewport.touch) await press(`.cell[data-x="${atk.x}"][data-y="${atk.y}"]`);
      else await page.hover(`.cell[data-x="${atk.x}"][data-y="${atk.y}"]`);
      await shot(page, 'vista-previa');
    }
    await page.keyboard.press('Escape');
    await press('[data-hand="0"]');
    await shot(page, 'mano');
    await page.keyboard.press('Escape');
    await press('[data-act="menu"]');
    await page.waitForSelector('.overlay[data-kind="pause"]');
    await shot(page, 'pausa');
    await press('[data-act="surrender"]');
    await sleep(500);
    await press('[data-act="surrender"]');
    await page.waitForSelector('.overlay[data-kind="result"]');
    await sleep(900);
    await shot(page, 'resultado');
    await press('[data-act="to-menu"]');
    await page.waitForSelector('[data-screen="menu"]');
    await press('[data-act="rules"]');
    await shot(page, 'como-se-juega');
    const tab = page.locator('[data-tab]').nth(1);
    if (await tab.count()) {
      if (viewport.touch) await tab.tap();
      else await tab.click();
      await shot(page, 'personajes');
    }
    await press('[data-act="back"]');
    await press('[data-act="settings"]');
    await shot(page, 'ajustes');
    await browser.close();
  }
  console.log(`${name}: ${n} capturas en ${dir}`);
}
await srv.close();
