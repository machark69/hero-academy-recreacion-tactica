import { applyAction, newGame, unitById, unitDef } from '../src/engine';
import type { Action, GameState, PlayerId, UnitState } from '../src/engine';

/** Estado limpio en "Vado de Ámbar": sin unidades ni manos, turno 3, J1 con 5 acciones. */
export function blank(f0 = 'alba', f1 = 'alba', mapId = 'vado'): GameState {
  const s = newGame({ factions: [f0, f1], mapId, seed: 1, first: 0, firstTurnAp: 5 });
  s.players[0].hand = [];
  s.players[1].hand = [];
  s.turn = 3;
  s.ap = 5;
  s.current = 0;
  return s;
}

export function place(s: GameState, def: string, owner: PlayerId, x: number, y: number, over: Partial<UnitState> = {}): UnitState {
  const d = unitDef(def);
  const u: UnitState = {
    id: s.nextId++, def, owner, x, y, hp: d.hp, maxHp: d.hp, ko: false, koTurn: 0,
    items: [], scroll: 0, shell: false, weak: false, poison: 0, poisonDmg: 0, ...over,
  };
  s.units.push(u);
  return u;
}

export function act(s: GameState, a: Action) {
  return applyAction(s, a);
}

export function U(s: GameState, id: number): UnitState {
  const u = unitById(s, id);
  if (!u) throw new Error(`no unit ${id}`);
  return u;
}

export function crystal(s: GameState, x: number, y: number) {
  const c = s.crystals.find((k) => k.x === x && k.y === y);
  if (!c) throw new Error(`no crystal at ${x},${y}`);
  return c;
}
