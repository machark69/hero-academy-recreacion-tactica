// Lámina de personajes sobre losa y con peana: a 230, 72 y 44 px, en gris y en negro; retratos; y los seis estados.
// Uso: npx tsx scripts/audit/lamina.ts <salida.html> [facción]
import { writeFileSync } from 'node:fs';
import { FACTIONS, UNITS } from '../../src/engine/index';
import { portraitSVG } from '../../src/ui/art';
import { cell, LOSA_CSS, type Unit } from './losa';

const out = process.argv[2] ?? 'lamina.html';
const only = process.argv[3];
const states = ['', 'st-ready', 'st-attack', 'st-hurt', 'st-ko', 'st-cheer'];
const list = UNITS.filter((u) => !only || u.faction === only);

const row = (label: string, html: string) => `<b>${label}</b><div class="row">${html}</div>`;
const all = (fn: (u: Unit) => string) => list.map(fn).join('');
const face = (u: Unit, px: number, team: 0 | 1 | null) => `<div style="width:${px}px;height:${px}px">${portraitSVG(u.id, team, true)}</div>`;

writeFileSync(
  out,
  `<!doctype html><meta charset="utf-8"><style>${LOSA_CSS}
  body{margin:0;padding:16px;background:#8a94a3;font:700 13px system-ui;color:#1c2330;width:max-content}
  .row{display:flex;flex-wrap:wrap;gap:10px;margin:52px 0 18px;max-width:${list.length > 5 ? 1500 : 1240}px;align-items:end}
  .black .ped{display:none}
  .black .fg{filter:brightness(0)}
  </style>
  <h3>${only ? FACTIONS.find((f) => f.id === only)!.name : FACTIONS.map((f) => f.name).join(' · ')}</h3>
  ${row('230 px', all((u) => cell(u, 230)))}
  ${row('72 px', all((u) => cell(u, 72) + cell(u, 72, { team: 1 })))}
  ${row('44 px, en gris y en negro', all((u) => cell(u, 44) + cell(u, 44, { team: 1 }) + cell(u, 44, { cls: 'gray' }) + cell(u, 44, { cls: 'black' })))}
  ${row('Retratos', all((u) => face(u, 96, 0) + face(u, 96, 1)) + all((u) => face(u, 40, 0) + face(u, 40, 1)))}
  ${row('Estados (reposo, lista, ataca, recibe, KO, celebra)', all((u) => states.map((s) => cell(u, 190, { cls: s })).join('')))}`,
);
console.log(out, list.length);
