// Partida completa sin conexión y con las cabeceras de `public/_headers` (CSP incluida): 0 bloqueos.
//
// Se abre el juego por primera vez con el service worker activo, se corta la red, se recarga y un bot
// juega la primera batalla entera tocando solo lo que late. Después abre reglas, ajustes y licencias.
//
//   node scripts/audit/sin-conexion.mjs [carpeta-construida=dist]
import { FIRST_RUN, open, serve, settle, sleep, VIEWPORTS } from './lib.mjs';

const dist = process.argv[2] ?? 'dist';
const srv = await serve(dist, { headers: true });
const { browser, ctx, page, errors, press } = await open(srv.url, { viewport: VIEWPORTS.movil, settings: { ...FIRST_RUN, fast: true }, sw: true });
const fails = [];
const check = (ok, msg) => {
  console.log(`${ok ? 'OK ' : 'ERR'} ${msg}`);
  if (!ok) fails.push(msg);
};

// La cabecera se lee con una petición aparte: volver a navegar mientras el service worker se instala dejaría
// la página nueva sin controlar hasta la siguiente carga (una carrera de la prueba, no del juego).
const csp = (await ctx.request.get(srv.url)).headers()['content-security-policy'] ?? '';
check(csp.includes("default-src 'self'"), `la página se sirve con su política de seguridad (${csp.slice(0, 60)}…)`);

// El service worker instala su caché; a partir de aquí, sin red.
await page.evaluate(() => navigator.serviceWorker.ready);
await page.waitForFunction(async () => (await caches.keys()).length > 0 && !!navigator.serviceWorker.controller, null, { timeout: 30_000 }).catch(() => {});
check(await page.evaluate(() => !!navigator.serviceWorker.controller), 'el service worker controla la página');
await page.addInitScript(() => {
  window.__csp = [];
  document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(`${e.violatedDirective} → ${e.blockedURI || e.sourceFile || 'en línea'}`));
});
await ctx.setOffline(true);
await page.reload();
await page.waitForSelector('[data-screen="menu"]');
check(true, 'sin red, el juego vuelve a abrir');

// La batalla entera, tocando solo lo que late.
const t0 = Date.now();
let taps = 0;
let done = null;
while (taps < 2500 && Date.now() - t0 < 12 * 60_000) {
  if ((await page.evaluate(() => document.querySelector('.overlay')?.dataset.kind ?? null)) === 'result') {
    done = await page.evaluate(() => ({ winner: window.__cristalia.state().winner, turn: window.__cristalia.state().turn }));
    break;
  }
  if (!(await page.locator('[data-next]').count())) {
    await sleep(60);
    continue;
  }
  if (await page.locator('[data-next]').first().tap({ timeout: 4000 }).then(() => true, () => false)) taps++;
  await sleep(40);
}
check(!!done, done ? `partida completa sin conexión: ${taps} toques, turno ${done.turn}, ${Math.round((Date.now() - t0) / 1000)} s` : `la partida no terminó (${taps} toques)`);

// El resto de pantallas, también sin red: reglas, álbum, ajustes y licencias (un archivo aparte).
if (done) {
  await press('[data-act="to-menu"]');
  await page.waitForSelector('[data-screen="menu"]');
  await press('[data-act="rules"]');
  await press('[data-tab="espinas"]');
  await press('[data-unit]');
  await press('.overlay [data-act="dlg-ok"]');
  await press('[data-act="done"]');
  await press('[data-act="settings"]');
  await press('[data-act="licenses"]');
  const licenses = await page.waitForFunction(() => (document.querySelector('.overlay pre')?.textContent ?? '').includes('SIL OPEN FONT'), null, { timeout: 8000 }).then(() => true, () => false);
  check(licenses, 'las licencias se leen sin conexión');
  await settle(page);
}

const blocked = await page.evaluate(() => window.__csp ?? []);
const cspErrors = errors.filter((e) => /Content Security Policy|Refused to/i.test(e));
check(!blocked.length && !cspErrors.length, `bloqueos de la política de seguridad: ${blocked.length + cspErrors.length}${blocked.length ? ' → ' + [...new Set(blocked)].join(' | ') : ''}${cspErrors.length ? ' → ' + cspErrors.slice(0, 3).join(' | ') : ''}`);
const other = errors.filter((e) => !/Content Security Policy|Refused to/i.test(e) && !/net::ERR_INTERNET_DISCONNECTED/.test(e));
check(!other.length, `errores en la consola: ${other.length}${other.length ? ' → ' + other.slice(0, 4).join(' | ') : ''}`);

await browser.close();
await srv.close();
console.log(fails.length ? `\n${fails.length} fallos.` : '\nSin conexión y con la política de seguridad: todo correcto.');
process.exit(fails.length ? 1 : 0);
