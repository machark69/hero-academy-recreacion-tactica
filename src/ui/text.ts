// Textos y bloques de información reutilizables (panel de info, reglas, enciclopedia).
import {
  cellAt, effMove, effPower, effRes, factionDef, itemDef, unitDef, TILE_ASSAULT,
} from '../engine';
import type { GameState, ItemDef, UnitDef, UnitState } from '../engine';
import { crystalSVG, itemSVG, ROLE_NAMES, TEAM_COLORS, TILE_INFO, tileIcon, unitSVG } from './art';
import { h, pct, tk } from './dom';

export const DMG_NAME = { phys: 'físico', mag: 'mágico' } as const;

const SLOT_NAME = { armor: 'armadura', weapon: 'arma', ward: 'talismán', boots: 'calzado', charm: 'amuleto' } as const;

export function itemKindName(it: ItemDef): string {
  switch (it.kind) {
    case 'equip':
      return `Equipo · ${SLOT_NAME[it.slot!]}`;
    case 'potion':
      return 'Poción';
    case 'aoe':
      return 'Hechizo de área 3×3';
    case 'scroll':
      return 'Potenciador';
    case 'shell':
      return 'Protección';
  }
}

export function itemTargetText(it: ItemDef): string {
  switch (it.kind) {
    case 'equip':
      return 'Se equipa en una unidad aliada viva (una de cada tipo, permanente hasta caer KO).';
    case 'potion':
      return 'Sobre un aliado herido o noqueado.';
    case 'aoe':
      return 'En cualquier casilla con algún enemigo, cristal rival o cadáver enemigo en el área.';
    case 'scroll':
      return 'Sobre un aliado vivo: su próximo ataque o curación se multiplica.';
    case 'shell':
      return 'Sobre un aliado vivo: el próximo daño que reciba se reduce a la mitad.';
  }
}

function stat(label: string, value: string | number, up = false): HTMLElement {
  return h('div', null, label, h('b', { class: up ? 'up' : '' }, String(value)));
}

export function unitStatsGrid(d: UnitDef, s?: GameState, u?: UnitState): HTMLElement {
  const power = s && u ? effPower(s, u) : d.power;
  const pr = s && u ? effRes(s, u, 'phys') : d.physRes;
  const mr = s && u ? effRes(s, u, 'mag') : d.magRes;
  const mv = u ? effMove(u) : d.move;
  const range = rangeText(d);
  return h(
    'div',
    { class: 'stats' },
    stat('Vida', u ? `${u.hp}/${u.maxHp}` : d.hp, !!u && u.maxHp > d.hp),
    stat(`Poder (${DMG_NAME[d.dmg]})`, power, power > d.power),
    stat('Movimiento', mv, mv > d.move),
    stat('Alcance', range),
    stat('Res. física', pct(pr), pr > d.physRes),
    stat('Res. mágica', pct(mr), mr > d.magRes),
  );
}

/** Iconos mínimos de las estadísticas rápidas (vida, poder, movimiento, alcance). */
const QI = {
  hp: '<svg viewBox="0 0 16 16"><path d="M8 14.2 2.4 8.7a3.4 3.4 0 0 1 5.6-4.4 3.4 3.4 0 0 1 5.6 4.4Z" fill="#ff7d8c"/></svg>',
  pow: '<svg viewBox="0 0 16 16"><path d="M3.2 12.8 12.6 3.4M9.6 3h3.4v3.4M2.6 9.6l3.8 3.8" fill="none" stroke="#ffd25a" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  mov: '<svg viewBox="0 0 16 16"><path d="M2.5 8h9.5M8.6 4.2 12.4 8l-3.8 3.8" fill="none" stroke="#9fd8ff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  rng: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="5.6" fill="none" stroke="#c7b6ff" stroke-width="1.9"/><circle cx="8" cy="8" r="2" fill="#c7b6ff"/></svg>',
} as const;

function rangeText(d: UnitDef): string {
  return d.attack.quake ? '1 (área)' : d.minRange ? `${d.minRange}–${d.range}` : String(d.range);
}

