import { cellAt, H, isUnitTile, itemDef, MAX_RES, TILE_ARMOR, TILE_ASSAULT, TILE_POWER, TILE_WARD, unitDef, W } from './data';
import { nextRandom } from './rng';
import type { CrystalState, DmgType, GameState, PlayerId, Pos, UnitState } from './types';

export const inBounds = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < W && y < H;
export const dist = (a: Pos, b: Pos): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const other = (p: PlayerId): PlayerId => (p === 0 ? 1 : 0);
export const DIRS: Pos[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

/** Copia profunda y rápida del estado (sin JSON). */
export function cloneState(s: GameState): GameState {
  return {
    ...s,
    players: [
      { faction: s.players[0].faction, hand: s.players[0].hand.slice(), bag: s.players[0].bag.slice() },
      { faction: s.players[1].faction, hand: s.players[1].hand.slice(), bag: s.players[1].bag.slice() },
    ],
    units: s.units.map((u) => ({ ...u, items: u.items.slice() })),
    crystals: s.crystals.map((c) => ({ ...c })),
    stats: {
      kos: [s.stats.kos[0], s.stats.kos[1]],
      crystalDmg: [s.stats.crystalDmg[0], s.stats.crystalDmg[1]],
      damage: [s.stats.damage[0], s.stats.damage[1]],
      healing: [s.stats.healing[0], s.stats.healing[1]],
      actions: [s.stats.actions[0], s.stats.actions[1]],
    },
  };
}

export function random(s: GameState): number {
  const [v, n] = nextRandom(s.rng);
  s.rng = n;
  return v;
}

export function unitAt(s: GameState, x: number, y: number): UnitState | undefined {
  for (const u of s.units) if (u.x === x && u.y === y) return u;
  return undefined;
}

export function crystalAt(s: GameState, x: number, y: number): CrystalState | undefined {
  for (const c of s.crystals) if (c.x === x && c.y === y) return c;
  return undefined;
}

export function unitById(s: GameState, id: number): UnitState | undefined {
  for (const u of s.units) if (u.id === id) return u;
  return undefined;
}

/** ¿Hay algo (unidad, cadáver o cristal, aunque esté roto) en la casilla? */
export function occupied(s: GameState, x: number, y: number): boolean {
  return unitAt(s, x, y) !== undefined || crystalAt(s, x, y) !== undefined;
}


// ───────────── Estadísticas derivadas ─────────────

export function itemSum(u: UnitState, key: 'physRes' | 'magRes' | 'powerPct' | 'move' | 'regen'): number {
  let t = 0;
  for (const id of u.items) t += itemDef(id)[key] ?? 0;
  return t;
}

/** Poder efectivo: la casilla de Fuerza suma +100 antes de los porcentajes, como en el original. */
export function effPower(s: GameState, u: UnitState): number {
  const tile = cellAt(s.mapId, u.x, u.y).kind === 'power' ? TILE_POWER : 0;
  const { power, passive } = unitDef(u.def);
  const fallen = passive.corpsePower ? Math.min(3, s.units.filter((v) => v.ko).length) * passive.corpsePower : 0;
  return (power + tile) * (1 + itemSum(u, 'powerPct') + fallen);
}

/** ¿Es (x, y) una casilla de despliegue del rival de `p`? Las unidades de `p` no pueden entrar en ella. */
export function isEnemyDeploy(s: GameState, p: PlayerId, x: number, y: number): boolean {
  const c = cellAt(s.mapId, x, y);
  return c.kind === 'deploy' && c.owner !== p;
}

/** Bonificación de asedio de `p`: +300 contra cristales por cada unidad suya en pie sobre una casilla de Asedio. */
export function assaultBonus(s: GameState, p: PlayerId): number {
  let n = 0;
  for (const u of s.units) if (u.owner === p && !u.ko && cellAt(s.mapId, u.x, u.y).kind === 'assault') n++;
  return n * TILE_ASSAULT;
}

/** Redondeo de daño y curación inmune al error de coma flotante (122,4999… cuenta como 122,5 → 123). */
export function roundAmount(x: number): number {
  return Math.round(Math.round(x * 1e6) / 1e6);
}

export function effRes(s: GameState, u: UnitState, type: DmgType): number {
  const d = unitDef(u.def);
  const kind = cellAt(s.mapId, u.x, u.y).kind;
  let r = type === 'phys' ? d.physRes + itemSum(u, 'physRes') : d.magRes + itemSum(u, 'magRes');
  if (type === 'phys' && kind === 'armor') r += TILE_ARMOR;
  if (type === 'mag' && kind === 'ward') r += TILE_WARD;
  return Math.min(MAX_RES, Math.max(0, r));
}

export function effMove(u: UnitState): number {
  return unitDef(u.def).move + itemSum(u, 'move');
}

export function regenOf(u: UnitState): number {
  return (unitDef(u.def).passive.regen ?? 0) + itemSum(u, 'regen');
}

export function hasSlot(u: UnitState, slot: string): boolean {
  return u.items.some((id) => itemDef(id).slot === slot);
}

/** Unidades que le quedan a un jugador: en pie en el tablero, en la mano y en la bolsa (las noqueadas no cuentan). */
export function unitsRemaining(s: GameState, p: PlayerId): number {
  let n = 0;
  for (const u of s.units) if (u.owner === p && !u.ko) n++;
  for (const t of s.players[p].hand) if (isUnitTile(t)) n++;
  for (const t of s.players[p].bag) if (isUnitTile(t)) n++;
  return n;
}

export function crystalsRemaining(s: GameState, p: PlayerId): number {
  let n = 0;
  for (const c of s.crystals) if (c.owner === p && c.hp > 0) n++;
  return n;
}
