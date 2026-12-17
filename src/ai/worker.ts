/// <reference lib="webworker" />
import { planTurn, type Difficulty } from './ai';
import type { GameState } from '../engine';

interface Req {
  id: number;
  state: GameState;
  difficulty: Difficulty;
  seed: number;
}

self.onmessage = (e: MessageEvent<Req>) => {
  const { id, state, difficulty, seed } = e.data;
  try {
    const actions = planTurn(state, difficulty, seed);
    self.postMessage({ id, actions });
  } catch (err) {
    self.postMessage({ id, error: String(err) });
  }
};
