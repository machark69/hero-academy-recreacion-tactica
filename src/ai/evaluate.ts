import {
  AP_PER_TURN, assaultBonus, cellAt, deployOptions, HAND_SIZE, dist, effMove, effPower, effRes, isUnitTile, itemDef, other, unitDef,
  unitsRemaining,
} from '../engine';
import type { GameState, PlayerId, Role, UnitState } from '../engine';

/** Pesos de la evaluación. Cambian por dificultad. */
export interface Weights {
  threat: number;
  pressure: number;
  opportunity: number;
  crystal: number;
  advance: number;
}

export const WEIGHTS: Weights = { threat: 0.5, pressure: 0.3, opportunity: 0.45, crystal: 0.8, advance: 28 };

const ROLE_WORTH: Record<Role, number> = { tank: 950, ranged: 1000, healer: 1100, mage: 1000, elite: 1250 };
const ITEM_HAND: Record<string, number> = { equip: 150, potion: 220, aoe: 260, scroll: 150, shell: 110 };
const EQUIPPED = 210;
const CRYSTAL_ALIVE = 1500;
const WIN = 1e7;

export function unitWorth(u: UnitState): number {
  return ROLE_WORTH[unitDef(u.def).role] + u.items.length * EQUIPPED + (u.scroll ? 160 : 0) + (u.shell ? 90 : 0);
}

const tileValue = (t: string): number => (isUnitTile(t) ? ROLE_WORTH[unitDef(t).role] * 0.55 : ITEM_HAND[itemDef(t).kind]);

const healthy = (u: UnitState): number => 0.4 + (0.6 * u.hp) / u.maxHp;

function hasReviver(s: GameState, p: PlayerId, u: UnitState, seeHand: boolean): boolean {
  for (const v of s.units) {
    if (v.owner !== p || v.ko || v.id === u.id) continue;
    const d = unitDef(v.def);
    if (d.heal && dist(v, u) <= effMove(v) + d.range) return true;
  }
  return seeHand && s.players[p].hand.some((t) => !isUnitTile(t) && itemDef(t).kind === 'potion');
}

function positional(s: GameState, u: UnitState, w: Weights): number {
  const d = unitDef(u.def);
  const cell = cellAt(s.mapId, u.x, u.y);
  let b = 0;
  if (cell.kind === 'power') b += d.role === 'healer' ? 50 : 70;
  else if (cell.kind === 'armor' || cell.kind === 'ward') b += 35;
  else if (cell.kind === 'deploy' && cell.owner === u.owner) b -= 60;
  let nearestCrystal = 99;
  for (const c of s.crystals) {
    if (c.owner === u.owner || c.hp <= 0) continue;
    const r = dist(u, c);
    if (r < nearestCrystal) nearestCrystal = r;
  }
  // Asedio: cada unidad sobre la casilla suma +300 a todos los ataques del bando contra cristales.
  if (cell.kind === 'assault') b += nearestCrystal <= d.range + 1 ? 150 : 110;
  if (d.heal) {
    let nearestAlly = 99;
    for (const v of s.units) {
      if (v.owner !== u.owner || v.id === u.id) continue;
      const r = dist(u, v);
      if (r < nearestAlly) nearestAlly = r;
    }
    if (nearestAlly < 99) b -= Math.max(0, nearestAlly - d.range) * w.advance;
  } else {
    let nearest = nearestCrystal;
    for (const v of s.units) {
      if (v.owner === u.owner || v.ko) continue;
      const r = dist(u, v);
      if (r < nearest) nearest = r;
    }
    if (nearest < 99) b -= Math.max(0, nearest - d.range) * w.advance;
  }
  return b;
}

/** Valor estático de un bando: unidades, cristales, mano y reservas. */
export function sideValue(s: GameState, p: PlayerId, w: Weights, seeHand: boolean): number {
  let v = 0;
  const healers = s.units.filter((h) => h.owner === p && !h.ko && unitDef(h.def).heal);
  for (const u of s.units) {
    if (u.owner !== p) continue;
    const worth = unitWorth(u);
    if (!u.ko) {
      // El daño que un sanador propio puede curar en el próximo turno cuenta menos.
      let frac = u.hp / u.maxHp;
      if (frac < 1 && healers.some((h) => h.id !== u.id && dist(h, u) <= effMove(h) + unitDef(h.def).range)) frac += (1 - frac) * 0.5;
      v += worth * (0.4 + 0.6 * frac) + positional(s, u, w);
    }
    else if (p === s.current && u.koTurn < s.turn) v += 0; // caduca al final de este turno
    else v += worth * (hasReviver(s, p, u, seeHand) ? 0.3 : 0.08);
  }
  let aliveCrystals = 0;
  for (const c of s.crystals) {
    if (c.owner !== p || c.hp <= 0) continue;
    aliveCrystals++;
    v += CRYSTAL_ALIVE + c.hp * w.crystal;
  }
  if (aliveCrystals === 1) {
    const c = s.crystals.find((k) => k.owner === p && k.hp > 0)!;
    v -= (c.maxHp - c.hp) * 0.45;
  }
  const pl = s.players[p];
  if (seeHand) {
    // Las unidades de la mano valen menos si no hay casillas de despliegue libres.
    let deployable = deployOptions(s, p).length;
    for (const t of pl.hand) {
      if (isUnitTile(t)) {
        v += deployable > 0 ? tileValue(t) : tileValue(t) * 0.45;
        deployable--;
      } else v += tileValue(t);
    }
    // Las casillas vacías de la mano se rellenarán al final del turno: valor esperado de un robo.
    if (pl.bag.length > 0 && pl.hand.length < HAND_SIZE) {
      let avg = 0;
      for (const t of pl.bag) avg += tileValue(t);
      v += Math.min(HAND_SIZE - pl.hand.length, pl.bag.length) * (avg / pl.bag.length) * 0.5;
    }
  } else {
    v += pl.hand.length * 300;
  }
  for (const t of pl.bag) if (isUnitTile(t)) v += 110;
  const left = unitsRemaining(s, p);
  if (left <= 3) v -= (4 - left) * 900;
  return v;
}

