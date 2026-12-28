// De la partida a la música: qué ambiente toca según quién juega y cómo va.
import type { GameState, PlayerId } from '../engine';

export interface Mood {
  scene: 'off' | 'menu' | 'battle' | 'win' | 'lose';
  map: string;
  /** Equipo cuyo instrumento lleva la melodía. */
  team: string;
  /** 0, nadie herido; 1, ya hay combate; 2, ha caído algún cristal. */
  heat: 0 | 1 | 2;
  /** Un cristal propio está casi roto. */
  threat: boolean;
  /** Un cristal del rival está casi roto. */
  edge: boolean;
  /** Juega el rival: la melodía se retira. */
  hush: boolean;
  /** Hay una ventana delante: la música se queda detrás. */
  dim: boolean;
}

export const MOOD: Mood = { scene: 'off', map: 'vado', team: 'alba', heat: 0, threat: false, edge: false, hush: false, dim: false };

/** Un cristal en pie con un tercio de su vida o menos. */
const LOW = 1 / 3;

/** El ambiente visto por `me`: el jugador del móvil o, con dos en el mismo, aquel a quien le toca. */
export function moodOf(s: GameState, me: PlayerId): Partial<Mood> {
  const low = (mine: boolean) => s.crystals.some((c) => (c.owner === me) === mine && c.hp > 0 && c.hp <= c.maxHp * LOW);
  const hurt = [...s.units, ...s.crystals].some((x) => x.hp < x.maxHp);
  return {
    scene: 'battle',
    map: s.mapId,
    team: s.players[me].faction,
    heat: s.crystals.some((c) => c.hp <= 0) ? 2 : hurt ? 1 : 0,
    threat: low(true),
    edge: low(false),
    hush: s.current !== me,
  };
}
