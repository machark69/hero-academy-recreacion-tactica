import { describe, expect, it } from 'vitest';
import {
  area3, cloneState, dirTo, factionBag, FACTIONS, hashSeed, isUnitTile, ITEMS, itemDef, makeRng, MAPS, mapDef, newGame,
  parseMap, UNITS, unitDef, factionDef, legalActions, applyAction,
} from '../src/engine';
import { drawOpeningHand, sanitizeFirstTurnAp } from '../src/engine/setup';

describe('datos', () => {
  it('cada facción tiene 13 unidades y 15 ítems (28 fichas)', () => {
    for (const f of FACTIONS) {
      const bag = factionBag(f.id);
      expect(bag).toHaveLength(28);
      expect(bag.filter(isUnitTile)).toHaveLength(13);
      expect(f.units.map((u) => unitDef(u).role).sort()).toEqual(['elite', 'healer', 'mage', 'ranged', 'tank']);
      for (const u of f.units) expect(unitDef(u).faction).toBe(f.id);
      for (const i of f.items) expect(itemDef(i).faction).toBe(f.id);
    }
    expect(UNITS).toHaveLength(25);
    expect(ITEMS).toHaveLength(30);
  });

  it('los mapas son simétricos y tienen 2 cristales y 2 despliegues por bando en su columna trasera', () => {
    const mirror: Record<string, string> = { D: 'd', d: 'D', C: 'c', c: 'C' };
    for (const m of MAPS) {
      for (const row of m.rows) {
        for (let x = 0; x < 9; x++) {
          const a = row[x];
          const b = row[8 - x];
          expect(mirror[a] ?? a).toBe(b);
        }
      }
      const p = parseMap(m.id);
      expect(p.crystals.filter((c) => c.owner === 0)).toHaveLength(2);
      expect(p.crystals.filter((c) => c.owner === 1)).toHaveLength(2);
      expect(p.deploy[0]).toHaveLength(2);
      expect(p.deploy[1]).toHaveLength(2);
      expect(p.deploy[0].every((i) => i % 9 === 0)).toBe(true);
      expect(p.deploy[1].every((i) => i % 9 === 8)).toBe(true);
      expect(parseMap(m.id)).toBe(p);
    }
  });

  it('las búsquedas fallan con ids desconocidos', () => {
    expect(() => unitDef('x')).toThrow();
    expect(() => itemDef('x')).toThrow();
    expect(() => factionDef('x')).toThrow();
    expect(() => mapDef('x')).toThrow();
  });

  it('rechaza mapas mal formados', async () => {
    const { MAPS: maps } = await import('../src/engine/data/maps');
    maps.push({ id: 'roto', name: 'x', desc: '', rows: ['.........', '.........', '.........', '.........', '........'] });
    maps.push({ id: 'raro', name: 'x', desc: '', rows: ['X........', '.........', '.........', '.........', '.........'] });
    const data = await import('../src/engine/data');
    expect(() => data.parseMap('roto')).toThrow();
    expect(() => data.parseMap('raro')).toThrow();
    maps.splice(maps.length - 2, 2);
  });
});

describe('preparación de partida', () => {
  it('reparte manos de 6 con al menos 3 unidades y 4 cristales de 4500', () => {
    for (let seed = 0; seed < 300; seed++) {
      const s = newGame({ factions: ['alba', 'espinas'], mapId: 'faro', seed, first: 0 });
      for (const p of s.players) {
        expect(p.hand).toHaveLength(6);
        expect(p.bag).toHaveLength(22);
        expect(p.hand.filter(isUnitTile).length).toBeGreaterThanOrEqual(3);
      }
      expect(s.crystals.map((c) => c.hp)).toEqual([4500, 4500, 4500, 4500]);
    }
  });

  it('las acciones del primer turno se sanean a un entero entre 1 y 5', () => {
    expect(sanitizeFirstTurnAp(undefined)).toBe(3);
    expect(sanitizeFirstTurnAp(Number.NaN)).toBe(3);
    expect(sanitizeFirstTurnAp(Infinity)).toBe(3);
    expect(sanitizeFirstTurnAp('5')).toBe(3);
    expect(sanitizeFirstTurnAp(2.6)).toBe(3);
    expect(sanitizeFirstTurnAp(0)).toBe(1);
    expect(sanitizeFirstTurnAp(9)).toBe(5);
    const s = newGame({ factions: ['alba', 'alba'], mapId: 'vado', seed: 1, first: 1, firstTurnAp: Number.NaN });
    expect(s).toMatchObject({ ap: 3, firstTurnAp: 3, current: 1 });
  });

  it('la mano inicial respeta el mínimo aunque la bolsa tenga pocas unidades', () => {
    const s = newGame({ factions: ['alba', 'alba'], mapId: 'vado', seed: 1, first: 0 });
    s.players[0].hand = [];
    s.players[0].bag = ['alba_coraza', 'alba_coraza', 'alba_coraza', 'alba_coraza', 'alba_coraza', 'alba_coraza', 'alba_guardian'];
    drawOpeningHand(s, 0);
    expect(s.players[0].hand.filter(isUnitTile)).toHaveLength(1);
    expect(s.players[0].hand).toHaveLength(6);
  });

  it('es determinista: misma semilla y mismas acciones dan el mismo estado', () => {
    const run = () => {
      let s = newGame({ factions: ['marea', 'forja'], mapId: 'jardin', seed: 1234, first: 0 });
      for (let i = 0; i < 60 && s.winner === null; i++) {
        const acts = legalActions(s);
        s = applyAction(s, acts[(i * 7) % acts.length]).state;
      }
      return JSON.stringify(s);
    };
    expect(run()).toBe(run());
  });
});

describe('utilidades', () => {
  it('cloneState produce copias independientes', () => {
    const s = newGame({ factions: ['alba', 'marea'], mapId: 'vado', seed: 3, first: 0 });
    const c = cloneState(s);
    c.players[0].hand.pop();
    c.crystals[0].hp = 1;
    c.stats.kos[0] = 9;
    expect(s.players[0].hand).toHaveLength(6);
    expect(s.crystals[0].hp).toBe(4500);
    expect(s.stats.kos[0]).toBe(0);
  });

  it('dirTo elige el eje mayor', () => {
    expect(dirTo({ x: 0, y: 0 }, { x: 2, y: 1 })).toEqual({ x: 1, y: 0 });
    expect(dirTo({ x: 0, y: 0 }, { x: 1, y: -2 })).toEqual({ x: 0, y: -1 });
  });

  it('area3 recorta en los bordes', () => {
    expect(area3(0, 0)).toHaveLength(4);
    expect(area3(4, 2)).toHaveLength(9);
  });

  it('makeRng y hashSeed son deterministas', () => {
    const a = makeRng(7);
    const b = makeRng(7);
    const xs = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(xs);
    for (const x of xs) expect(x).toBeGreaterThanOrEqual(0);
    for (const x of xs) expect(x).toBeLessThan(1);
    expect(hashSeed('cristalia')).toBe(hashSeed('cristalia'));
    expect(hashSeed('a')).not.toBe(hashSeed('b'));
  });
});
