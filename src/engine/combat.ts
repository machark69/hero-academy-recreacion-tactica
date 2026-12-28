import { unitDef, W } from './data';
import {
  assaultBonus, crystalAt, DIRS, dist, effPower, effRes, inBounds, isEnemyDeploy, occupied, other, roundAmount, unitAt,
} from './state';
import type { CrystalState, GameEvent, GameState, ItemDef, PlayerId, Pos, RemoveReason, UnitState } from './types';

/** Contexto mutable de resolución: estado ya clonado + lista de eventos. */
export interface Ctx {
  s: GameState;
  ev: GameEvent[];
}

export function dirTo(from: Pos, to: Pos): Pos {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) >= Math.abs(dy)) return { x: Math.sign(dx), y: 0 };
  return { x: 0, y: Math.sign(dy) };
}

/** Noquea a una unidad. Conserva su equipo y el pergamino pendiente (como en el original); pierde los estados. */
export function knockOut(ctx: Ctx, u: UnitState): void {
  u.ko = true;
  u.hp = 0;
  u.koTurn = ctx.s.turn;
  u.shell = false;
  u.weak = false;
  u.poison = 0;
  u.poisonDmg = 0;
  ctx.s.stats.kos[other(u.owner)]++;
  ctx.ev.push({ t: 'ko', unit: u.id, x: u.x, y: u.y });
}

export function damageUnit(ctx: Ctx, u: UnitState, raw: number, kind: 'phys' | 'mag' | 'true' | 'poison'): number {
  if (u.ko) return 0;
  let amount = Math.max(0, roundAmount(raw));
  if (u.shell && amount > 0 && kind !== 'poison') {
    amount = roundAmount(amount / 2);
    u.shell = false;
  }
  const dealt = Math.min(amount, u.hp);
  u.hp -= dealt;
  ctx.s.stats.damage[other(u.owner)] += dealt;
  ctx.ev.push({ t: 'damage', target: { kind: 'unit', id: u.id }, x: u.x, y: u.y, amount, hp: u.hp, maxHp: u.maxHp, kind });
  if (u.hp <= 0) knockOut(ctx, u);
  return dealt;
}

export function damageCrystal(ctx: Ctx, c: CrystalState, raw: number, kind: 'phys' | 'mag' | 'true'): number {
  if (c.hp <= 0) return 0;
  const amount = Math.max(0, roundAmount(raw));
  const dealt = Math.min(amount, c.hp);
  c.hp -= dealt;
  ctx.s.stats.crystalDmg[other(c.owner)] += dealt;
  ctx.ev.push({ t: 'damage', target: { kind: 'crystal', id: c.id }, x: c.x, y: c.y, amount, hp: c.hp, maxHp: c.maxHp, kind });
  if (c.hp <= 0) ctx.ev.push({ t: 'crystalBreak', crystal: c.id, owner: c.owner, x: c.x, y: c.y });
  return dealt;
}

export function healUnit(ctx: Ctx, u: UnitState, raw: number): number {
  if (u.ko) return 0;
  const add = Math.max(0, Math.min(roundAmount(raw), u.maxHp - u.hp));
  if (add <= 0) return 0;
  u.hp += add;
  ctx.s.stats.healing[u.owner] += add;
  ctx.ev.push({ t: 'heal', target: { kind: 'unit', id: u.id }, x: u.x, y: u.y, amount: add, hp: u.hp, maxHp: u.maxHp });
  return add;
}

export function healCrystal(ctx: Ctx, c: CrystalState, raw: number): number {
  const add = Math.max(0, Math.min(roundAmount(raw), c.maxHp - c.hp));
  if (c.hp <= 0 || add <= 0) return 0;
  c.hp += add;
  ctx.s.stats.healing[c.owner] += add;
  ctx.ev.push({ t: 'heal', target: { kind: 'crystal', id: c.id }, x: c.x, y: c.y, amount: add, hp: c.hp, maxHp: c.maxHp });
  return add;
}

export function reviveUnit(ctx: Ctx, u: UnitState, raw: number): void {
  u.ko = false;
  u.hp = Math.max(1, Math.min(u.maxHp, roundAmount(raw)));
  ctx.s.stats.healing[u.owner] += u.hp;
  ctx.ev.push({ t: 'revive', unit: u.id, x: u.x, y: u.y, hp: u.hp, maxHp: u.maxHp });
}

