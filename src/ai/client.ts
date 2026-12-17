import type { Action, GameState } from '../engine';
import { planTurn, type Difficulty } from './ai';

type Pending = { resolve: (a: Action[]) => void; reject: (e: Error) => void };

/** Ejecuta la IA en un Web Worker para no bloquear la interfaz (con alternativa síncrona). */
export class AiClient {
  private worker: Worker | null = null;
  private seq = 0;
  private pending = new Map<number, Pending>();

  constructor() {
    try {
      this.worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
      this.worker.onmessage = (e: MessageEvent<{ id: number; actions?: Action[]; error?: string }>) => {
        const p = this.pending.get(e.data.id);
        if (!p) return;
        this.pending.delete(e.data.id);
        if (e.data.actions) p.resolve(e.data.actions);
        else p.reject(new Error(e.data.error ?? 'IA sin respuesta'));
      };
      this.worker.onerror = () => {
        this.failAll();
        this.worker = null;
      };
    } catch {
      this.worker = null;
    }
  }

  private failAll(): void {
    for (const p of this.pending.values()) p.reject(new Error('worker caído'));
    this.pending.clear();
  }

  async plan(state: GameState, difficulty: Difficulty, seed: number): Promise<Action[]> {
    if (!this.worker) return planTurn(state, difficulty, seed);
    const id = ++this.seq;
    try {
      return await new Promise<Action[]>((resolve, reject) => {
        this.pending.set(id, { resolve, reject });
        this.worker!.postMessage({ id, state, difficulty, seed });
      });
    } catch {
      return planTurn(state, difficulty, seed);
    }
  }

  dispose(): void {
    this.failAll();
    this.worker?.terminate();
    this.worker = null;
  }
}
