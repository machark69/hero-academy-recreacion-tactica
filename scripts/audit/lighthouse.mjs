// Lighthouse en móvil sobre la carpeta construida, servida como en producción (cabeceras de `_headers` y gzip).
// Umbrales: rendimiento ≥ 95; accesibilidad, buenas prácticas y SEO = 100.
//
//   node scripts/audit/lighthouse.mjs [carpeta-construida=dist] [informe.json]
//
// Lighthouse no es dependencia del proyecto: se usa el ejecutable de LIGHTHOUSE_BIN o `lighthouse` del PATH,
// con el Chrome de CHROME_PATH.
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { serve } from './lib.mjs';

const [dist = 'dist', reportPath] = process.argv.slice(2);
const srv = await serve(dist, { headers: true, gzip: true });
const out = join(mkdtempSync(join(tmpdir(), 'lh-')), 'informe.json');
const runs = Number(process.env.LH_RUNS ?? 3);
const scores = [];
let last = null;
for (let i = 0; i < runs; i++) {
  // Sin bloquear este proceso: el servidor que mide Lighthouse vive aquí mismo.
  const r = await new Promise((done) => {
    const p = spawn(
      process.env.LIGHTHOUSE_BIN ?? 'lighthouse',
      [srv.url, '--quiet', '--output=json', `--output-path=${out}`, '--only-categories=performance,accessibility,best-practices,seo', '--chrome-flags=--headless=new --no-sandbox'],
      { env: process.env },
    );
    let stderr = '';
    p.stderr.on('data', (d) => (stderr += d));
    p.on('error', (e) => done({ status: 1, stderr: e.message }));
    p.on('exit', (status) => done({ status, stderr }));
  });
  if (r.status !== 0) {
    console.error('Lighthouse no pudo ejecutarse:', r.stderr.slice(-600));
    await srv.close();
    process.exit(2);
  }
  last = JSON.parse(readFileSync(out, 'utf8'));
  scores.push(Object.fromEntries(Object.entries(last.categories).map(([k, c]) => [k, Math.round(c.score * 100)])));
}
await srv.close();
if (reportPath) writeFileSync(reportPath, JSON.stringify(last));

// De varias pasadas se toma la mediana, como recomienda Lighthouse para medir rendimiento.
const median = (k) => scores.map((s) => s[k]).sort((a, b) => a - b)[Math.floor(scores.length / 2)];
const NAMES = { performance: 'Rendimiento', accessibility: 'Accesibilidad', 'best-practices': 'Buenas prácticas', seo: 'SEO' };
let fail = 0;
for (const [k, name] of Object.entries(NAMES)) {
  const v = median(k);
  const min = k === 'performance' ? 95 : 100;
  const ok = v >= min;
  if (!ok) fail++;
  console.log(`${ok ? 'OK ' : 'ERR'} ${name.padEnd(18)} ${String(v).padStart(3)}   (mínimo ${min}; pasadas: ${scores.map((s) => s[k]).join(', ')})`);
}
const a = last.audits;
console.log(`    FCP ${a['first-contentful-paint'].displayValue} · LCP ${a['largest-contentful-paint'].displayValue} · TBT ${a['total-blocking-time'].displayValue} · CLS ${a['cumulative-layout-shift'].displayValue}`);
for (const cat of Object.values(last.categories)) {
  for (const ref of cat.auditRefs) {
    const au = a[ref.id];
    if (au.score !== null && au.score < 0.9 && ref.weight > 0) console.log(`    ↓ ${cat.title}: ${au.title} (${au.displayValue ?? Math.round(au.score * 100)})`);
  }
}
process.exit(fail ? 1 : 0);