/**
 * Empuja una unidad (o su cadáver) una casilla si el destino está libre. Una unidad en pie nunca acaba en una
 * casilla de despliegue rival; un cadáver sí (quien despliegue allí lo pisoteará).
 */
export function pushUnit(ctx: Ctx, u: UnitState, d: Pos): void {
  const nx = u.x + d.x;
  const ny = u.y + d.y;
  if (!inBounds(nx, ny) || occupied(ctx.s, nx, ny)) return;
  if (!u.ko && isEnemyDeploy(ctx.s, u.owner, nx, ny)) return;
  const from = { x: u.x, y: u.y };
  u.x = nx;
  u.y = ny;
  ctx.ev.push({ t: 'push', unit: u.id, from, to: { x: nx, y: ny } });
}

export function removeUnit(ctx: Ctx, u: UnitState, reason: RemoveReason): void {
  ctx.s.units = ctx.s.units.filter((v) => v.id !== u.id);
  ctx.ev.push({ t: 'remove', unit: u.id, x: u.x, y: u.y, reason });
}

const enemyUnitAt = (s: GameState, owner: PlayerId, x: number, y: number): UnitState | undefined => {
  if (!inBounds(x, y)) return undefined;
  const u = unitAt(s, x, y);
  return u && u.owner !== owner && !u.ko ? u : undefined;
};

const enemyCrystalAt = (s: GameState, owner: PlayerId, x: number, y: number): CrystalState | undefined => {
  if (!inBounds(x, y)) return undefined;
  const c = crystalAt(s, x, y);
  return c && c.owner !== owner && c.hp > 0 ? c : undefined;
};

/** Aplica veneno sin rebajar uno más fuerte que ya tenga la unidad. */
export function applyPoison(ctx: Ctx, u: UnitState, p: { dmg: number; turns: number }): void {
  u.poisonDmg = Math.max(u.poisonDmg, p.dmg);
  u.poison = Math.max(u.poison, p.turns);
  ctx.ev.push({ t: 'status', unit: u.id, status: 'poison', x: u.x, y: u.y });
}

/** Su próximo golpe hará la mitad de daño. */
function weakenUnit(ctx: Ctx, u: UnitState): void {
  u.weak = true;
  ctx.ev.push({ t: 'status', unit: u.id, status: 'weak', x: u.x, y: u.y });
}

/** Dos unidades en pie se cambian el sitio, salvo que una acabase en una casilla de despliegue de la otra. */
function swapUnits(ctx: Ctx, a: UnitState, b: UnitState): void {
  if (isEnemyDeploy(ctx.s, a.owner, b.x, b.y) || isEnemyDeploy(ctx.s, b.owner, a.x, a.y)) return;
  const pa = { x: a.x, y: a.y };
  const pb = { x: b.x, y: b.y };
  Object.assign(a, pb);
  Object.assign(b, pa);
  ctx.ev.push({ t: 'push', unit: b.id, from: pb, to: pa }, { t: 'push', unit: a.id, from: pa, to: pb });
}

const sign = (n: number): number => (n > 0 ? 1 : n < 0 ? -1 : 0);

