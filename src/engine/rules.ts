import { area3, resolveAttack, resolveHeal, resolveItem, damageCrystal, damageUnit, healUnit, removeUnit, type Ctx } from './combat';
import { AP_PER_TURN, EROSION_STEP, EROSION_TURN, H, HAND_SIZE, isUnitTile, itemDef, parseMap, unitDef, W } from './data';
import { lineOfSight } from './los';
import {
  cloneState, crystalAt, crystalsRemaining, DIRS, dist, effMove, hasSlot, inBounds, isEnemyDeploy, other, random,
  regenOf, unitAt, unitById, unitsRemaining,
} from './state';
import type { Action, ActionResult, GameState, PlayerId, Pos, UnitState } from './types';

export interface MoveOption {
  x: number;
  y: number;
  stomp: boolean;
}

// ───────────── Opciones por unidad / ficha ─────────────

/**
 * Casillas a las que puede moverse una unidad: cualquier casilla a distancia ortogonal (Manhattan) no mayor que
 * su movimiento, saltando por encima de lo que haya en medio, como en el original. El destino debe estar libre o
 * tener un cadáver (pisotón). Nunca un cristal ni una casilla de despliegue enemiga. Los sanadores no pisotean
 * cadáveres propios: al tocarlos los reaniman.
 */
export function moveOptions(s: GameState, u: UnitState): MoveOption[] {
  if (u.ko || u.owner !== s.current) return [];
  const mv = effMove(u);
  const healer = !!unitDef(u.def).heal;
  const out: MoveOption[] = [];
  for (let y = Math.max(0, u.y - mv); y <= Math.min(H - 1, u.y + mv); y++) {
    for (let x = Math.max(0, u.x - mv); x <= Math.min(W - 1, u.x + mv); x++) {
      const r = Math.abs(x - u.x) + Math.abs(y - u.y);
      if (r < 1 || r > mv) continue;
      if (crystalAt(s, x, y) || isEnemyDeploy(s, u.owner, x, y)) continue;
      const v = unitAt(s, x, y);
      if (v && (!v.ko || (healer && v.owner === u.owner))) continue;
      out.push({ x, y, stomp: !!v });
    }
  }
  return out;
}

/**
 * Recorrido para animar un movimiento: el camino ortogonal más corto que no cruza enemigos en pie ni cristales;
 * si no existe, la unidad salta directamente (camino de dos puntos).
 */
export function movePath(s: GameState, u: UnitState, tx: number, ty: number): Pos[] {
  const r = Math.abs(tx - u.x) + Math.abs(ty - u.y);
  const start = u.y * W + u.x;
  const goal = ty * W + tx;
  const prev = new Int16Array(W * H).fill(-1);
  const depth = new Int8Array(W * H).fill(-1);
  depth[start] = 0;
  const queue = [start];
  for (let qi = 0; qi < queue.length; qi++) {
    const cur = queue[qi];
    if (cur === goal) break;
    if (depth[cur] >= r) continue;
    const cx = cur % W;
    const cy = (cur - cx) / W;
    for (const d of DIRS) {
      const nx = cx + d.x;
      const ny = cy + d.y;
      if (!inBounds(nx, ny)) continue;
      const ni = ny * W + nx;
      if (depth[ni] !== -1) continue;
      if (ni !== goal) {
        if (crystalAt(s, nx, ny)) continue;
        const v = unitAt(s, nx, ny);
        if (v && v.owner !== u.owner && !v.ko) continue;
      }
      depth[ni] = depth[cur] + 1;
      prev[ni] = cur;
      queue.push(ni);
    }
  }
  if (depth[goal] !== r) return [{ x: u.x, y: u.y }, { x: tx, y: ty }];
  const path: Pos[] = [];
  for (let p = goal; p !== start; p = prev[p]) path.push({ x: p % W, y: Math.floor(p / W) });
  path.push({ x: u.x, y: u.y });
  return path.reverse();
}

/** Alcance de ataque [mínimo, máximo] de una unidad. */
export function attackRange(u: UnitState): [number, number] {
  const d = unitDef(u.def);
  return d.attack.quake ? [1, 1] : [d.minRange ?? 1, d.range];
}

/**
 * Objetivos de ataque: enemigos en pie y cristales enemigos dentro del alcance y con línea de visión (salvo tiro
 * parabólico), más los cadáveres enemigos que yacen en una casilla de despliegue rival y están al lado: como no se
 * puede entrar en ella para pisotearlos, se destruyen atacándolos.
 */
