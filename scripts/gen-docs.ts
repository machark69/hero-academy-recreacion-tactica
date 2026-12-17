// Genera docs/FACTIONS.md a partir de los datos del juego (fuente única de verdad).
import { writeFileSync } from 'node:fs';
import { FACTIONS, MAPS, itemDef, unitDef, CRYSTAL_HP, EROSION_STEP, EROSION_TURN } from '../src/engine';
import type { ItemDef, UnitDef } from '../src/engine';

const ROLE = { tank: 'Tanque', ranged: 'Tirador', healer: 'Sanador', mage: 'Mago', elite: 'Élite' } as const;
const DMG = { phys: 'físico', mag: 'mágico' } as const;
const pct = (v: number) => `${Math.round(v * 100)} %`;
const SLOT = { armor: 'armadura', weapon: 'arma', ward: 'talismán', boots: 'calzado', charm: 'amuleto' } as const;
const KIND = { equip: 'equipo', potion: 'poción', aoe: 'área 3×3', scroll: 'potenciador', shell: 'protección' } as const;

function unitRow(d: UnitDef): string {
  const range = d.attack.quake ? '1 (área)' : d.minRange ? `${d.minRange}–${d.range}` : String(d.range);
  return `| ${d.name} | ${ROLE[d.role]} | ${d.count} | ${d.hp} | ${d.power} ${DMG[d.dmg]} | ${pct(d.physRes)} / ${pct(d.magRes)} | ${d.move} | ${range} | ${d.ability} |`;
}

function itemRow(it: ItemDef): string {
  return `| ${it.name} | ${it.kind === 'equip' ? `equipo (${SLOT[it.slot!]})` : KIND[it.kind]} | ${it.count} | ${it.desc} |`;
}

const lines: string[] = [];
lines.push('# Facciones, unidades, objetos y mapas de Cristalia');
lines.push('');
lines.push('> Generado automáticamente con `npm run docs` a partir de `src/engine/data`. No editar a mano.');
lines.push('');
lines.push(`Cristales: ${CRYSTAL_HP} de vida cada uno (2 por jugador). Erosión desde el turno ${EROSION_TURN}: ${EROSION_STEP} × ronda.`);
lines.push('');
for (const f of FACTIONS) {
  const total = f.units.reduce((t, u) => t + unitDef(u).count, 0) + f.items.reduce((t, i) => t + itemDef(i).count, 0);
  const nUnits = f.units.reduce((t, u) => t + unitDef(u).count, 0);
  lines.push(`## ${f.name}`);
  lines.push('');
  lines.push(`*«${f.motto}»* — ${f.style}. Bolsa de **${total} fichas** (${nUnits} unidades, ${total - nUnits} objetos).`);
  lines.push('');
  lines.push('| Unidad | Rol | Nº | Vida | Poder | Res. fís / mág | Mov | Alcance | Habilidad |');
  lines.push('|---|---|---|---|---|---|---|---|---|');
  for (const u of f.units) lines.push(unitRow(unitDef(u)));
  lines.push('');
  lines.push('| Objeto | Tipo | Nº | Efecto |');
  lines.push('|---|---|---|---|');
  for (const i of f.items) lines.push(itemRow(itemDef(i)));
  lines.push('');
}
lines.push('## Mapas');
lines.push('');
lines.push('Leyenda: `D`/`d` despliegue J1/J2 · `C`/`c` cristal J1/J2 · `F` fuerza · `B` bastión · `E` égida · `S` asedio · `.` normal.');
lines.push('');
for (const m of MAPS) {
  lines.push(`### ${m.name}`);
  lines.push('');
  lines.push(m.desc);
  lines.push('');
  lines.push('```');
  for (const r of m.rows) lines.push(r.split('').join(' '));
  lines.push('```');
  lines.push('');
}
writeFileSync('docs/FACTIONS.md', lines.join('\n'));
console.log('docs/FACTIONS.md generado');
