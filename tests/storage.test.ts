// Partida guardada: se abre si es buena, se aparta (sin perderla) si no, y sigue en memoria si el navegador no deja guardar.
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const SAVE = 'cristalia.save.v1';
const RESCUE = 'cristalia.save.rescue';
const good = readFileSync(new URL('../scripts/audit/fixtures/partida-media.json', import.meta.url), 'utf8');

/** La partida buena con los cristales estropeados. */
const broken = (spoil: (crystals: { hp: number; maxHp: number }[]) => void): string => {
  const g = JSON.parse(good);
  spoil(g.state.crystals);
  return JSON.stringify(g);
};

let disk: Map<string, string>;
let quota: number;
let storage: typeof import('../src/ui/storage');

beforeEach(async () => {
  disk = new Map();
  quota = Infinity;
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => disk.get(k) ?? null,
    removeItem: (k: string) => disk.delete(k),
    setItem: (k: string, v: string) => {
      const others = [...disk].reduce((n, [key, val]) => (key === k ? n : n + key.length + val.length), 0);
      if (others + k.length + v.length > quota) throw new Error('QuotaExceededError');
      disk.set(k, v);
    },
  });
  // El módulo recuerda datos de la sesión: cada prueba empieza con uno nuevo.
  vi.resetModules();
  storage = await import('../src/ui/storage');
});

describe('partida guardada', () => {
  it('una buena se abre tal cual', () => {
    disk.set(SAVE, good);
    expect(storage.loadGame()).toEqual(JSON.parse(good));
    expect(disk.get(SAVE)).toBe(good);
    expect(storage.takeUnreadableNotice()).toBe(false);
  });

  it.each([
    ['no es JSON', good.slice(0, 200)],
    ['no pasa la validación', JSON.stringify({ ...JSON.parse(good), difficulty: 'imposible' })],
    ['no trae sus cristales', broken((c) => c.pop())],
    ['trae un cristal con vida de más', broken((c) => (c[0].hp = c[0].maxHp + 1))],
  ])('una que %s se aparta entera y avisa una sola vez', (_why, raw) => {
    disk.set(SAVE, raw);
    expect(storage.loadGame()).toBeNull();
    expect(disk.has(SAVE)).toBe(false);
    expect(disk.get(RESCUE)).toBe(raw);
    expect(storage.takeUnreadableNotice()).toBe(true);
    expect(storage.takeUnreadableNotice()).toBe(false);
  });

  it('una con un cristal ya caído es buena', () => {
    disk.set(SAVE, broken((c) => (c[1].hp = 0)));
    expect(storage.loadGame()?.state.crystals[1].hp).toBe(0);
  });

  it('una buena que no se puede mostrar también se aparta', () => {
    disk.set(SAVE, good);
    storage.setAsideGame();
    expect(storage.loadGame()).toBeNull();
    expect(disk.get(RESCUE)).toBe(good);
    expect(storage.takeUnreadableNotice()).toBe(true);
  });

  it('apartarla no la pierde aunque no quepan dos copias', () => {
    disk.set(SAVE, good);
    quota = good.length * 1.5;
    storage.setAsideGame();
    expect(disk.get(RESCUE)).toBe(good);
  });

  it('una terminada no se ofrece ni se aparta', () => {
    const g = JSON.parse(good);
    g.state.winner = 0;
    disk.set(SAVE, JSON.stringify(g));
    expect(storage.loadGame()).toBeNull();
    expect(disk.size).toBe(0);
    expect(storage.takeUnreadableNotice()).toBe(false);
  });

  it('si el navegador no deja guardar, sigue en memoria', () => {
    quota = 0;
    const g = JSON.parse(good);
    storage.saveGame(g);
    expect(disk.size).toBe(0);
    expect(storage.loadGame()).toEqual(g);
    storage.clearGame();
    expect(storage.loadGame()).toBeNull();
  });
});

describe('Ajustes de una versión sin música', () => {
  const music = (raw: object) => {
    storage.setItem('cristalia.settings.v1', JSON.stringify(raw));
    return storage.loadSettings().music;
  };
  it('quien lo tenía en silencio, por el interruptor o a volumen cero, no se encuentra con música', () => {
    expect(music({ sound: true, volume: 0.7 })).toBe(true);
    expect(music({ sound: false })).toBe(false);
    expect(music({ sound: true, volume: 0 })).toBe(false);
    expect(music({ sound: false, music: true })).toBe(true);
  });
});
