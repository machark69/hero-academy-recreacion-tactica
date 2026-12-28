import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import pkg from './package.json' with { type: 'json' };
import { defineConfig, type Plugin } from 'vite';

function listFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...listFiles(p));
    else out.push(p);
  }
  return out;
}

/** Genera un service worker que precachea todo el build para jugar sin conexión. */
function offlineServiceWorker(): Plugin {
  return {
    name: 'cristalia-offline-sw',
    apply: 'build',
    generateBundle(_opts, bundle) {
      // Orden estable: dos builds del mismo código generan el mismo sw.js (si no, se ofrecería una «versión nueva» falsa).
      const built = Object.keys(bundle).filter((f) => !f.endsWith('.map')).sort();
      // Los archivos de configuración del alojamiento (_headers, _redirects) no se sirven: no se precachean.
      const pub = listFiles('public')
        .map((f) => relative('public', f).split('\\').join('/'))
        .filter((f) => !f.split('/').pop()!.startsWith('_'))
        .sort();
      // Las fuentes .woff solo son respaldo de .woff2, que usan todos los navegadores con service worker.
      const assets = [...new Set(['./', './index.html', ...[...built, ...pub].filter((f) => f !== 'sw.js' && !f.endsWith('.woff')).map((f) => `./${f}`)])];
      const hash = createHash('sha256');
      // Los nombres del build ya llevan huella; `index.html` no, y sin esto un cambio solo suyo no llegaría a quien ya lo tiene.
      hash.update(readFileSync('index.html'));
      // La política de seguridad se guarda con la página: si cambia, también es otra versión.
      hash.update(readFileSync('public/_headers'));
      for (const f of built) hash.update(f);
      for (const f of pub) hash.update(readFileSync(join('public', f)));
      const version = hash.digest('hex').slice(0, 12);
      const source = `// Generado en el build. Precachea el juego completo para funcionar sin conexión.
// Una versión nueva se instala en segundo plano y ESPERA: la página abierta sigue con la suya (y sus archivos)
// hasta que el jugador acepta actualizar o cierra el juego. Así nunca pide archivos que el servidor ya no tiene.
const CACHE = 'cristalia-${version}';
const ASSETS = ${JSON.stringify(assets, null, 0)};
self.addEventListener('install', (e) => {
  // Siempre del servidor: la caché del navegador puede tener aún el índice anterior, que pide archivos ya borrados.
  // Y una respuesta redirigida (hay alojamientos que quitan el «.html») no vale para abrir una página: se guarda limpia.
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(ASSETS.map(async (u) => {
    const r = await fetch(u, { cache: 'reload' });
    if (!r.ok) throw new Error(u);
    await c.put(u, r.redirected ? new Response(r.body, r) : r);
  }))));
});
self.addEventListener('message', (e) => {
  if (e.data === 'skip-waiting') self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('cristalia-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req)
        .then((res) => {
          if (res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => (req.mode === 'navigate' ? caches.match('./') : Response.error()));
    }),
  );
});
`;
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

// `--mode native` (npm run build:native): build para empaquetar como app de tienda (Capacitor). Sin service
// worker: los archivos ya van dentro de la app y las actualizaciones llegan por la tienda; un service worker
// ahí serviría la versión anterior desde su caché después de cada actualización.
export default defineConfig(({ mode }) => ({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 800,
    outDir: mode === 'native' ? 'dist-native' : 'dist',
  },
  worker: { format: 'es' },
  plugins: mode === 'native' ? [] : [offlineServiceWorker()],
  server: { host: true },
  preview: { host: true },
}));