export function attackOptions(s: GameState, u: UnitState): Pos[] {
  if (u.ko || u.owner !== s.current) return [];
  const [min, max] = attackRange(u);
  const indirect = !!unitDef(u.def).attack.indirect;
  const out: Pos[] = [];
  for (const v of s.units) {
    if (v.owner === u.owner) continue;
    const r = dist(u, v);
    if (v.ko) {
      if (r === 1 && min <= 1 && isEnemyDeploy(s, u.owner, v.x, v.y)) out.push({ x: v.x, y: v.y });
      continue;
    }
    if (r >= min && r <= max && (indirect || lineOfSight(s, u.owner, u, v))) out.push({ x: v.x, y: v.y });
  }
  for (const c of s.crystals) {
    if (c.owner === u.owner || c.hp <= 0) continue;
    const r = dist(u, c);
    if (r >= min && r <= max && (indirect || lineOfSight(s, u.owner, u, c))) out.push({ x: c.x, y: c.y });
  }
  return out;
}

export function healOptions(s: GameState, u: UnitState): Pos[] {
  const hp = unitDef(u.def).heal;
  if (!hp || u.ko || u.owner !== s.current) return [];
  const range = unitDef(u.def).range;
  const out: Pos[] = [];
  for (const v of s.units) {
    if (v.owner !== u.owner || v.id === u.id) continue;
    const r = dist(u, v);
    if (r < 1 || r > range) continue;
    if (v.ko || v.hp < v.maxHp) out.push({ x: v.x, y: v.y });
  }
  if (hp.crystalMult && !s.repairUsed) {
    for (const c of s.crystals) {
      if (c.owner !== u.owner || c.hp <= 0 || c.hp >= c.maxHp) continue;
      const r = dist(u, c);
      if (r >= 1 && r <= range) out.push({ x: c.x, y: c.y });
    }
  }
  return out;
}

/** Casillas de despliegue propias sin unidad en pie (un cadáver encima se pisotea al desplegar). */
export function deployOptions(s: GameState, p: PlayerId): Pos[] {
  return parseMap(s.mapId).deploy[p]
    .map((i) => ({ x: i % W, y: Math.floor(i / W) }))
    .filter((c) => {
      if (crystalAt(s, c.x, c.y)) return false;
      const v = unitAt(s, c.x, c.y);
      return !v || v.ko;
    });
}

export function itemOptions(s: GameState, p: PlayerId, itemId: string): Pos[] {
  const item = itemDef(itemId);
  const own = s.units.filter((u) => u.owner === p);
  switch (item.kind) {
    case 'equip':
      return own.filter((u) => !u.ko && !hasSlot(u, item.slot!)).map(pos);
    case 'potion':
      return own.filter((u) => u.ko || u.hp < u.maxHp).map(pos);
    case 'scroll':
      return own.filter((u) => !u.ko && u.scroll === 0).map(pos);
    case 'shell':
      return own.filter((u) => !u.ko && !u.shell).map(pos);
    case 'aoe': {
      const out: Pos[] = [];
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const useful = area3(x, y).some((c) => {
            const u = unitAt(s, c.x, c.y);
            if (u) return u.owner !== p || (!!item.aoe!.allyHeal && !u.ko && u.hp < u.maxHp);
            const cr = crystalAt(s, c.x, c.y);
            return !!cr && cr.owner !== p && cr.hp > 0;
          });
          if (useful) out.push({ x, y });
        }
      }
      return out;
    }
  }
}

const pos = (u: { x: number; y: number }): Pos => ({ x: u.x, y: u.y });

// ───────────── Acciones legales ─────────────

export function legalActions(s: GameState): Action[] {
  const out: Action[] = [];
  if (s.winner !== null) return out;
  out.push({ type: 'end' });
  if (s.ap <= 0) return out;
  const p = s.current;
  const hand = s.players[p].hand;
  const seen = new Set<string>();
  hand.forEach((tile, i) => {
    if (seen.has(tile)) return;
    seen.add(tile);
    const targets = isUnitTile(tile) ? deployOptions(s, p) : itemOptions(s, p, tile);
    const type = isUnitTile(tile) ? 'deploy' : 'item';
    for (const t of targets) out.push({ type, hand: i, x: t.x, y: t.y });
    out.push({ type: 'discard', hand: i });
  });
  for (const u of s.units) {
    if (u.owner !== p || u.ko) continue;
    for (const m of moveOptions(s, u)) out.push({ type: 'move', unit: u.id, x: m.x, y: m.y });
    for (const t of attackOptions(s, u)) out.push({ type: 'attack', unit: u.id, x: t.x, y: t.y });
    for (const t of healOptions(s, u)) out.push({ type: 'heal', unit: u.id, x: t.x, y: t.y });
  }
  return out;
}

