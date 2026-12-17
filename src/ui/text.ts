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
      return 'Sobre un aliado vivo: su próximo ataque se multiplica.';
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
  const range = d.attack.quake ? '1 (área)' : d.minRange ? `${d.minRange}–${d.range}` : String(d.range);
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

export function quickLine(d: UnitDef, s?: GameState, u?: UnitState): string {
  const power = s && u ? effPower(s, u) : d.power;
  const hp = u ? `${u.hp}/${u.maxHp}` : `${d.hp}`;
  return `Vida ${hp} · Poder ${power} · Mov ${u ? effMove(u) : d.move} · Alc ${d.range}`;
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

export function unitHeader(d: UnitDef, team: 0 | 1 | null, sub: string): HTMLElement {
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
    { class: 'ihead' },
    h('span', { class: 'tileicon', style: { background: `${info.color}22`, boxShadow: `inset 0 0 0 2px ${info.color}88`, borderRadius: '10px', width: '46px', height: '46px', padding: '8px', flex: 'none' }, html: tileIcon(kind, team) }),
    h('div', { class: 't' }, h('b', null, `Casilla de ${info.name}`), h('small', null, info.desc)),
  );
}

export const ASSAULT_TEXT = `+${TILE_ASSAULT} de daño contra cristales.`;

export function unitDefOf(id: string): UnitDef {
  return unitDef(id);
}
