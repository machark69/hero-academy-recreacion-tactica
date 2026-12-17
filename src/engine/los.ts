import { H, W } from './data';
import { crystalAt, dist, unitAt } from './state';
import type { GameState, PlayerId, Pos } from './types';

// Línea de visión de los ataques a distancia, como en el original:
// - bloquean las unidades enemigas en pie y los cristales enemigos intactos;
// - no bloquean los aliados, los cadáveres ni los cristales rotos;
// - a distancia 1 y en la diagonal inmediata (distancia 2) nunca hay bloqueo;
// - las curaciones y los objetos no la necesitan.
// La recta se recorre con la "supercobertura" de Bresenham (Eugen Dedu): todas las casillas
// que toca el segmento entre centros, incluidas las dos de cada esquina que roza.

const cache = new Map<number, Pos[]>();

/** Casillas intermedias (sin origen ni destino) que cruza la recta entre los centros de dos casillas. */
export function supercover(x1: number, y1: number, x2: number, y2: number): Pos[] {
  const k = (y1 * W + x1) * W * H + (y2 * W + x2);
  const hit = cache.get(k);
  if (hit) return hit;
  const out: Pos[] = [];
  const add = (x: number, y: number): void => {
    if ((x === x1 && y === y1) || (x === x2 && y === y2)) return;
    out.push({ x, y });
  };
  let dx = x2 - x1;
  let dy = y2 - y1;
  const xstep = dx < 0 ? -1 : 1;
  const ystep = dy < 0 ? -1 : 1;
  dx = Math.abs(dx);
  dy = Math.abs(dy);
  const ddx = 2 * dx;
  const ddy = 2 * dy;
  let x = x1;
  let y = y1;
  if (ddx >= ddy) {
    let error = dx;
    let errorprev = dx;
    for (let i = 0; i < dx; i++) {
      x += xstep;
      error += ddy;
      if (error > ddx) {
        y += ystep;
        error -= ddx;
        if (error + errorprev < ddx) add(x, y - ystep);
        else if (error + errorprev > ddx) add(x - xstep, y);
        else {
          add(x, y - ystep);
          add(x - xstep, y);
        }
      }
      add(x, y);
      errorprev = error;
    }
  } else {
    let error = dy;
    let errorprev = dy;
    for (let i = 0; i < dy; i++) {
      y += ystep;
      error += ddx;
      if (error > ddy) {
        x += xstep;
        error -= ddy;
        if (error + errorprev < ddy) add(x - xstep, y);
        else if (error + errorprev > ddy) add(x, y - ystep);
        else {
          add(x - xstep, y);
          add(x, y - ystep);
        }
      }
      add(x, y);
      errorprev = error;
    }
  }
  cache.set(k, out);
  return out;
}

/** Casillas que impiden a `owner` ver de `from` a `to` (vacío si hay línea de visión). */
export function losBlockers(s: GameState, owner: PlayerId, from: Pos, to: Pos): Pos[] {
  const d = dist(from, to);
  if (d <= 1 || (d === 2 && from.x !== to.x && from.y !== to.y)) return [];
  const out: Pos[] = [];
  for (const p of supercover(from.x, from.y, to.x, to.y)) {
    const u = unitAt(s, p.x, p.y);
    if (u) {
      if (u.owner !== owner && !u.ko) out.push(p);
      continue;
    }
    const c = crystalAt(s, p.x, p.y);
    if (c && c.owner !== owner && c.hp > 0) out.push(p);
  }
  return out;
}

export function lineOfSight(s: GameState, owner: PlayerId, from: Pos, to: Pos): boolean {
  const d = dist(from, to);
  if (d <= 1 || (d === 2 && from.x !== to.x && from.y !== to.y)) return true;
  for (const p of supercover(from.x, from.y, to.x, to.y)) {
    const u = unitAt(s, p.x, p.y);
    if (u) {
      if (u.owner !== owner && !u.ko) return false;
      continue;
    }
    const c = crystalAt(s, p.x, p.y);
    if (c && c.owner !== owner && c.hp > 0) return false;
  }
  return true;
}