const has = (list: Pos[], x: number, y: number): boolean => list.some((p) => p.x === x && p.y === y);
const int = (n: unknown): boolean => Number.isInteger(n);

export function isLegal(s: GameState, a: Action): boolean {
  if (s.winner !== null || !a || typeof a !== 'object') return false;
  if (a.type === 'end') return true;
  if (s.ap <= 0) return false;
  const p = s.current;
  const hand = s.players[p].hand;
  if ('hand' in a && !(int(a.hand) && a.hand >= 0 && a.hand < hand.length)) return false;
  if ('x' in a && !(int(a.x) && int(a.y))) return false;
  switch (a.type) {
    case 'discard':
      return true;
    case 'deploy':
      return isUnitTile(hand[a.hand]) && has(deployOptions(s, p), a.x, a.y);
    case 'item':
      return !isUnitTile(hand[a.hand]) && has(itemOptions(s, p, hand[a.hand]), a.x, a.y);
    case 'move':
    case 'attack':
    case 'heal':
      break;
    default:
      return false;
  }
  const u = unitById(s, a.unit);
  if (!u || u.owner !== p || u.ko) return false;
  if (a.type === 'move') return moveOptions(s, u).some((m) => m.x === a.x && m.y === a.y);
  if (a.type === 'attack') return has(attackOptions(s, u), a.x, a.y);
  return has(healOptions(s, u), a.x, a.y);
}

// ───────────── Aplicar acciones ─────────────

/** Aplica una acción. `check = false` omite la validación (la IA solo genera acciones legales). */
export function applyAction(state: GameState, a: Action, check = true): ActionResult {
  if (check && !isLegal(state, a)) throw new Error(`Acción ilegal: ${JSON.stringify(a)}`);
  if (a.type === 'end') return endTurn(state);
  const s = cloneState(state);
  const ctx: Ctx = { s, ev: [] };
  const p = s.current;
  const hand = s.players[p].hand;
  switch (a.type) {
    case 'deploy': {
      const def = hand.splice(a.hand, 1)[0];
      const d = unitDef(def);
      // Un cadáver sobre la casilla de despliegue se pisotea automáticamente.
      const corpse = unitAt(s, a.x, a.y);
      if (corpse) removeUnit(ctx, corpse, 'stomp');
      const u: UnitState = {
        id: s.nextId++, def, owner: p, x: a.x, y: a.y, hp: d.hp, maxHp: d.hp, ko: false, koTurn: 0,
        items: [], scroll: 0, shell: false, weak: false, poison: 0, poisonDmg: 0,
      };
      s.units.push(u);
      ctx.ev.push({ t: 'deploy', unit: u.id, def, owner: p, x: a.x, y: a.y });
      break;
    }
    case 'move': {
      const u = unitById(s, a.unit)!;
      const victim = unitAt(s, a.x, a.y);
      ctx.ev.push({ t: 'move', unit: u.id, path: movePath(s, u, a.x, a.y) });
      if (victim) {
        ctx.ev.push({ t: 'stomp', unit: u.id, victim: victim.id, x: a.x, y: a.y });
        removeUnit(ctx, victim, 'stomp');
        const st = unitDef(u.def).passive.stomp;
        u.x = a.x;
        u.y = a.y;
        if (st && victim.owner !== u.owner) {
          u.maxHp += st.maxHp;
          healUnit(ctx, u, st.heal);
        }
      } else {
        u.x = a.x;
        u.y = a.y;
      }
      break;
    }
    case 'attack':
      resolveAttack(ctx, unitById(s, a.unit)!, a.x, a.y);
      break;
    case 'heal':
      resolveHeal(ctx, unitById(s, a.unit)!, a.x, a.y);
      break;
    case 'item': {
      const tile = hand.splice(a.hand, 1)[0];
      resolveItem(ctx, p, itemDef(tile), a.x, a.y);
      break;
    }
    case 'discard': {
      const tile = hand.splice(a.hand, 1)[0];
      s.players[p].bag.push(tile);
      ctx.ev.push({ t: 'discard', player: p, tile });
      break;
    }
  }
  s.ap -= 1;
  s.stats.actions[p]++;
  checkWinner(ctx, p);
  return { state: s, events: ctx.ev };
}

