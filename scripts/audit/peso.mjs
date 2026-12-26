// Peso de lo que se descarga: JS inicial ≤ 80 kB gzip, CSS ≤ 20 kB gzip y la carpeta entera ≤ 1,5 MB.
//
//   node scripts/audit/peso.mjs [carpeta-construida=dist]
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, normalize } from 'node:path';
import { gzipSync } from 'node:zlib';

const dist = process.argv[2] ?? 'dist';
const html = readFileSync(join(dist, 'index.html'), 'utf8');
const gz = (href) => gzipSync(readFileSync(normalize(join(dist, href))), { level: 9 }).length;
const sum = (re) => [...html.matchAll(re)].reduce((a, m) => a + gz(m[1]), 0);
const js = sum(/<script[^>]+src="([^"]+)"/g) + sum(/rel="modulepreload"[^>]+href="([^"]+)"/g);
const css = sum(/rel="stylesheet"[^>]+href="([^"]+)"/g);
const walk = (d) => readdirSync(d, { withFileTypes: true }).reduce((a, e) => a + (e.isDirectory() ? walk(join(d, e.name)) : statSync(join(d, e.name)).size), 0);
const total = walk(dist);

const rows = [
  ['JS inicial (gzip)', js, 80 * 1024],
  ['CSS (gzip)', css, 20 * 1024],
  [`${dist}/ entera`, total, 1.5 * 1024 * 1024],
];
let fail = 0;
for (const [name, v, max] of rows) {
  const ok = v <= max;
  if (!ok) fail++;
  console.log(`${ok ? 'OK ' : 'ERR'} ${name.padEnd(20)} ${(v / 1024).toFixed(1).padStart(7)} kB   tope ${(max / 1024).toFixed(0)} kB`);
}
process.exit(fail ? 1 : 0);
