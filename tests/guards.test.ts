// Ramas defensivas del motor que los datos actuales no alcanzan en una partida normal, pero que protegen el
// estado si se añaden mapas, unidades u objetos nuevos (o si alguien llama a las funciones fuera de orden).
import { describe, expect, it } from 'vitest';
import { attackOptions, deployOptions, endTurn, H, parseMapDef, supercover, unitDef, W } from '../src/engine';
import type { GameState, ItemDef } from '../src/engine';
import { damageCrystal, damageUnit, healCrystal, healUnit, resolveAttack, resolveHeal, resolveItem } from '../src/engine/combat';
import type { Ctx } from '../src/engine/combat';
import { checkWinner } from '../src/engine/rules';
import { act, blank, crystal, place, U } from './helpers';

const ctx = (s: GameState): Ctx => ({ s, ev: [] });

describe('golpes y curas sobre objetivos que ya no cuentan', () => {
  it('una unidad en KO no recibe daño ni curación', () => {
    const s = blank();
    const u = place(s, 'alba_guardian', 1, 4, 4, { ko: true, hp: 0, koTurn: 3 });
    const c = ctx(s);
    expect(damageUnit(c, u, 500, 'phys')).toBe(0);
    expect(healUnit(c, u, 500)).toBe(0);
    expect(u.hp).toBe(0);
    expect(c.ev).toEqual([]);
  });

  it('un cristal roto no recibe daño ni reparaciones', () => {
    const s = blank();
    const k = crystal(s, 7, 1);
    k.hp = 0;
    const c = ctx(s);
    expect(damageCrystal(c, k, 500, 'phys')).toBe(0);
    expect(healCrystal(c, k, 500)).toBe(0);
    expect(k.hp).toBe(0);
    expect(c.ev).toEqual([]);
  });

  it('un sanador sin reparación de cristales no les suma vida aunque se le invoque', () => {
    const s = blank();
    const h = place(s, 'alba_clariga', 0, 1, 2);
    const k = crystal(s, 1, 1);
    k.hp = 1000;
    resolveHeal(ctx(s), h, 1, 1);
    expect(k.hp).toBe(1000);
  });
});

describe('objetos con campos ausentes', () => {
  const base = { faction: 'alba', count: 1, desc: '' };
  it('una poción sin cifras revive con 1 PV o no cura nada', () => {
    const s = blank();
    const caido = place(s, 'alba_guardian', 0, 2, 0, { ko: true, hp: 0, koTurn: 3 });
    const herido = place(s, 'alba_guardian', 0, 3, 0, { hp: 500 });
    const potion = { ...base, id: 'x_pocion', name: 'Poción vacía', kind: 'potion' } as ItemDef;
    resolveItem(ctx(s), 0, potion, 2, 0);
    resolveItem(ctx(s), 0, potion, 3, 0);
    expect(caido.ko).toBe(false);
    expect(caido.hp).toBe(1);
    expect(herido.hp).toBe(500);
  });

  it('un pergamino sin multiplicador deja el siguiente golpe igual (×1)', () => {
    const s = blank();
    const u = place(s, 'alba_ballestera', 0, 2, 0);
    resolveItem(ctx(s), 0, { ...base, id: 'x_pergamino', name: 'Pergamino vacío', kind: 'scroll' } as ItemDef, 2, 0);
    expect(u.scroll).toBe(1);
  });
});

describe('reglas fuera de orden', () => {
  it('una unidad en KO o del jugador sin turno no tiene objetivos', () => {
    const s = blank();
    const caido = place(s, 'alba_ballestera', 0, 2, 0, { ko: true, hp: 0, koTurn: 3 });
    const rival = place(s, 'alba_ballestera', 1, 4, 0);
    place(s, 'alba_guardian', 1, 3, 0);
    place(s, 'alba_guardian', 0, 5, 0);
    expect(attackOptions(s, caido)).toEqual([]);
    expect(attackOptions(s, rival)).toEqual([]);
  });

  it('no se despliega sobre un cristal aunque un mapa lo pusiera en una casilla de despliegue', () => {
    const s = blank();
    crystal(s, 1, 1).x = 0;
    crystal(s, 0, 1).y = 0;
    expect(deployOptions(s, 0)).toEqual([{ x: 0, y: 4 }]);
  });

  it('una vez decidido el ganador no se vuelve a decidir', () => {
    const s = blank();
    s.winner = 1;
    s.winReason = 'units';
    const c = ctx(s);
    checkWinner(c, 0);
    expect(s.winner).toBe(1);
    expect(c.ev).toEqual([]);
  });

  it('el veneno nunca deja a una unidad por debajo de 1 PV', () => {
    const s = blank();
    const u = place(s, 'alba_guardian', 1, 4, 4, { hp: 1, poison: 2, poisonDmg: 100 });
    const r = endTurn(s);
    expect(U(r.state, u.id).hp).toBe(1);
    expect(U(r.state, u.id).poison).toBe(1);
    expect(r.events.some((e) => e.t === 'damage')).toBe(false);
  });
});

