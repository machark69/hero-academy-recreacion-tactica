// Los instrumentos: cada nota se sintetiza al momento con osciladores, sin grabaciones.
import type { Voice } from './score';

/** Dónde se toca: el contexto, la salida y un poco de ruido ya hecho. */
export interface Desk {
  ctx: BaseAudioContext;
  out: AudioNode;
  noise: AudioBuffer;
}

/** La mesa de una sola nota: recuerda qué fuente acaba la última, para desenchufarlo todo entonces. */
interface Strip extends Desk {
  end: number;
  last: AudioScheduledSourceNode | null;
}

const mark = (k: Strip, src: AudioScheduledSourceNode, end: number): void => {
  if (end > k.end) [k.end, k.last] = [end, src];
};

export const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

export function noiseBuffer(ctx: BaseAudioContext, seconds: number): AudioBuffer {
  const b = ctx.createBuffer(1, Math.round(ctx.sampleRate * seconds), ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

/** Envolvente: sube en `a`, se mantiene hasta `hold` y cae a cero en `rel`. Con `hold` 0 es una nota percutida. */
function env(k: Strip, at: number, peak: number, a: number, hold: number, rel: number): GainNode {
  const g = k.ctx.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + a);
  if (hold > a) g.gain.setValueAtTime(peak, at + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(hold, a) + rel);
  g.connect(k.out);
  return g;
}

function osc(k: Strip, to: AudioNode, type: OscillatorType, freq: number, at: number, end: number, cents = 0): OscillatorNode {
  const o = k.ctx.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  o.detune.value = cents;
  o.connect(to);
  o.start(at);
  o.stop(end);
  mark(k, o, end);
  return o;
}

function filter(k: Strip, to: AudioNode, type: BiquadFilterType, freq: number, q = 0.7): BiquadFilterNode {
  const f = k.ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  f.connect(to);
  return f;
}

function lfo(k: Strip, to: AudioParam, rate: number, depth: number, at: number, end: number): void {
  const g = k.ctx.createGain();
  g.gain.value = depth;
  g.connect(to);
  osc(k, g, 'sine', rate, at, end);
}

function hiss(k: Strip, to: AudioNode, at: number, dur: number): void {
  const s = k.ctx.createBufferSource();
  s.buffer = k.noise;
  s.connect(to);
  s.start(at, Math.random() * 0.5);
  s.stop(at + dur);
  mark(k, s, at + dur);
}

export function play(desk: Desk, i: Voice, n: number, at: number, dur: number, v: number): void {
  const out = desk.ctx.createGain();
  out.connect(desk.out);
  const k: Strip = { ...desk, out, end: 0, last: null };
  note(k, i, n, at, dur, v);
  // Sin esto cada nota acabada sigue costando, y a los minutos la música pesa en el móvil.
  if (k.last) k.last.onended = () => out.disconnect();
}

function note(k: Strip, i: Voice, n: number, at: number, dur: number, v: number): void {
  const f = hz(n);
  switch (i) {
    // Acorde de fondo: dos ondas casi iguales que se abren y se cierran despacio.
    case 'pad': {
      const end = at + dur + 1.6;
      const g = env(k, at, 0.055 * v, Math.min(1.1, dur * 0.4), dur * 0.75, dur * 0.25 + 1.4);
      const lp = filter(k, g, 'lowpass', 620);
      lp.frequency.setValueAtTime(420, at);
      lp.frequency.linearRampToValueAtTime(900, at + dur * 0.5);
      lp.frequency.linearRampToValueAtTime(420, end);
      osc(k, lp, 'sawtooth', f, at, end, -5);
      osc(k, lp, 'sawtooth', f, at, end, 6);
      break;
    }
    // Orden del Alba: metal con su quinta.
    case 'horn': {
      const end = at + dur + 0.3;
      const g = env(k, at, 0.09 * v, 0.05, dur * 0.7, dur * 0.3 + 0.22);
      const lp = filter(k, g, 'lowpass', 900);
      lp.frequency.setValueAtTime(500, at);
      lp.frequency.exponentialRampToValueAtTime(1900, at + 0.09);
      lp.frequency.exponentialRampToValueAtTime(900, at + Math.max(0.2, dur));
      osc(k, lp, 'sawtooth', f, at, end, -4);
      osc(k, lp, 'sawtooth', f, at, end, 4);
      const fifth = k.ctx.createGain();
      fifth.gain.value = 0.22;
      fifth.connect(lp);
      osc(k, fifth, 'triangle', f * 1.5, at, end);
      break;
    }
    // Marea Abisal: voz de agua, redonda y con vibrato que tarda en llegar.
    case 'sea': {
      const end = at + dur + 0.6;
      const g = env(k, at, 0.17 * v, 0.14, dur * 0.7, dur * 0.3 + 0.5);
      const o = osc(k, g, 'sine', f, at, end);
      lfo(k, o.detune, 4.6, 9, at + 0.25, end);
      const over = k.ctx.createGain();
      over.gain.value = 0.2;
      over.connect(g);
      osc(k, over, 'triangle', f * 2, at, end, 3);
      break;
    }
    // Forja de Bronce: una onda que retuerce a otra, como un yunque.
    case 'anvil': {
      const len = 0.5 + Math.min(1.2, dur * 0.5);
      const end = at + len + 0.05;
      const g = env(k, at, 0.16 * v, 0.004, 0, len);
      const o = osc(k, g, 'sine', f, at, end);
      const bend = k.ctx.createGain();
      bend.gain.setValueAtTime(f * 1.7, at);
      bend.gain.exponentialRampToValueAtTime(f * 0.05, at + 0.32);
      bend.connect(o.frequency);
      osc(k, bend, 'sine', f * 3.51, at, end);
      break;
    }
    // Teatro de Máscaras: organillo, tres tubos con el fuelle temblando.
    case 'organ': {
      const end = at + dur + 0.16;
      const g = env(k, at, 0.1 * v, 0.02, dur * 0.8, dur * 0.2 + 0.1);
      const lp = filter(k, g, 'lowpass', 2200);
      lfo(k, g.gain, 6.2, 0.018 * v, at, end);
      [1, 2, 3].forEach((h, j) => {
        const pipe = k.ctx.createGain();
        pipe.gain.value = [1, 0.5, 0.2][j];
        pipe.connect(lp);
        osc(k, pipe, 'triangle', f * h, at, end, j * 3);
      });
      break;
    }
    // Círculo de Espinas: cuerda pulsada.
    case 'pluck':
    case 'tick': {
      const len = i === 'tick' ? 0.28 : 0.45 + Math.min(0.9, dur * 0.4);
      const g = env(k, at, (i === 'tick' ? 0.13 : 0.24) * v, 0.003, 0, len);
      const lp = filter(k, g, 'lowpass', 2600, 2);
      lp.frequency.setValueAtTime(Math.min(7000, f * 7), at);
      lp.frequency.exponentialRampToValueAtTime(f * 1.6, at + 0.16);
      osc(k, lp, 'triangle', f, at, at + len + 0.05);
      const body = k.ctx.createGain();
      body.gain.value = 0.3;
      body.connect(lp);
      osc(k, body, 'sawtooth', f, at, at + len + 0.05, 5);
      break;
    }
    case 'bell':
      [[1, 0.12, 2], [2.01, 0.05, 1.3], [3.02, 0.024, 0.7], [5.4, 0.012, 0.25]].forEach(([r, a, len]) => osc(k, env(k, at, a * v, 0.004, 0, len), 'sine', f * r, at, at + len + 0.05));
      break;
    // La octava de arriba es lo que se oye en el altavoz de un móvil.
    case 'bass': {
      const g = env(k, at, 0.17 * v, 0.03, dur * 0.5, dur * 0.5);
      osc(k, filter(k, g, 'lowpass', 700), 'triangle', f, at, at + dur + 0.1);
      const up = k.ctx.createGain();
      up.gain.value = 0.35;
      up.connect(g);
      osc(k, up, 'triangle', f * 2, at, at + dur + 0.1);
      break;
    }
    case 'drum': {
      const o = osc(k, env(k, at, 0.34 * v, 0.004, 0, 0.26), 'sine', 118, at, at + 0.3);
      o.frequency.setValueAtTime(118, at);
      o.frequency.exponentialRampToValueAtTime(58, at + 0.14);
      osc(k, env(k, at, 0.07 * v, 0.002, 0, 0.09), 'triangle', 236, at, at + 0.12);
      hiss(k, filter(k, env(k, at, 0.32 * v, 0.002, 0, 0.055), 'bandpass', 430, 1.2), at, 0.08);
      break;
    }
    case 'rub': {
      const end = at + dur + 0.6;
      const g = env(k, at, 0.045 * v, dur * 0.45, dur * 0.6, dur * 0.4 + 0.4);
      const trem = k.ctx.createGain();
      trem.gain.value = 0.75;
      trem.connect(g);
      lfo(k, trem.gain, 5.5, 0.25, at, end);
      osc(k, filter(k, trem, 'lowpass', 850), 'sawtooth', f, at, end);
      break;
    }
    case 'drop': {
      const o = osc(k, env(k, at, 0.1 * v, 0.003, 0, 0.22), 'sine', f, at, at + 0.26);
      o.frequency.setValueAtTime(f * 0.8, at);
      o.frequency.exponentialRampToValueAtTime(f, at + 0.03);
      break;
    }
  }
}

/** Sala de piedra: eco corto, oscuro y barato. */
export function room(ctx: BaseAudioContext): ConvolverNode {
  const len = Math.round(ctx.sampleRate * 1.5);
  const b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      // Se va apagando el brillo antes que el cuerpo, como en una sala de verdad.
      const t = i / len;
      lp += (Math.random() * 2 - 1 - lp) * (0.5 - 0.42 * t);
      d[i] = lp * (1 - t) ** 3;
    }
  }
  const r = ctx.createConvolver();
  r.buffer = b;
  return r;
}

/**
 * Salida: por debajo de −4 dB no toca nada; por encima redondea los picos, para que muchos golpes juntos no saturen.
 * Una curva fija suena igual en todos los navegadores; el compresor de serie se come el arranque de los golpes.
 */
export function limiter(ctx: BaseAudioContext): AudioNode {
  const knee = 0.63;
  const curve = new Float32Array(2049);
  for (let i = 0; i < curve.length; i++) {
    const x = (i / 1024 - 1) * 4;
    const a = Math.abs(x);
    curve[i] = a <= knee ? x : Math.sign(x) * (knee + 0.25 * Math.tanh((a - knee) / 0.25));
  }
  const s = ctx.createWaveShaper();
  s.curve = curve;
  // La curva solo mira de −1 a 1: se entra a un cuarto de volumen para que quepan los picos altos.
  const g = ctx.createGain();
  g.gain.value = 0.25;
  g.connect(s).connect(ctx.destination);
  return g;
}
