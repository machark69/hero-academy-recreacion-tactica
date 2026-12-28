// La música y los sonidos, sin oírlos: que las notas no choquen, que la partitura no se amontone y que nada se quede mudo por olvido.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FACTIONS, MAPS, newGame } from '../src/engine';
import { MOOD, moodOf, type Mood } from '../src/ui/mood';
import { bar, breathing, BAR, chordAt, clashes, MENU_BARS, PIECES, TEAM_VOICE } from '../src/ui/score';

const NATURAL = new Set([0, 2, 4, 5, 7, 9, 11]);
const LEAD = new Set(Object.values(TEAM_VOICE));
const states = (map: string, team: string): Mood[] =>
  ([0, 1, 2] as const).flatMap((heat) => [false, true].flatMap((threat) => [false, true].flatMap((edge) => [false, true].map((hush) => ({ ...MOOD, scene: 'battle' as const, map, team, heat, threat, edge, hush })))));

describe('Partitura', () => {
  it('cada mapa y cada equipo tienen su música', () => {
    expect(Object.keys(PIECES).sort()).toEqual(MAPS.map((m) => m.id).sort());
    expect(Object.keys(TEAM_VOICE).sort()).toEqual(FACTIONS.map((f) => f.id).sort());
    expect(new Set(Object.values(TEAM_VOICE)).size).toBe(FACTIONS.length);
  });

  it('solo notas naturales, dentro del compás, sin choques largos ni amontonamientos', () => {
    let notes = 0;
    for (const m of MAPS) for (const f of FACTIONS) for (const mood of states(m.id, f.id)) for (let n = 0; n < 48; n++) {
      const b = bar(n, mood, 5);
      expect(b.length).toBeLessThanOrEqual(28);
      for (const x of b) {
        notes++;
        expect(x.at >= 0 && x.at < BAR && x.v > 0 && x.v <= 1).toBe(true);
        if (x.i !== 'drum') expect(NATURAL.has(x.n % 12)).toBe(true);
        if (LEAD.has(x.i) && x.d >= 1) expect(clashes(x.n, chordAt(m.id, n))).toBe(false);
      }
    }
    expect(notes).toBeGreaterThan(5000);
  });

  it('el mismo compás suena igual y otra partida, distinta', () => {
    const m = states('vado', 'alba')[0];
    const song = (seed: number) => JSON.stringify(Array.from({ length: 32 }, (_, n) => bar(n, m, seed)));
    expect(song(1)).toBe(song(1));
    expect(song(1)).not.toBe(song(2));
  });

  it('la melodía calla en el turno del rival, al respirar y si nadie juega', () => {
    const base: Mood = { ...MOOD, scene: 'battle', heat: 2 };
    const lead = (m: Mood, n: number, still = false) => bar(n, m, 3, still).filter((x) => LEAD.has(x.i)).length;
    let sung = 0;
    for (let n = 0; n < 96; n++) {
      sung += lead(base, n);
      expect(lead({ ...base, hush: true }, n)).toBe(0);
      expect(lead(base, n, true)).toBe(0);
      if (breathing(n)) expect(lead(base, n)).toBe(0);
    }
    expect(sung).toBeGreaterThan(40);
  });

  it('las capas entran con la partida: tambor, figura y latido', () => {
    const has = (m: Partial<Mood>, i: string) => Array.from({ length: 16 }, (_, n) => bar(n, { ...MOOD, scene: 'battle', ...m }, 3)).flat().some((x) => x.i === i);
    expect(has({ heat: 0 }, 'drum')).toBe(false);
    expect(has({ heat: 1 }, 'drum')).toBe(true);
    expect(has({ heat: 1 }, 'tick')).toBe(false);
    expect(has({ heat: 2 }, 'tick')).toBe(true);
    expect(has({ edge: true }, 'rub')).toBe(false);
    expect(has({ threat: true }, 'rub')).toBe(true);
  });

  it('el menú y los finales se acaban', () => {
    expect(bar(0, { ...MOOD, scene: 'menu' }).length).toBeGreaterThan(0);
    expect(bar(MENU_BARS, { ...MOOD, scene: 'menu' })).toEqual([]);
    for (const scene of ['win', 'lose'] as const) {
      expect(bar(2, { ...MOOD, scene }).length).toBeGreaterThan(0);
      expect(bar(3, { ...MOOD, scene })).toEqual([]);
    }
  });
});

describe('Ambiente de la partida', () => {
  const s = newGame({ factions: ['alba', 'marea'], mapId: 'faro', seed: 1, first: 0, firstTurnAp: 5 });
  it('distingue mi cristal en peligro del cristal del rival', () => {
    expect(moodOf(s, 0)).toEqual({ scene: 'battle', map: 'faro', team: 'alba', heat: 0, threat: false, edge: false, hush: false });
    const hit = structuredClone(s);
    const c = hit.crystals.find((x) => x.owner === 0)!;
    c.hp = Math.floor(c.maxHp / 3);
    expect(moodOf(hit, 0)).toMatchObject({ heat: 1, threat: true, edge: false });
    expect(moodOf(hit, 1)).toMatchObject({ heat: 1, threat: false, edge: true, team: 'marea', hush: true });
    c.hp = 0;
    expect(moodOf(hit, 0)).toMatchObject({ heat: 2, threat: false, edge: false });
  });
});

describe('Sonidos', () => {
  const src = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
  it('todo suceso del motor suena o figura como mudo a propósito', () => {
    const events = [...src('engine/types.ts').split('export type GameEvent =')[1].split(';\n\n')[0].matchAll(/\{ t: '(\w+)'/g)].map((m) => m[1]);
    expect(events.length).toBeGreaterThan(20);
    const one = src('ui/fx.ts').split('private async one(')[1];
    const mute = ['turn', 'win'];
    for (const t of events) {
      const body = one.split(`case '${t}':`)[1]?.split('break;\n')[0] ?? '';
      if (!mute.includes(t)) expect(/this\.sfx\(|moveAlong|this\.projectile/.test(body), `«${t}» no suena`).toBe(true);
    }
  });

  it('cada sonido tiene receta y alguien lo pide', () => {
    const names = [...src('ui/audio.ts').split('export type Sfx =')[1].split(';')[0].matchAll(/'([\w-]+)'/g)].map((m) => m[1]);
    const recipes = src('ui/sfx.ts');
    const callers = src('ui/fx.ts') + src('ui/game.ts') + src('ui/screens.ts') + src('ui/audio.ts').split('type Levels')[1] + src('main.ts');
    const byRule = /^(sign|status)-|^(slash|arrow|bolt|mortar|bullet|harpoon|knife|quake|bite|spore|wave)$/;
    for (const n of names) {
      expect(recipes.includes(`case '${n}'`), `«${n}» sin receta`).toBe(true);
      if (!byRule.test(n)) expect(callers.includes(`'${n}'`), `nadie pide «${n}»`).toBe(true);
    }
  });
});
