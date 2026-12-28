// La primera batalla guiada: mismo motor, mismas reglas, con un estado inicial y una semilla fijos
// para que todas las primeras partidas empiecen igual. La guía (una mano que señala qué tocar) vive
// en la vista de la partida; aquí solo se prepara el tablero.
import { newGame } from '../engine';
import type { GameState } from '../engine';
import { GUIDE_RIVAL } from './cast';

export const GUIDE_SEED = 7;
export const GUIDE_MAP = 'vado';

/** Semilla con la que se pide a la IA la jugada que señala la mano. */
export const hintSeed = (s: GameState): number => (s.turn * 131 + s.ap * 17 + 5) >>> 0;

/** Semilla con la que el rival automático planifica su turno. */
export const rivalSeed = (s: GameState): number => (s.rng ^ (s.turn * 2654435761)) >>> 0;

/** Turnos propios seguidos sin que salte la mano de las pistas para que se retire el resto de la partida. */
export const HANDS_OFF_TURNS = 3;

/** Racha de turnos sin mano al terminar un turno: si saltó, o si no podía salir (`on`), vuelta a empezar. */
export const quietTurns = (prev: number, hinted: boolean, on: boolean): number => (on && !hinted ? prev + 1 : 0);

/** Estado inicial de la primera batalla: tú empiezas, con el equipo elegido, contra su rival fijo. */
export function guideGame(faction: string): GameState {
  return newGame({ factions: [faction, GUIDE_RIVAL[faction] ?? 'espinas'], mapId: GUIDE_MAP, seed: GUIDE_SEED, first: 0, firstTurnAp: 3 });
}
