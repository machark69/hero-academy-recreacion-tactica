// Prueba de siluetas: las 20 fichas de tablero a 36 px y en gris, barajadas y con una letra;
// debajo, los 20 retratos grandes en color y con un número. Quien no conoce el juego las empareja.
// Uso: npx tsx scripts/audit/siluetas.ts <salida.html> <clave.json> [semilla]
import { writeFileSync } from 'node:fs';
import { UNITS } from '../../src/engine/index';
import { cell, LOSA_CSS } from './losa';

const [out = 'siluetas.html', keyFile = 'siluetas.json', seedArg = '20'] = process.argv.slice(2);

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
  `<!doctype html><meta charset="utf-8"><style>${LOSA_CSS}
  body{margin:0;padding:18px 22px;width:1040px;background:#8a94a3;font:700 15px system-ui;color:#1c2330}
  h3{margin:0 0 10px;font-size:16px}
  .grid{display:grid;grid-template-columns:repeat(10,1fr);gap:10px 8px;margin-bottom:22px}
  .grid>div{display:flex;flex-direction:column;align-items:center;gap:4px;padding-top:18px}
  .pup .p-fig,.pup *{animation:none!important}
  </style>
  <h3>Fichas del tablero (36 px, en gris): A–T</h3>
  <div class="grid">${tokens.map((u, i) => `<div>${cell(UNITS[u], 41, 0, { cls: 'gray' })}<span>${letter(i)}</span></div>`).join('')}</div>
  <h3>Retratos: 1–20</h3>
  <div class="grid">${portraits.map((u, i) => `<div>${cell(UNITS[u], 88, 1)}<span>${i + 1}</span></div>`).join('')}</div>`,
);
writeFileSync(keyFile, JSON.stringify({ seed: Number(seedArg), key, tokens: tokens.map((u) => UNITS[u].id), portraits: portraits.map((u) => UNITS[u].id) }, null, 2));
console.log(out, keyFile);
