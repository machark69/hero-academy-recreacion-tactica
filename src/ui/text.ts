// Textos y bloques de información reutilizables (panel de info, reglas, enciclopedia).
import {
  cellAt, effMove, effPower, effRes, factionDef, itemDef, unitDef, TILE_ASSAULT,
} from '../engine';
import type { GameState, ItemDef, UnitDef, UnitState } from '../engine';
import { crystalSVG, itemSVG, portraitSVG, ROLE_NAMES, TEAM_NAMES, TILE_INFO, tileIcon } from './art';
import { abilityLines, itemFacts, itemTarget } from './cast';
import { h, pct, tk } from './dom';

export const DMG_NAME = { phys: 'físico', mag: 'mágico' } as const;

const SLOT_NAME = { armor: 'armadura', weapon: 'arma', ward: 'talismán', boots: 'calzado', charm: 'amuleto' } as const;

export function itemKindName(it: ItemDef): string {
  switch (it.kind) {
    case 'equip':
      return `Equipo: ${SLOT_NAME[it.slot!]}`;
    case 'potion':
      return 'Poción';
    case 'aoe':
      return 'Hechizo de área';
    case 'scroll':
      return 'Potenciador';
    case 'shell':
      return 'Protección';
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

function rangeText(d: UnitDef): string {
  return d.attack.quake ? '1 (área)' : d.minRange ? `${d.minRange}–${d.range}` : String(d.range);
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
    tags.append(h('span', { class: 'bad' }, expiresNow ? 'Caída: desaparece al acabar el turno' : 'Caída: se puede revivir o pisotear'));
  }
  return tags;
}

/** La habilidad en frases cortas: un título y una línea por frase. */
export function abilityBlock(d: UnitDef): HTMLElement {
  const a = abilityLines(d.ability);
  return h('div', { class: 'ability' }, a.title ? h('b', null, a.title) : null, ...a.lines.map((l) => h('p', null, l)));
}

/** Los efectos de un objeto, una línea por cifra. */
export function itemBlock(it: ItemDef): HTMLElement {
  return h('div', { class: 'ability' }, h('b', null, itemKindName(it)), ...itemFacts(it).map((l) => h('p', null, l)), h('p', null, itemTarget(it)));
}

/** Cabecera de una unidad: retrato, nombre y una línea. */
export function unitHeader(d: UnitDef, team: 0 | 1 | null, sub: string | HTMLElement): HTMLElement {
  return h('div', { class: 'ihead' }, tk(portraitSVG(d.id, team)), h('div', { class: 't' }, h('b', null, d.name), h('small', null, sub)));
}

export function itemHeader(it: ItemDef, sub: string): HTMLElement {
  return h('div', { class: 'ihead' }, tk(itemSVG(it.id), 'tk item'), h('div', { class: 't' }, h('b', null, it.name), h('small', null, sub)));
}

export function crystalHeader(team: 0 | 1, hp: number, maxHp: number): HTMLElement {
  return h(
    'div',
    { class: 'ihead' },
    tk(crystalSVG(team, hp / maxHp), 'tk cryst'),
    h('div', { class: 't' }, h('b', null, `Cristal ${TEAM_NAMES[team].toLowerCase()}`), h('small', null, hp > 0 ? 'Rompe los dos del rival.' : 'Ya está roto.'), h('span', { class: 'sr' }, `Vida ${hp} de ${maxHp}`)),
  );
}

export function factionLine(d: UnitDef): string {
  return `${factionDef(d.faction).name} · ${ROLE_NAMES[d.role]}`;
}

export function tileBlock(kind: Exclude<ReturnType<typeof cellAt>['kind'], 'plain'>, team: 0 | 1 | null): HTMLElement {
  const info = TILE_INFO[kind];
  return h(
    'div',
    { class: 'ihead tilehead' },
    h('span', { class: `tk tileicon t-${kind}`, html: tileIcon(kind, team) }),
    h('div', { class: 't' }, h('b', null, info.name), h('small', null, info.desc)),
  );
}

export const ASSAULT_TEXT = `+${TILE_ASSAULT} de daño contra cristales.`;

export function unitDefOf(id: string): UnitDef {
  return unitDef(id);
}