/** Daño de erosión que sufren los cristales del jugador que empieza el turno `turn`. */
export function erosionAt(turn: number): number {
  if (turn < EROSION_TURN) return 0;
  return EROSION_STEP * (Math.floor((turn - EROSION_TURN) / 2) + 1);
}

export function drawTile(s: GameState, p: PlayerId): string | undefined {
  const bag = s.players[p].bag;
  if (bag.length === 0) return undefined;
  const i = Math.floor(random(s) * bag.length);
  const tile = bag.splice(i, 1)[0];
  s.players[p].hand.push(tile);
  return tile;
}

export function refillHand(ctx: Ctx, p: PlayerId): void {
  let n = 0;
  while (ctx.s.players[p].hand.length < HAND_SIZE && drawTile(ctx.s, p) !== undefined) n++;
  if (n > 0) ctx.ev.push({ t: 'draw', player: p, count: n });
}

export function checkWinner(ctx: Ctx, actor: PlayerId): void {
  const s = ctx.s;
  if (s.winner !== null) return;
  const noCrystals = [crystalsRemaining(s, 0) === 0, crystalsRemaining(s, 1) === 0];
  const lost = [noCrystals[0] || unitsRemaining(s, 0) === 0, noCrystals[1] || unitsRemaining(s, 1) === 0];
  if (!lost[0] && !lost[1]) return;
  const winner: PlayerId = lost[0] && lost[1] ? actor : lost[0] ? 1 : 0;
  s.winner = winner;
  s.winReason = noCrystals[other(winner)] ? 'crystals' : 'units';
  s.ap = 0;
  ctx.ev.push({ t: 'win', player: winner, reason: s.winReason });
}

/** Termina el turno del jugador actual: cadáveres caducados, mano, cambio de turno y efectos de inicio. */
export function endTurn(state: GameState): ActionResult {
  const s = cloneState(state);
  const ctx: Ctx = { s, ev: [] };
  if (s.winner !== null) return { state: s, events: [] };
  const p = s.current;
  const q = other(p);
  for (const u of s.units.slice()) {
    if (u.owner === p && u.ko && u.koTurn < s.turn) removeUnit(ctx, u, 'expired');
  }
  for (const u of s.units) if (u.owner === p) u.weak = false;
  refillHand(ctx, p);
  checkWinner(ctx, q);
  if (s.winner !== null) return { state: s, events: ctx.ev };
  s.current = q;
  s.turn += 1;
  s.ap = AP_PER_TURN;
  s.refundUsed = false;
  s.repairUsed = false;
  ctx.ev.push({ t: 'turn', player: q, turn: s.turn });
  // Erosión: a partir de EROSION_TURN los cristales del jugador que empieza pierden vida (creciente).
  const erosion = erosionAt(s.turn);
  if (erosion > 0) {
    ctx.ev.push({ t: 'erosion', player: q, amount: erosion });
    for (const c of s.crystals) if (c.owner === q && c.hp > 0) damageCrystal(ctx, c, erosion, 'true');
    checkWinner(ctx, p);
    if (s.winner !== null) return { state: s, events: ctx.ev };
  }
  // Efectos de inicio de turno del nuevo jugador.
  for (const u of s.units) {
    if (u.owner !== q || u.ko || u.poison <= 0) continue;
    const dmg = Math.min(u.poisonDmg, u.hp - 1);
    u.poison -= 1;
    if (dmg > 0) damageUnit(ctx, u, dmg, 'poison');
    if (u.poison === 0) u.poisonDmg = 0;
  }
  for (const u of s.units) {
    if (u.owner !== q || u.ko) continue;
    const r = regenOf(u);
    if (r > 0) healUnit(ctx, u, r);
  }
  for (const u of s.units) {
    if (u.owner !== q || u.ko) continue;
    const aura = unitDef(u.def).passive.aura;
    if (!aura) continue;
    for (const d of DIRS) {
      const v = inBounds(u.x + d.x, u.y + d.y) ? unitAt(s, u.x + d.x, u.y + d.y) : undefined;
      if (v && v.owner === q && !v.ko) healUnit(ctx, v, aura);
    }
  }
  return { state: s, events: ctx.ev };
}