/**
 * Estimación de lo que el bando `a` puede conseguir con `ap` acciones contra el rival:
 * KO baratos y daño a cristales, elegidos de forma voraz por valor/acción.
 */
export function strike(s: GameState, a: PlayerId, ap: number, w: Weights): number {
  if (ap <= 0) return 0;
  const d = other(a);
  const atks = s.units.filter((u) => u.owner === a && !u.ko);
  if (atks.length === 0) return 0;
  interface Opt { cost: number; value: number; perAp: number; partial: number; need: number }
  const opts: Opt[] = [];
  for (const v of s.units) {
    if (v.owner !== d || v.ko) continue;
    let bestCost = 99;
    let bestHit = 0;
    let bestNeedU = 1;
    for (const e of atks) {
      const ed = unitDef(e.def);
      const r = dist(e, v);
      const min = ed.minRange ?? 1;
      let need: number;
      if (r <= ed.range && r >= min) need = 0;
      else if (r <= effMove(e) + ed.range) need = 1;
      else continue;
      let dmg = effPower(s, e) * (1 - effRes(s, v, ed.dmg));
      if (r === 1 && ed.attack.adjacentMult) dmg *= ed.attack.adjacentMult;
      if (ed.attack.executeMult && v.hp * 2 <= v.maxHp) dmg *= ed.attack.executeMult;
      if (dmg <= 0) continue;
      const cost = Math.ceil(v.hp / dmg) + need;
      if (cost < bestCost || (cost === bestCost && dmg > bestHit)) {
        bestCost = cost;
        bestHit = dmg;
        bestNeedU = need;
      }
    }
    if (bestCost === 99) continue;
    const worth = unitWorth(v);
    const value = worth * (healthy(v) - 0.25);
    opts.push({ cost: bestCost, value, perAp: value / bestCost, partial: (bestHit / v.maxHp) * worth * 0.6, need: bestNeedU });
  }
  const assault = assaultBonus(s, a);
  for (const c of s.crystals) {
    if (c.owner !== d || c.hp <= 0) continue;
    let bestHit = 0;
    let bestNeed = 1;
    for (const e of atks) {
      const ed = unitDef(e.def);
      const r = dist(e, c);
      const min = ed.attack.quake ? 1 : ed.minRange ?? 1;
      let need: number;
      if (r <= ed.range && r >= min) need = 0;
      else if (r <= effMove(e) + ed.range) need = 1;
      else continue;
      const hit = effPower(s, e) * (ed.attack.crystalMult ?? 1) + assault;
      if (hit - need * 150 > bestHit - bestNeed * 150) {
        bestHit = hit;
        bestNeed = need;
      }
    }
    if (bestHit <= 0) continue;
    const cost = Math.ceil(c.hp / bestHit) + bestNeed;
    const value = c.hp * w.crystal + CRYSTAL_ALIVE;
    opts.push({ cost, value, perAp: value / cost, partial: bestHit * w.crystal, need: bestNeed });
  }
  opts.sort((x, y) => y.perAp - x.perAp);
  let total = 0;
  let left = ap;
  for (const o of opts) {
    if (left <= 0) break;
    if (o.cost <= left) {
      total += o.value;
      left -= o.cost;
    }
  }
  if (left > 0 && opts.length) {
    // Golpes sueltos con las acciones sobrantes (moverse antes cuesta una acción).
    let bestPartial = 0;
    for (const o of opts) bestPartial = Math.max(bestPartial, o.partial * Math.max(0, left - o.need));
    total += bestPartial;
  }
  return total;
}

/** Con el paso de los turnos la IA arriesga más, para que las partidas no se estanquen. */
export function urgency(s: GameState): number {
  return Math.min(3, Math.max(0, s.turn - 16) / 30);
}

function tempered(s: GameState, w: Weights): Weights {
  const u = urgency(s);
  if (u === 0) return w;
  // La presión (una promesa para el turno siguiente) nunca debe valer más que cumplirla.
  return { ...w, threat: w.threat / (1 + u), advance: w.advance * (1 + u), pressure: Math.min(0.45, w.pressure * (1 + u)), crystal: w.crystal * (1 + u) };
}

/** Evaluación a mitad de turno: incluye lo que aún puedo hacer con las acciones que me quedan. */
export function evalMid(s: GameState, p: PlayerId, w0: Weights = WEIGHTS): number {
  if (s.winner !== null) return s.winner === p ? WIN - s.turn : -WIN + s.turn;
  if (s.current !== p || s.ap <= 0) return evalEnd(s, p, w0);
  const w = tempered(s, w0);
  return evalEnd(s, p, w0) + w.opportunity * strike(s, p, s.ap, w);
}

/** Evaluación al terminar el turno: lo que tengo, lo que me pueden quitar y la presión que dejo. */
export function evalEnd(s: GameState, p: PlayerId, w0: Weights = WEIGHTS): number {
  if (s.winner !== null) return s.winner === p ? WIN - s.turn : -WIN + s.turn;
  const w = tempered(s, w0);
  const q = other(p);
  return (
    sideValue(s, p, w, true) - sideValue(s, q, w, false)
    - w.threat * strike(s, q, AP_PER_TURN, w)
    + w.pressure * strike(s, p, AP_PER_TURN, w)
  );
}
