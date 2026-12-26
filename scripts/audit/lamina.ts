// Lámina de personajes: todas las figuras en sus seis estados, y las fichas a 36 px en gris (prueba de siluetas).
// Uso: npx tsx scripts/audit/lamina.ts <salida.html> [facción]
import { readFileSync, writeFileSync } from 'node:fs';
import { FACTIONS, UNITS } from '../../src/engine/index';
import { puppetSVG } from '../../src/ui/puppets';

const out = process.argv[2] ?? 'lamina.html';
const only = process.argv[3];
const css = readFileSync(new URL('../../src/ui/puppets.css', import.meta.url), 'utf8');
const states = ['', 'st-ready', 'st-attack', 'st-hurt', 'st-ko', 'st-cheer'];
const list = UNITS.filter((u) => !only || u.faction === only);

const row = (u: (typeof UNITS)[number]) => {
  const { id, faction: f } = u;
  return (
    `<div class="row"><b>${u.name}</b>` +
    states.map((s) => `<div class="c ${s}">${puppetSVG(id, f, { lod: 1 })}</div>`).join('') +
    `<div class="c bust">${puppetSVG(id, f, { lod: 1, bust: true })}</div>` +
    `<div class="c s36">${puppetSVG(id, f)}</div>` +
    `<div class="c s36 gray">${puppetSVG(id, f)}</div>` +
    `<div class="c s36 flip">${puppetSVG(id, f)}</div></div>`
  );
};

writeFileSync(
  out,
  `<!doctype html><meta charset="utf-8"><style>${css}
  body{margin:0;padding:16px;background:#e9d9b8;font:700 13px system-ui;color:#2b1a3d}
  .row{display:flex;align-items:flex-end;gap:10px;margin-bottom:6px}
  .row b{width:120px}
  .c{width:120px;height:139px;background:#f6ecd4;border-radius:10px}
  .c.bust{height:120px}
  .c.s36{width:36px;height:42px;background:#cdbb95}
  .c.gray{filter:grayscale(1)}
  .c.flip svg{transform:scaleX(-1)}
  .st-cheer .pup .p-fig{animation:none}
  </style><h3>${only ?? FACTIONS.map((f) => f.name).join(' · ')}</h3>${list.map(row).join('')}`,
);
console.log(out, list.length);
