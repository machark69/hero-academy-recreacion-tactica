// Prueba de siluetas: las 20 fichas de tablero a 36 px y en gris, barajadas y con una letra;
// debajo, los 20 retratos grandes en color y con un número. Quien no conoce el juego las empareja.
// Uso: npx tsx scripts/audit/siluetas.ts <salida.html> <clave.json> [semilla]
import { readFileSync, writeFileSync } from 'node:fs';
import { UNITS } from '../../src/engine/index';
import { puppetSVG } from '../../src/ui/puppets';

const [out = 'siluetas.html', keyFile = 'siluetas.json', seedArg = '20'] = process.argv.slice(2);
const css = readFileSync(new URL('../../src/ui/puppets.css', import.meta.url), 'utf8');

// Barajado reproducible (mulberry32 + Fisher-Yates).
let a = Number(seedArg) >>> 0;
const rnd = () => {
  a = (a + 0x6d2b79f5) >>> 0;
  let t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const shuffled = (list: number[]) => {
  const l = [...list];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
};
const idx = UNITS.map((_, i) => i);
const tokens = shuffled(idx); // posición de letra → unidad
const portraits = shuffled(idx); // posición de número → unidad
const letter = (i: number) => String.fromCharCode(65 + i);

const key: Record<string, number> = {};
tokens.forEach((u, i) => (key[letter(i)] = portraits.indexOf(u) + 1));

writeFileSync(
  out,
  `<!doctype html><meta charset="utf-8"><style>${css}
  body{margin:0;padding:18px 22px;width:1040px;background:#e9d9b8;font:700 15px system-ui;color:#2b1a3d}
  h3{margin:0 0 10px;font-size:16px}
  .grid{display:grid;grid-template-columns:repeat(10,1fr);gap:10px 8px;margin-bottom:22px}
  .c{display:flex;flex-direction:column;align-items:center;gap:4px}
  .t{width:36px;height:42px;filter:grayscale(1)}
  .p{width:92px;height:107px;background:#f6ecd4;border-radius:10px}
  .pup .p-fig,.pup *{animation:none!important}
  </style>
  <h3>Fichas del tablero (36 px, en gris): A–T</h3>
  <div class="grid">${tokens.map((u, i) => `<div class="c"><div class="t">${puppetSVG(UNITS[u].id, UNITS[u].faction)}</div><span>${letter(i)}</span></div>`).join('')}</div>
  <h3>Retratos: 1–20</h3>
  <div class="grid">${portraits.map((u, i) => `<div class="c"><div class="p">${puppetSVG(UNITS[u].id, UNITS[u].faction, { lod: 1 })}</div><span>${i + 1}</span></div>`).join('')}</div>`,
);
writeFileSync(keyFile, JSON.stringify({ seed: Number(seedArg), key, tokens: tokens.map((u) => UNITS[u].id), portraits: portraits.map((u) => UNITS[u].id) }, null, 2));
console.log(out, keyFile);