describe('ataques a cadáveres y rebotes largos', () => {
  it('un ataque normal a un cadáver en el despliegue rival lo destruye sin golpear nada más', () => {
    const s = blank();
    const a = place(s, 'alba_ballestera', 0, 7, 0);
    const corpse = place(s, 'alba_ballestera', 1, 8, 0, { ko: true, hp: 0, koTurn: 3 });
    const r = act(s, { type: 'attack', unit: a.id, x: 8, y: 0 });
    expect(r.state.units.some((u) => u.id === corpse.id)).toBe(false);
    expect(r.events.some((e) => e.t === 'damage')).toBe(false);
  });

  it('una cadena de tres rebotes no vuelve a golpear una casilla ya alcanzada', () => {
    const chain = unitDef('alba_heraldo').attack.chain!;
    chain.push(0.4);
    try {
      const s = blank();
      const a = place(s, 'alba_heraldo', 0, 0, 2);
      const t = place(s, 'alba_guardian', 1, 2, 2);
      const b1 = place(s, 'alba_guardian', 1, 3, 2);
      const b2 = place(s, 'alba_guardian', 1, 3, 3);
      const c = ctx(s);
      resolveAttack(c, a, 2, 2);
      const hits = c.ev.filter((e) => e.t === 'damage').map((e) => (e.t === 'damage' ? e.target.id : -1));
      // Tras el segundo rebote, la casilla inicial (2,2) queda al lado pero ya fue golpeada: no hay cuarto golpe.
      expect(hits).toEqual([t.id, b1.id, b2.id]);
    } finally {
      chain.pop();
    }
  });

  it('la cadena hacia la izquierda sigue recta y no rebota hacia atrás', () => {
    const s = blank();
    s.current = 1;
    const a = place(s, 'alba_heraldo', 1, 7, 2);
    const t = place(s, 'alba_guardian', 0, 5, 2);
    const recto = place(s, 'alba_guardian', 0, 4, 2);
    place(s, 'alba_guardian', 0, 6, 3);
    const c = ctx(s);
    resolveAttack(c, a, 5, 2);
    const hits = c.ev.filter((e) => e.t === 'damage').map((e) => (e.t === 'damage' ? e.target.id : -1));
    expect(hits.slice(0, 2)).toEqual([t.id, recto.id]);
  });

  it('un ataque invocado sobre una casilla vacía no hace nada', () => {
    const s = blank();
    const a = place(s, 'alba_guardian', 0, 2, 2);
    const c = ctx(s);
    resolveAttack(c, a, 3, 2);
    expect(c.ev.map((e) => e.t)).toEqual(['attack']);
  });
});

describe('línea de visión: supercover en todo el tablero', () => {
  it('es simétrica, continua y no sale del rectángulo entre origen y destino', () => {
    const key = (p: { x: number; y: number }) => `${p.x},${p.y}`;
    for (let y1 = 0; y1 < H; y1++)
      for (let x1 = 0; x1 < W; x1++)
        for (let y2 = 0; y2 < H; y2++)
          for (let x2 = 0; x2 < W; x2++) {
            const ab = supercover(x1, y1, x2, y2);
            const ba = supercover(x2, y2, x1, y1);
            expect(new Set(ab.map(key))).toEqual(new Set(ba.map(key)));
            const path = [{ x: x1, y: y1 }, ...ab, { x: x2, y: y2 }];
            if (x1 === x2 && y1 === y2) continue;
            for (let i = 1; i < path.length; i++) {
              expect(Math.max(Math.abs(path[i].x - path[i - 1].x), Math.abs(path[i].y - path[i - 1].y))).toBeLessThanOrEqual(1);
            }
            for (const p of ab) {
              expect(p.x).toBeGreaterThanOrEqual(Math.min(x1, x2));
              expect(p.x).toBeLessThanOrEqual(Math.max(x1, x2));
              expect(p.y).toBeGreaterThanOrEqual(Math.min(y1, y2));
              expect(p.y).toBeLessThanOrEqual(Math.max(y1, y2));
            }
          }
  });
});

describe('mapas mal formados', () => {
  const ok = ['D...S...d', '.C.B.B.c.', '..F.E.F..', '.C.B.B.c.', 'D...S...d'];
  it('rechaza filas de tamaño incorrecto', () => {
    expect(() => parseMapDef({ id: 'roto', name: '', desc: '', rows: ok.slice(1) })).toThrow('Mapa mal formado');
    expect(() => parseMapDef({ id: 'roto', name: '', desc: '', rows: [...ok.slice(1), 'D...S...dd'] })).toThrow('Mapa mal formado');
  });
  it('rechaza caracteres desconocidos', () => {
    expect(() => parseMapDef({ id: 'raro', name: '', desc: '', rows: [...ok.slice(0, 4), 'D...X...d'] })).toThrow('Carácter de mapa desconocido: X');
  });
  it('interpreta un mapa válido', () => {
    const p = parseMapDef({ id: 'bien', name: '', desc: '', rows: ok });
    expect(p.crystals).toHaveLength(4);
    expect(p.deploy).toEqual([[0, 36], [8, 44]]);
  });
});