/** Resuelve el ataque de `a` contra la casilla (tx, ty). Asume que es legal. */
export function resolveAttack(ctx: Ctx, a: UnitState, tx: number, ty: number): void {
  const s = ctx.s;
  const d = unitDef(a.def);
  const atk = d.attack;
  const from = { x: a.x, y: a.y };
  const range = dist(from, { x: tx, y: ty });
  ctx.ev.push({ t: 'attack', unit: a.id, from, to: { x: tx, y: ty }, style: d.style });

  // Cadáver enemigo sobre una casilla de despliegue rival: el golpe lo destruye y no tiene más efectos.
  const corpse = unitAt(s, tx, ty);
  if (corpse && corpse.ko) {
    removeUnit(ctx, corpse, 'smash');
    return;
  }

  let mult = 1;
  if (a.scroll) {
    mult *= a.scroll;
    a.scroll = 0;
  }
  if (a.weak) {
    mult *= 0.5;
    a.weak = false;
  }
  if (range === 1 && atk.adjacentMult) mult *= atk.adjacentMult;
  const power = effPower(s, a) * mult;
  // Asedio: +300 por cada aliado en pie sobre una casilla de Asedio; sin tipo, reducido en saltos y salpicaduras.
  const assault = assaultBonus(s, a.owner);
  const kosBefore = s.stats.kos[a.owner];
  const meleeHits: UnitState[] = [];
  let dealt = 0;

  const hitUnit = (u: UnitState, factor: number, primary: boolean): void => {
    let m = power * factor;
    if (atk.executeMult && u.hp * 2 <= u.maxHp) m *= atk.executeMult;
    dealt += damageUnit(ctx, u, m * (1 - effRes(s, u, d.dmg)), d.dmg);
    // Las espinas solo responden al golpe cuerpo a cuerpo principal, no a saltos ni salpicaduras.
    if (primary && dist(from, u) === 1) meleeHits.push(u);
  };
  const hitCrystal = (c: CrystalState, factor: number): void => {
    const m = power * factor * (atk.crystalMult ?? 1) + assault * factor;
    dealt += damageCrystal(ctx, c, m, d.dmg);
  };
  const hitAny = (x: number, y: number, factor: number): void => {
    const u = enemyUnitAt(s, a.owner, x, y);
    if (u) return hitUnit(u, factor, false);
    const c = enemyCrystalAt(s, a.owner, x, y);
    if (c) hitCrystal(c, factor);
  };

  if (atk.quake) {
    const targets = DIRS.map((dd) => ({ dd, u: enemyUnitAt(s, a.owner, a.x + dd.x, a.y + dd.y), c: enemyCrystalAt(s, a.owner, a.x + dd.x, a.y + dd.y) }));
    for (const t of targets) {
      if (t.u) hitUnit(t.u, 1, true);
      else if (t.c) hitCrystal(t.c, 1);
    }
    for (const t of targets) if (t.u) pushUnit(ctx, t.u, t.dd);
  } else {
    const dir = dirTo(from, { x: tx, y: ty });
    const tu = enemyUnitAt(s, a.owner, tx, ty);
    if (tu) hitUnit(tu, 1, true);
    else {
      const tc = enemyCrystalAt(s, a.owner, tx, ty);
      if (tc) hitCrystal(tc, 1);
    }
    if (atk.chain) {
      // Rebotes a enemigos o cristales adyacentes (8 vecinas), nunca hacia atrás. Prioridad: seguir recto,
      // luego giro ortogonal, luego diagonal; a igualdad, el de menos vida y después el primero en orden de lectura.
      const hit = new Set<string>([`${tx},${ty}`]);
      let cur: Pos = { x: tx, y: ty };
      let din: Pos = { x: sign(tx - from.x), y: sign(ty - from.y) };
      for (const f of atk.chain) {
        let best: { x: number; y: number; dx: number; dy: number; score: number; hp: number } | undefined;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            if (dx === -din.x && dy === -din.y) continue;
            const x = cur.x + dx;
            const y = cur.y + dy;
            if (hit.has(`${x},${y}`)) continue;
            const v = enemyUnitAt(s, a.owner, x, y);
            const c = v ? undefined : enemyCrystalAt(s, a.owner, x, y);
            if (!v && !c) continue;
            const score = dx === din.x && dy === din.y ? 3 : dx === 0 || dy === 0 ? 2 : 1;
            const hp = v ? v.hp : c!.hp;
            if (!best || score > best.score || (score === best.score && (hp < best.hp || (hp === best.hp && y * W + x < best.y * W + best.x)))) {
              best = { x, y, dx, dy, score, hp };
            }
          }
        }
        if (!best) break;
        ctx.ev.push({ t: 'chain', from: cur, to: { x: best.x, y: best.y } });
        hit.add(`${best.x},${best.y}`);
        hitAny(best.x, best.y, f);
        cur = { x: best.x, y: best.y };
        din = { x: best.dx, y: best.dy };
      }
    }
    if (atk.splash) {
      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          if (ox === 0 && oy === 0) continue;
          hitAny(tx + ox, ty + oy, atk.splash);
        }
      }
    }
    if (atk.pierce) hitAny(tx + dir.x, ty + dir.y, atk.pierce);
    if (tu) {
      if (!tu.ko) {
        if (atk.weaken) weakenUnit(ctx, tu);
        if (atk.poison) applyPoison(ctx, tu, atk.poison);
        if (atk.swap) swapUnits(ctx, a, tu);
      }
      // El empujón también mueve al que acaba de caer (si la casilla está libre).
      if (atk.knockback) pushUnit(ctx, tu, dir);
      if (atk.pull && range > 1) pushUnit(ctx, tu, { x: -dir.x, y: -dir.y });
    }
  }

  if (atk.lifesteal && dealt > 0 && !a.ko) healUnit(ctx, a, dealt * atk.lifesteal);
  for (const v of meleeHits) {
    const thorns = unitDef(v.def).passive.thorns;
    if (thorns && !a.ko) damageUnit(ctx, a, thorns, 'true');
  }
  if (d.passive.refundOnKo && !s.refundUsed && s.stats.kos[a.owner] > kosBefore) {
    s.refundUsed = true;
    s.ap += 1;
    ctx.ev.push({ t: 'refund', unit: a.id, x: a.x, y: a.y });
  }
}

