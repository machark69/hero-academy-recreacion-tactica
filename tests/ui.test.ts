// Datos de la interfaz que no dependen del navegador: el elenco y la primera batalla guiada.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { applyAction, FACTIONS, isLegal, UNITS } from '../src/engine';
import type { Action } from '../src/engine';
import { planTurn } from '../src/ai/ai';
import { abilityLines, CAST, GUIDE_RIVAL, itemFacts, itemTarget, leaderOf } from '../src/ui/cast';
import { guideGame, GUIDE_MAP, HANDS_OFF_TURNS, hintSeed, quietTurns, rivalSeed } from '../src/ui/guide';
import { ITEMS } from '../src/engine';
import { itemSVG } from '../src/ui/art';

const words = (t: string) => t.split(/\s+/).filter((w) => /\p{L}/u.test(w)).length;

describe('Dibujos de los ítems', () => {
  it('cada ítem tiene el suyo, bien formado y sin repetir', () => {
    const art = ITEMS.map((i) => itemSVG(i.id));
    for (const a of art) expect(a).not.toMatch(/undefined|NaN/);
    expect(new Set(art).size).toBe(ITEMS.length);
  });
});

describe('Elenco', () => {
  it('cada unidad tiene epíteto, tres rasgos y una frase corta', () => {
    expect(UNITS).toHaveLength(20);
    for (const u of UNITS) {
      const p = CAST[u.id];
      expect(p, u.id).toBeDefined();
      expect(words(p.epithet), `${u.id}: epíteto «${p.epithet}»`).toBeGreaterThanOrEqual(2);
      expect(words(p.epithet), `${u.id}: epíteto «${p.epithet}»`).toBeLessThanOrEqual(3);
      expect(p.traits).toHaveLength(3);
      expect(new Set(p.traits).size).toBe(3);
      expect(words(p.phrase), `${u.id}: frase «${p.phrase}»`).toBeLessThanOrEqual(5);
      expect(words(p.does), `${u.id}: «${p.does}»`).toBeLessThanOrEqual(12);
    }
  });

  it('no hay dos personajes con el mismo epíteto ni la misma frase', () => {
    const all = UNITS.map((u) => CAST[u.id]);
    expect(new Set(all.map((p) => p.epithet)).size).toBe(20);
    expect(new Set(all.map((p) => p.phrase)).size).toBe(20);
  });

  it('los textos no suenan infantiles', () => {
    const childish = ['risueño', 'risueña', 'rarito', 'cosquillosa', 'mimosa', 'dormilón', 'golosa', 'glotón', 'juguetón', 'tierno', 'cariñosa', 'coqueta', 'despistada', 'bonachón', 'torpe', 'manchada'];
    for (const u of UNITS) {
      const p = CAST[u.id];
      expect(p.phrase, u.id).not.toMatch(/[¡!…]/);
      expect(p.phrase, u.id).not.toMatch(/\b(ups|bip|bop|pum|grr+|achís|mmm|eh)\b/i);
      expect(p.does, u.id).not.toMatch(/[¡!…]/);
      expect(p.traits.filter((t) => childish.includes(t)), u.id).toEqual([]);
    }
  });

  it('cada facción tiene líder y un rival fijo distinto para la primera batalla', () => {
    for (const f of FACTIONS) {
      expect(f.units).toContain(leaderOf(f.id));
      expect(GUIDE_RIVAL[f.id]).toBeDefined();
      expect(GUIDE_RIVAL[f.id]).not.toBe(f.id);
    }
  });

  it('ninguna línea de las hojas de detalle pasa de 12 palabras', () => {
    for (const u of UNITS) {
      const a = abilityLines(u.ability);
      for (const line of [a.title ?? '', ...a.lines]) expect(words(line), `${u.id}: «${line}»`).toBeLessThanOrEqual(12);
    }
    for (const it of ITEMS) {
      for (const line of [...itemFacts(it), itemTarget(it)]) expect(words(line), `${it.id}: «${line}»`).toBeLessThanOrEqual(12);
    }
  });
});

describe('Primera batalla guiada', () => {
  it('empieza siempre igual: mismo mapa, misma mano y tu turno', () => {
    const a = guideGame('alba');
    const b = guideGame('alba');
    expect(a).toEqual(b);
    expect(a.mapId).toBe(GUIDE_MAP);
    expect(a.current).toBe(0);
    expect(a.ap).toBe(3);
    expect(a.players[1].faction).toBe(GUIDE_RIVAL.alba);
  });

  // Quien toca solo lo que señala la mano (la jugada que propone la IA) gana con cualquiera de los cuatro equipos.
  it.each(FACTIONS.map((f) => f.id))('siguiendo la mano se gana con %s', (faction) => {
    let s = guideGame(faction);
    let guard = 0;
    while (s.winner === null && guard++ < 400) {
      const plan: Action[] = s.current === 0 ? planTurn(s, 'medium', hintSeed(s)) : planTurn(s, 'easy', rivalSeed(s));
      for (const a of plan) {
        if (s.winner !== null) break;
        const act: Action = isLegal(s, a) ? a : { type: 'end' };
        s = applyAction(s, act).state;
        if (act.type === 'end') break;
      }
    }
    expect(s.winner).toBe(0);
    expect(s.turn).toBeLessThanOrEqual(40);
  });
});

describe('La mano de las pistas se retira', () => {
  it('cuenta los turnos seguidos sin quedarse parado y vuelve a cero si saltó', () => {
    expect(HANDS_OFF_TURNS).toBe(3);
    expect(quietTurns(0, false, true)).toBe(1);
    expect(quietTurns(2, false, true)).toBe(3);
    expect(quietTurns(2, true, true)).toBe(0);
  });

  it('sin pistas que ver (apagadas o en la batalla guiada) el turno no cuenta', () => {
    expect(quietTurns(0, false, false)).toBe(0);
    expect(quietTurns(2, false, false)).toBe(0);
  });
});

describe('Movimiento', () => {
  it('ninguna curva se pasa de su sitio ni toma impulso hacia atrás', () => {
    const dir = new URL('../src/ui/', import.meta.url);
    let seen = 0;
    for (const f of readdirSync(dir).filter((n) => /\.(css|ts)$/.test(n))) {
      for (const [curve, args] of readFileSync(new URL(f, dir), 'utf8').matchAll(/cubic-bezier\(([^)]*)\)/g)) {
        const [, y1, , y2] = args.split(',').map(Number);
        seen++;
        for (const y of [y1, y2]) {
          expect(y, `${f}: ${curve}`).toBeGreaterThanOrEqual(0);
          expect(y, `${f}: ${curve}`).toBeLessThanOrEqual(1);
        }
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
});
