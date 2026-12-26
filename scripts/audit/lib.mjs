// Utilidades compartidas por las comprobaciones de auditoría (Playwright + servidor estático).
//
// Requiere el paquete `playwright` con Chromium. En el contenedor de trabajo:
//   NODE_PATH=/usr/local/lib/node_modules_global:/opt/node-tools/node_modules node scripts/audit/<script>.mjs
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join, normalize, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const require = createRequire(import.meta.url);
export const { chromium } = require('playwright');

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.webp': 'image/webp', '.woff': 'font/woff', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon',
};

/** Cabeceras de `_headers` (formato Netlify / Cloudflare Pages) que corresponden a una ruta. */
function headersFor(rules, path) {
  const out = {};
  for (const r of rules) {
    const re = new RegExp('^' + r.pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
    if (re.test(path)) Object.assign(out, r.headers);
  }
  return out;
}

function parseHeaders(file) {
  if (!existsSync(file)) return [];
  const rules = [];
  let cur = null;
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (!/^\s/.test(line)) {
      cur = { pattern: line.trim(), headers: {} };
      rules.push(cur);
    } else if (cur) {
      const i = line.indexOf(':');
      cur.headers[line.slice(0, i).trim()] = line.slice(i + 1).trim();
    }
  }
  return rules;
}

/** Sirve una carpeta ya construida (por defecto `dist`). Con `headers`, aplica las cabeceras de `_headers` (CSP incluida); con `gzip`, comprime el texto. */
export async function serve(dir = 'dist', { headers = false, port = 0, gzip = false } = {}) {
  const root = resolve(dir);
  const rules = headers ? parseHeaders(join(root, '_headers')) : [];
  const server = createServer((req, res) => {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path.endsWith('/')) path += 'index.html';
    const file = normalize(join(root, path));
    if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404).end('no encontrado');
      return;
    }
    const head = { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache', ...headersFor(rules, path) };
    let body = readFileSync(file);
    // Como cualquier alojamiento real: el texto viaja comprimido.
    if (gzip && /text|javascript|json|svg/.test(head['Content-Type']) && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '')) {
      body = gzipSync(body);
      head['Content-Encoding'] = 'gzip';
      head.Vary = 'Accept-Encoding';
    }
    res.writeHead(200, head);
    res.end(body);
  });
  await new Promise((r) => server.listen(port, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => new Promise((r) => server.close(r)) };
}

export const VIEWPORTS = {
  movil: { width: 390, height: 844, touch: true },
  tableta: { width: 820, height: 1180, touch: true },
  escritorio: { width: 1280, height: 800, touch: false },
};

/** Ajustes de partida: jugador que ya terminó la primera batalla guiada y con las pistas apagadas, para que nada se mueva solo. */
export const DEFAULT_SETTINGS = { sound: false, volume: 0.5, fast: false, firstTurnAp: 3, showThreat: true, flip: true, tutorialSeen: true, guideDone: true, hints: false, games: 9 };

/** Ajustes de quien abre el juego por primera vez. */
export const FIRST_RUN = { tutorialSeen: false, guideDone: false, hints: true, games: 0 };

/**
 * Abre el juego con unos ajustes y, si se quiere, una partida guardada.
 * Devuelve la página y la lista de errores de consola que vayan saliendo.
 */
export async function open(base, { settings = {}, save = null, viewport = VIEWPORTS.escritorio, sw = false, scale = 1, reducedMotion = false, extra = {} } = {}) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    hasTouch: !!viewport.touch,
    isMobile: !!viewport.touch,
    deviceScaleFactor: scale,
    serviceWorkers: sw ? 'allow' : 'block',
    reducedMotion: reducedMotion ? 'reduce' : 'no-preference',
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    // Con `sw: false` es el propio Playwright quien bloquea el service worker: ese aviso no es del juego.
    if (m.text().includes('Service Worker registration blocked by Playwright')) return;
    if (m.type() === 'error' || m.type() === 'warning') errors.push(`console.${m.type()}: ${m.text()}`);
  });
  await page.addInitScript(
    ([st, sv, ex]) => {
      if (sessionStorage.getItem('init')) return;
      sessionStorage.setItem('init', '1');
      localStorage.clear();
      localStorage.setItem('cristalia.settings.v1', JSON.stringify(st));
      if (sv) localStorage.setItem('cristalia.save.v1', sv);
      for (const [k, v] of Object.entries(ex)) localStorage.setItem(k, v);
    },
    [{ ...DEFAULT_SETTINGS, ...settings }, save ? (typeof save === 'string' ? save : JSON.stringify(save)) : null, extra],
  );
  await page.goto(base + '?e2e');
  await page.waitForSelector('[data-screen="menu"]');
  const press = async (sel) => {
    const el = page.locator(sel).first();
    await el.waitFor({ state: 'visible', timeout: 10_000 });
    if (viewport.touch) await el.tap({ timeout: 8000 });
    else await el.click({ timeout: 8000 });
  };
  return { browser, ctx, page, errors, press };
}

export async function waitReady(page, timeout = 60_000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if (await page.evaluate(() => !!window.__cristalia && window.__cristalia.ready())) return;
    await sleep(50);
  }
  throw new Error('la partida no quedó lista para jugar');
}

/** Espera a que terminen las animaciones de entrada (las de ambiente, que no acaban nunca, no cuentan). */
export async function settle(page, extra = 150) {
  await sleep(120);
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))));
  await sleep(extra);
}

export const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');

/**
 * Texto que una persona ve en pantalla (se ejecuta dentro de la página).
 * Cuenta palabras (con alguna letra) y cifras por separado, y mide el «párrafo» más largo:
 * el texto seguido de un mismo bloque, sin contar el de sus bloques hijos.
 */
export function visibleText() {
  const shown = (el) => {
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) return false;
      // Texto solo para lectores de pantalla: una caja de 1 px que recorta su contenido.
      if (s.overflow !== 'visible' || s.clipPath !== 'none') {
        const r = e.getBoundingClientRect();
        if (r.width <= 1.5 || r.height <= 1.5) return false;
      }
    }
    return true;
  };
  const isBlock = (el) => !/^inline/.test(getComputedStyle(el).display) || el.tagName === 'BUTTON';
  const blocks = new Map();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const n = walker.currentNode;
    const t = n.textContent.replace(/\s+/g, ' ').trim();
    const el = n.parentElement;
    if (!t || !el || el.closest('script, style, noscript') || !shown(el)) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    // Los textos solo para lectores de pantalla ocupan 1 px: no se ven.
    if (![...range.getClientRects()].some((r) => r.width > 1.5 && r.height > 1.5)) continue;
    let b = el;
    while (b.parentElement && !isBlock(b)) b = b.parentElement;
    blocks.set(b, `${blocks.get(b) ?? ''} ${t}`.trim());
  }
  const texts = [...blocks.values()];
  const tokens = texts.join(' ').split(/\s+/).filter(Boolean);
  const isWord = (w) => /\p{L}/u.test(w);
  const words = tokens.filter(isWord);
  const longest = texts.map((t) => ({ t, n: t.split(/\s+/).filter(isWord).length })).sort((a, b) => b.n - a.n)[0] ?? { t: '', n: 0 };
  return { words: words.length, numbers: tokens.length - words.length, longest: longest.n, longestText: longest.t, text: texts.join(' | ') };
}