/** Curación, reanimación o reparación de cristal. Asume que es legal. */
export function resolveHeal(ctx: Ctx, h: UnitState, tx: number, ty: number): void {
  const s = ctx.s;
  const hp = unitDef(h.def).heal!;
  let power = effPower(s, h);
  // El pergamino también vale para la siguiente curación, como en el original.
  if (h.scroll) {
    power *= h.scroll;
    h.scroll = 0;
  }
  ctx.ev.push({ t: 'attack', unit: h.id, from: { x: h.x, y: h.y }, to: { x: tx, y: ty }, style: 'wave' });
  const c = crystalAt(s, tx, ty);
  if (c) {
    healCrystal(ctx, c, power * (hp.crystalMult ?? 0));
    s.repairUsed = true;
    return;
  }
  const u = unitAt(s, tx, ty)!;
  if (u.ko) reviveUnit(ctx, u, power * hp.reviveMult);
  else healUnit(ctx, u, power * hp.mult);
  if (hp.splashMult) {
    for (const n of DIRS) {
      const x = tx + n.x;
      const y = ty + n.y;
      if (!inBounds(x, y)) continue;
      const v = unitAt(s, x, y);
      if (v && v.owner === h.owner && !v.ko) healUnit(ctx, v, power * hp.splashMult);
    }
  }
}

/** Celdas del área 3×3 centrada en (x, y) dentro del tablero. */
export function area3(x: number, y: number): Pos[] {
  const out: Pos[] = [];
  for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if (inBounds(x + ox, y + oy)) out.push({ x: x + ox, y: y + oy });
  return out;
}

export function resolveItem(ctx: Ctx, owner: PlayerId, item: ItemDef, x: number, y: number): void {
  const s = ctx.s;
  if (item.kind === 'aoe') {
    const aoe = item.aoe!;
    const assault = assaultBonus(s, owner);
    ctx.ev.push({ t: 'aoe', item: item.id, owner, x, y });
    const corpses: UnitState[] = [];
    for (const p of area3(x, y)) {
      const u = unitAt(s, p.x, p.y);
      if (u) {
        if (u.owner !== owner) {
          if (u.ko) corpses.push(u);
          else {
            damageUnit(ctx, u, aoe.dmg * (1 - effRes(s, u, aoe.dmgType)), aoe.dmgType);
            if (aoe.poison && !u.ko) applyPoison(ctx, u, aoe.poison);
            if (aoe.weaken && !u.ko) weakenUnit(ctx, u);
          }
        } else if (aoe.allyHeal && !u.ko) {
          healUnit(ctx, u, aoe.allyHeal);
        }
        continue;
      }
      const c = crystalAt(s, p.x, p.y);
      if (c && c.owner !== owner && c.hp > 0) damageCrystal(ctx, c, aoe.dmg * (aoe.crystalMult ?? 1) + assault, aoe.dmgType);
    }
    for (const u of corpses) removeUnit(ctx, u, 'aoe');
    return;
  }
  const u = unitAt(s, x, y)!;
  switch (item.kind) {
    case 'equip': {
      u.items.push(item.id);
      if (item.hpPct) {
        const inc = Math.round(unitDef(u.def).hp * item.hpPct);
        u.maxHp += inc;
        u.hp += inc;
      }
      ctx.ev.push({ t: 'equip', unit: u.id, item: item.id, x, y });
      break;
    }
    case 'potion':
      ctx.ev.push({ t: 'equip', unit: u.id, item: item.id, x, y });
      if (u.ko) reviveUnit(ctx, u, item.revive ?? 0);
      else healUnit(ctx, u, item.heal ?? 0);
      break;
    case 'scroll':
      u.scroll = item.scrollMult ?? 1;
      ctx.ev.push({ t: 'status', unit: u.id, status: 'scroll', x, y });
      break;
    case 'shell':
      u.shell = true;
      ctx.ev.push({ t: 'status', unit: u.id, status: 'shell', x, y });
      break;
  }
}
