// Quién quita la pose a quién: solo cuentan los avisos de Fx al tablero, sin navegador.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameEvent } from '../src/engine';
import { Fx, type Stage } from '../src/ui/fx';

const swing: GameEvent = { t: 'attack', unit: 1, from: { x: 0, y: 0 }, to: { x: 1, y: 0 }, style: 'slash' };

function stage(speed: number) {
  const seen: { at: number; id: number; pose: string | null }[] = [];
  const t0 = Date.now();
  const log = (id: number, pose: string | null) => seen.push({ at: Date.now() - t0, id, pose });
  const st = {
    cell: 100,
    speed,
    boardEl: { style: { setProperty: () => undefined } },
    center: (x: number, y: number) => ({ x: x * 100, y: y * 100 }),
    unitEl: () => undefined,
    aim: () => undefined,
    pose: log,
    cheer: () => log(1, 'cheer'),
  } as unknown as Stage;
  return { fx: new Fx(st), seen };
}

describe('Poses del combate', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('window', globalThis);
    // El rastro del filo es dibujo: aquí no hay página donde ponerlo.
    vi.spyOn(Fx.prototype as unknown as { trail(): void }, 'trail').mockReturnValue();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  for (const [name, speed] of [['normal', 1], ['rápido', 0.5]] as const) {
    it(`${name}: quien da el golpe final celebra sin que nada lo apague`, async () => {
      const { fx, seen } = stage(speed);
      void fx.play([swing, { t: 'win', player: 0 } as GameEvent]);
      await vi.advanceTimersByTimeAsync(3000);
      expect(seen.at(-1)!.pose).toBe('cheer');
    });

    it(`${name}: el segundo ataque seguido conserva su pose entera`, async () => {
      const { fx, seen } = stage(speed);
      void fx.play([swing]);
      await vi.advanceTimersByTimeAsync(485 * speed);
      void fx.play([swing]);
      await vi.advanceTimersByTimeAsync(3000);
      const [first, second, ...rest] = seen;
      expect([first.pose, second.pose, ...rest.map((s) => s.pose)]).toEqual(['attack', 'attack', null]);
      expect(rest[0].at - second.at).toBe(620 * speed);
    });
  }
});
