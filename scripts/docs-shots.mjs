// Capturas de la documentación (`docs/screenshots/*.webp`), tomadas de la carpeta construida.
//
//   npm run build && node scripts/docs-shots.mjs [carpeta-construida=dist] [salida=docs/screenshots]
//
// Usa Playwright (no es dependencia del proyecto; ver scripts/audit/lib.mjs).
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { FIRST_RUN, fixture, open, serve, settle, waitReady } from './audit/lib.mjs';

const [dist = 'dist', out = 'docs/screenshots'] = process.argv.slice(2);
const srv = await serve(dist);
const save = fixture('partida-media.json');
mkdirSync(out, { recursive: true });
for (const f of readdirSync(out)) if (f.endsWith('.webp')) rmSync(`${out}/${f}`);

const SIZES = {
  movil: { width: 390, height: 844, touch: true, scale: 2 },
  apaisado: { width: 844, height: 390, touch: true, scale: 2 },
  tableta: { width: 820, height: 1180, touch: true, scale: 1.5 },
  escritorio: { width: 1280, height: 800, touch: false, scale: 1.5 },
};

/** Captura la página y la guarda en WebP (la conversión la hace el propio navegador). */
async function shot(page, name) {
  await settle(page, 350);
  const png = (await page.screenshot()).toString('base64');
  const webp = await page.evaluate(async (b64) => {
    const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
    const c = new OffscreenCanvas(img.width, img.height);
    c.getContext('2d').drawImage(img, 0, 0);
    const buf = new Uint8Array(await (await c.convertToBlob({ type: 'image/webp', quality: 0.82 })).arrayBuffer());
    let s = '';
    for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return btoa(s);
  }, png);
  writeFileSync(`${out}/${name}.webp`, Buffer.from(webp, 'base64'));
  console.log(`  ${name}.webp`);
}

const session = (size, opts = {}) => {
  const { scale, ...viewport } = SIZES[size];
  return open(srv.url, { viewport, scale, ...opts });
};

// Primera vez: menú, elegir equipo y la primera batalla con la mano que guía.
{
  const { browser, page, press } = await session('movil', { settings: FIRST_RUN });
  await shot(page, 'movil-menu');
  await press('[data-act="play"]');
  await page.waitForSelector('[data-screen="pick"]');
  await shot(page, 'movil-elegir');
  await press('[data-act="go"]');
  await waitReady(page);
  await page.waitForSelector('.pointer.on', { state: 'attached' });
  await shot(page, 'movil-primera-batalla');
  await browser.close();
}

/** Abre la partida de muestra y deja elegida una figura con una vista previa, si se pide. */
async function game(size, name, { preview = false } = {}) {
  const { browser, page, press } = await session(size, { save });
  await press('[data-act="continue"]');
  await waitReady(page);
  if (preview) {
    const s = await page.evaluate(() => window.__cristalia.state());
    for (const u of s.units.filter((x) => x.owner === s.current && !x.ko)) {
      await press(`.cell[data-x="${u.x}"][data-y="${u.y}"]`);
      const t = (await page.evaluate(() => window.__cristalia.targets())).find((x) => x.kind !== 'move' && x.kind !== 'deploy');
      if (!t) continue;
      const [x, y] = t.key.split(',');
      if (SIZES[size].touch) await press(`.cell[data-x="${x}"][data-y="${y}"]`);
      else await page.hover(`.cell[data-x="${x}"][data-y="${y}"]`);
      break;
    }
  }
  await shot(page, name);
  await browser.close();
}
await game('movil', 'movil-partida');
await game('movil', 'movil-vista-previa', { preview: true });
await game('apaisado', 'movil-horizontal');
await game('tableta', 'tableta-partida');
await game('escritorio', 'escritorio-partida', { preview: true });

// Resultado: una partida a dos en la que uno se rinde (fiesta del ganador).
{
  const { browser, page, press } = await session('movil');
  await press('[data-act="local"]');
  await press('[data-act="go"]');
  await settle(page, 500);
  await press('[data-act="go"]');
  await press('[data-act="reveal"]');
  await waitReady(page);
  await press('[data-act="menu"]');
  await press('[data-act="surrender"]');
  await settle(page, 500);
  await press('[data-act="surrender"]');
  await page.waitForSelector('.overlay[data-kind="result"]');
  await shot(page, 'movil-resultado');
  await browser.close();
}

// Cómo se juega y el álbum.
for (const size of ['movil', 'escritorio']) {
  const { browser, page, press } = await session(size);
  await press('[data-act="rules"]');
  await page.waitForSelector('[data-screen="rules"]');
  if (size === 'movil') await shot(page, 'movil-como-se-juega');
  await press('[data-tab="espinas"]');
  await shot(page, `${size}-personajes`);
  await browser.close();
}

await srv.close();
console.log(`Capturas en ${out}/`);
