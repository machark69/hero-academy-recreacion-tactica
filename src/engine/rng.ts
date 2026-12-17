// PRNG mulberry32. El estado (un entero de 32 bits) vive dentro de GameState,
// así que el mismo estado + la misma acción producen siempre el mismo resultado.

export function nextRandom(seedState: number): [number, number] {
  let t = (seedState + 0x6d2b79f5) | 0;
  const next = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [value, next];
}

/** Generador independiente (para la IA o las simulaciones). */
export function makeRng(seed: number): () => number {
  let s = seed | 0;
  return () => {
    const [v, n] = nextRandom(s);
    s = n;
    return v;
  };
}

export function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h | 0;
}
