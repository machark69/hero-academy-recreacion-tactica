import { AP_PER_TURN, CRYSTAL_HP, factionBag, HAND_SIZE, isUnitTile, MIN_OPENING_UNITS, parseMap } from './data';
import { random } from './state';
import { drawTile } from './rules';
import type { GameState, PlayerId } from './types';

export interface NewGameOptions {
  factions: [string, string];
  mapId: string;
  seed: number;
  /** Jugador que empieza. */
  first: PlayerId;
  /** Acciones del primer turno del jugador inicial (regla de liga: 3). */
  firstTurnAp?: number;
}

export function newGame(o: NewGameOptions): GameState {
  const map = parseMap(o.mapId);
  const s: GameState = {
    version: 1,
    mapId: o.mapId,
    turn: 1,
    current: o.first,
    ap: Math.max(1, Math.min(AP_PER_TURN, o.firstTurnAp ?? 3)),
    firstTurnAp: Math.max(1, Math.min(AP_PER_TURN, o.firstTurnAp ?? 3)),
    players: [
      { faction: o.factions[0], hand: [], bag: factionBag(o.factions[0]) },
      { faction: o.factions[1], hand: [], bag: factionBag(o.factions[1]) },
    ],
    units: [],
    crystals: map.crystals.map((c, i) => ({ id: i + 1, owner: c.owner, x: c.x, y: c.y, hp: CRYSTAL_HP, maxHp: CRYSTAL_HP })),
    rng: o.seed | 0,
    nextId: 100,
    winner: null,
    winReason: null,
    refundUsed: false,
    repairUsed: false,
    stats: { kos: [0, 0], crystalDmg: [0, 0], damage: [0, 0], healing: [0, 0], actions: [0, 0] },
  };
  for (const p of [0, 1] as PlayerId[]) drawOpeningHand(s, p);
  return s;
}

/** Mano inicial de 6 con al menos MIN_OPENING_UNITS unidades (ayuda propia de Cristalia). */
export function drawOpeningHand(s: GameState, p: PlayerId): void {
  const pl = s.players[p];
  while (pl.hand.length < HAND_SIZE && drawTile(s, p) !== undefined);
  const countUnits = () => pl.hand.filter(isUnitTile).length;
  while (countUnits() < MIN_OPENING_UNITS && pl.bag.some(isUnitTile)) {
    const itemIdx = pl.hand.findIndex((t) => !isUnitTile(t));
    const item = pl.hand.splice(itemIdx, 1)[0];
    const unitIdxs = pl.bag.map((t, i) => (isUnitTile(t) ? i : -1)).filter((i) => i >= 0);
    const pick = unitIdxs[Math.floor(random(s) * unitIdxs.length)];
    pl.hand.push(pl.bag.splice(pick, 1)[0]);
    pl.bag.push(item);
  }
}