/** Línea compacta de estadísticas con iconos; el lector de pantalla oye las etiquetas completas. */
export function quickLine(d: UnitDef, s?: GameState, u?: UnitState): HTMLElement {
  const power = s && u ? effPower(s, u) : d.power;
  const mv = u ? effMove(u) : d.move;
  const chip = (label: string, icon: string, value: string | number, up = false) =>
    h('span', { class: `qs${up ? ' up' : ''}`, title: label }, h('span', { class: 'qi', 'aria-hidden': 'true', html: icon }), h('span', { class: 'sr' }, `${label}: `), String(value));
  return h(
    'span',
    { class: 'qstats' },
    chip('Vida', QI.hp, u ? `${u.hp}/${u.maxHp}` : d.hp, !!u && u.maxHp > d.hp),
    chip('Poder', QI.pow, power, power > d.power),
    chip('Movimiento', QI.mov, mv, mv > d.move),
    chip('Alcance', QI.rng, d.attack.quake ? '1' : d.minRange ? `${d.minRange}–${d.range}` : d.range),
  );
}

export function unitTags(s: GameState, u: UnitState): HTMLElement {
  const tags = h('div', { class: 'tags' });
  for (const it of u.items) tags.append(h('span', { class: 'good' }, itemDef(it).name));
  if (u.scroll > 0) tags.append(h('span', { class: 'good' }, `Pergamino ×${u.scroll}`));
  if (u.shell) tags.append(h('span', { class: 'good' }, 'Concha'));
  if (u.weak) tags.append(h('span', { class: 'bad' }, 'Debilitado'));
  if (u.poison > 0) tags.append(h('span', { class: 'bad' }, `Veneno ${u.poisonDmg} × ${u.poison}`));
  const cell = cellAt(s.mapId, u.x, u.y);
  if (cell.kind !== 'plain' && cell.kind !== 'deploy') tags.append(h('span', null, `Casilla: ${TILE_INFO[cell.kind].name}`));
  if (u.ko) {
    const expiresNow = u.owner === s.current && u.koTurn < s.turn;
    tags.append(h('span', { class: 'bad' }, expiresNow ? 'KO · desaparece al acabar este turno' : 'KO · se puede revivir o pisotear'));
  }
  return tags;
}

export function abilityBlock(d: UnitDef): HTMLElement {
  return h('div', { class: 'ability', html: `<em>Habilidad.</em> ${d.ability}` });
}

export function unitHeader(d: UnitDef, team: 0 | 1 | null, sub: string | HTMLElement): HTMLElement {
  return h('div', { class: 'ihead' }, tk(unitSVG(d.id, team)), h('div', { class: 't' }, h('b', null, d.name), h('small', null, sub)));
}

export function itemHeader(it: ItemDef, sub: string): HTMLElement {
  return h('div', { class: 'ihead' }, tk(itemSVG(it.id)), h('div', { class: 't' }, h('b', null, it.name), h('small', null, sub)));
}

export function crystalHeader(team: 0 | 1, hp: number, maxHp: number, name: string): HTMLElement {
  return h('div', { class: 'ihead' }, tk(crystalSVG(team, hp / maxHp)), h('div', { class: 't' }, h('b', { style: { color: TEAM_COLORS[team] } }, `Cristal ${name}`), h('small', null, `Vida ${hp}/${maxHp}`)));
}

export function factionLine(d: UnitDef): string {
  return `${factionDef(d.faction).name} · ${ROLE_NAMES[d.role]}`;
}

export function tileBlock(kind: Exclude<ReturnType<typeof cellAt>['kind'], 'plain'>, team: 0 | 1 | null): HTMLElement {
  const info = TILE_INFO[kind];
  return h(
    'div',
    { class: 'ihead tilehead' },
    h('span', { class: 'tileicon', style: { background: `${info.color}22`, boxShadow: `inset 0 0 0 2px ${info.color}88`, borderRadius: '10px', width: '46px', height: '46px', padding: '8px', flex: 'none' }, html: tileIcon(kind, team) }),
    h('div', { class: 't' }, h('b', null, `Casilla de ${info.name}`), h('small', null, info.desc)),
  );
}

export const ASSAULT_TEXT = `+${TILE_ASSAULT} de daño contra cristales.`;

export function unitDefOf(id: string): UnitDef {
  return unitDef(id);
}
