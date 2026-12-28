// Efectos de sonido sintetizados. Lo que tiene nota usa las de la música (re-fa-sol-la-do) para no desafinar con ella.
import type { Sfx } from './audio';
import { MOTIF, TEAM_VOICE } from './score';
import { play, type Desk } from './synth';

/** Ritmo de la firma de cada equipo, en segundos: cuándo entra cada nota del motivo. */
const SIGN: Record<string, number[]> = {
  alba: [0, 0.2, 0.3, 0.4],
  marea: [0, 0.3, 0.6, 0.9],
  forja: [0, 0.27, 0.54, 0.72],
  espinas: [0, 0.12, 0.36, 0.48],
  teatro: [0, 0.18, 0.27, 0.54],
};

/** Toca un efecto ya. `solo`: no hay música y el final de la partida tiene que cerrarlo él. */
export function sfx(k: Desk, name: Sfx, solo = false): void {
  const c = k.ctx;
  const now = c.currentTime;

  const shape = (g: AudioParam, t: number, peak: number, attack: number, dur: number) => {
    g.setValueAtTime(0.0001, t);
    g.exponentialRampToValueAtTime(peak, t + attack);
    g.exponentialRampToValueAtTime(0.0001, t + dur);
  };
  const tone = (freq: number, dur: number, type: OscillatorType, gain: number, at = 0, slideTo?: number, attack = 0.003) => {
    const t = now + at;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    shape(g.gain, t, gain, attack, dur);
    o.connect(g).connect(k.out);
    o.start(t);
    o.stop(t + dur + 0.02);
    o.onended = () => g.disconnect();
  };
  const noise = (dur: number, gain: number, filter: BiquadFilterType, freq: number, at = 0, freqTo?: number, q = 1) => {
    const t = now + at;
    const src = c.createBufferSource();
    src.buffer = k.noise;
    const f = c.createBiquadFilter();
    f.type = filter;
    f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    if (freqTo) f.frequency.exponentialRampToValueAtTime(freqTo, t + dur);
    const g = c.createGain();
    shape(g.gain, t, gain, 0.003, dur);
    src.connect(f).connect(g).connect(k.out);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
    src.onended = () => g.disconnect();
  };
  /** Golpe seco: cuerpo grave que cae y un chasquido corto (lo que se oye en el altavoz de un móvil). */
  const thud = (freq: number, gain: number, at = 0, dur = 0.13) => {
    tone(freq, dur, 'triangle', gain, at, freq * 0.5);
    noise(0.05, gain * 1.6, 'bandpass', freq * 4.5, at);
  };
  /** Metal golpeado: parciales que no forman nota y mueren enseguida. */
  const metal = (freq: number, gain: number, at = 0, dur = 0.12) => [1, 1.48, 2.12, 2.76].forEach((r, i) => tone(freq * r, dur * (1 - i * 0.18), 'triangle', gain / (1 + i * 0.6), at));
  /** Metales graves: un solo acorde que se abre y se apaga. */
  const brass = (freqs: number[], dur: number, gain: number) => {
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(220, now);
    f.frequency.exponentialRampToValueAtTime(760, now + 0.12);
    f.frequency.exponentialRampToValueAtTime(180, now + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gain, now + 0.06);
    g.gain.setValueAtTime(gain, now + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    f.connect(g).connect(k.out);
    for (const freq of freqs) {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = freq;
      o.connect(f);
      o.start(now);
      o.stop(now + dur + 0.02);
      o.onended = () => g.disconnect();
    }
  };
  const bell = (midi: number, v: number, at = 0) => play(k, 'bell', midi, now + at, 1, v);

  switch (name) {
    // Interfaz: piedra y madera, apenas un toque.
    case 'click': tone(440, 0.045, 'triangle', 0.2, 0, 380); noise(0.02, 0.14, 'bandpass', 700, 0, undefined, 2); break;
    case 'select': tone(349, 0.07, 'triangle', 0.32, 0, 277); noise(0.035, 0.55, 'bandpass', 640, 0, undefined, 2); break;
    case 'deny': thud(98, 0.3, 0, 0.1); break;
    case 'undo': tone(440, 0.06, 'triangle', 0.18, 0, 250); noise(0.05, 0.14, 'bandpass', 420, 0, 260); break;
    // Ventanas: una losa que se corre, hacia arriba al abrir y hacia abajo al cerrar.
    case 'open': noise(0.11, 0.5, 'bandpass', 300, 0, 620, 2); tone(220, 0.1, 'triangle', 0.14, 0, 294); break;
    case 'close': noise(0.1, 0.45, 'bandpass', 560, 0, 280, 2); tone(294, 0.09, 'triangle', 0.13, 0, 220); break;
    case 'page': noise(0.05, 0.4, 'bandpass', 1300, 0, 700, 1.5); tone(349, 0.04, 'triangle', 0.1); break;
    case 'on': tone(440, 0.06, 'triangle', 0.18); tone(587, 0.09, 'triangle', 0.2, 0.06); break;
    case 'off': tone(587, 0.06, 'triangle', 0.18); tone(440, 0.09, 'triangle', 0.18, 0.06); break;
    // «¿Seguro?»: dos toques que esperan respuesta.
    case 'sure': tone(294, 0.08, 'triangle', 0.26); tone(349, 0.12, 'triangle', 0.26, 0.1); break;
    case 'hint': tone(587, 0.12, 'sine', 0.09, 0, undefined, 0.02); tone(880, 0.2, 'sine', 0.08, 0.1, undefined, 0.02); break;
    // Elegir equipo: el motivo del juego con el instrumento y el paso de cada uno.
    case 'sign-alba': case 'sign-marea': case 'sign-forja': case 'sign-espinas': case 'sign-teatro': {
      const team = name.slice(5);
      SIGN[team].forEach((t, i) => play(k, TEAM_VOICE[team], MOTIF[i], now + t, i === 3 ? 0.7 : 0.16, team === 'marea' ? 0.5 : 0.8));
      break;
    }

    // De quién es el turno: el tuyo llama arriba; el del rival, abajo y tapado.
    case 'start': thud(82, 0.45, 0, 0.18); brass([147, 220, 294], 0.8, 0.07); break;
    case 'turn': thud(82, 0.4); metal(262, 0.25, 0, 0.3); bell(74, 0.5, 0.05); break;
    case 'rival': thud(73, 0.42, 0, 0.18); tone(147, 0.32, 'triangle', 0.2, 0.02, 131, 0.02); break;
    case 'intent': tone(220, 0.05, 'triangle', 0.13, 0, 175); break;
    // Sin acciones: dos campanas que bajan, el turno está listo para cerrarse.
    case 'spent': bell(69, 0.6); bell(62, 0.7, 0.16); break;
    case 'danger': tone(330, 0.24, 'triangle', 0.24, 0, undefined, 0.01); tone(349, 0.34, 'triangle', 0.26, 0.2, undefined, 0.01); thud(66, 0.35, 0.2); break;
    case 'draw': [0, 0.07, 0.14].forEach((t, i) => noise(0.04, 0.5, 'bandpass', 900 + i * 220, t, 600, 1.5)); break;
    case 'discard': noise(0.13, 1.2, 'bandpass', 330, 0, 262, 2.5); tone(284, 0.08, 'triangle', 0.23, 0.01, 233); tone(165, 0.08, 'triangle', 0.16, 0, 110); break;
    case 'refund': thud(196, 0.14, 0, 0.08); metal(494, 0.175, 0.02, 0.18); break;

    // Lo que llevan encima.
    case 'equip': thud(150, 0.16, 0, 0.08); metal(700, 0.085, 0.03, 0.1); break;
    case 'status-weak': tone(294, 0.14, 'triangle', 0.26, 0, 220); noise(0.05, 0.24, 'bandpass', 520); break;
    case 'status-poison': [0, 0.07, 0.13].forEach((t, i) => tone(220 + i * 45, 0.06, 'sine', 0.24, t, 330 + i * 60)); noise(0.12, 0.2, 'bandpass', 420); break;
    case 'status-shell': metal(392, 0.14, 0, 0.26); noise(0.05, 0.3, 'bandpass', 700); break;
    case 'status-scroll': noise(0.06, 0.4, 'bandpass', 1100, 0, 700); bell(69, 0.6, 0.04); break;
    case 'rune': bell(74, 0.5); bell(81, 0.35, 0.07); break;

    // Pisadas y caídas.
    case 'step': thud(66, 0.17, 0, 0.05); break;
    case 'push': noise(0.16, 0.7, 'bandpass', 420, 0, 240, 1.4); thud(73, 0.24, 0.11, 0.08); break;
    case 'deploy': thud(88, 0.5, 0, 0.16); noise(0.2, 1.2, 'bandpass', 560, 0, 300, 1.4); metal(330, 0.19, 0.01, 0.14); break;
    case 'stomp': thud(66, 0.52, 0, 0.15); noise(0.12, 0.24, 'lowpass', 320); break;
    // La figura tarda unas dos décimas en llegar al suelo.
    case 'ko': thud(66, 0.25, 0.15, 0.2); noise(0.16, 0.2, 'lowpass', 600, 0.16, 160); metal(262, 0.03, 0.17, 0.12); break;
    case 'expire': noise(0.36, 0.6, 'bandpass', 700, 0, 220, 1.2); tone(220, 0.34, 'sine', 0.16, 0, 110, 0.02); break;

    // Armas: aire y filo; el cuerpo del impacto lo pone «hit».
    case 'slash': noise(0.09, 0.3, 'bandpass', 1500, 0, 480, 2); tone(84, 0.13, 'triangle', 0.5, 0.06, 46); metal(560, 0.05, 0.06, 0.12); break;
    case 'bite': noise(0.05, 0.36, 'bandpass', 760); noise(0.05, 0.36, 'bandpass', 520, 0.06); tone(98, 0.1, 'square', 0.16, 0.02, 60); break;
    case 'arrow': tone(130, 0.08, 'triangle', 0.26, 0, 84); noise(0.1, 0.75, 'bandpass', 1200, 0, 480); metal(392, 0.1, 0.01, 0.07); break;
    case 'bullet': noise(0.07, 1.25, 'lowpass', 2400, 0, 400); tone(82, 0.1, 'triangle', 0.45, 0, 40); break;
    // El cuchillo silba y vibra.
    case 'knife': noise(0.12, 0.6, 'bandpass', 1600, 0, 900, 3); metal(587, 0.09, 0.02, 0.09); break;
    case 'harpoon': thud(110, 0.26, 0, 0.09); noise(0.13, 0.5, 'bandpass', 950, 0, 380); metal(420, 0.1, 0.04, 0.16); break;
    case 'mortar': thud(74, 1, 0, 0.2); noise(0.18, 1.8, 'bandpass', 330, 0, 262, 2.5); break;
    case 'bolt': noise(0.17, 0.7, 'bandpass', 900, 0, 260, 2); tone(392, 0.17, 'sawtooth', 0.16, 0, 131); break;
    case 'chain':
      for (let i = 0; i < 4; i++) tone(280 + Math.random() * 320, 0.04, 'square', 0.09, i * 0.035);
      noise(0.16, 0.24, 'bandpass', 1500, 0, 500);
      break;
    case 'spore': noise(0.28, 1.5, 'bandpass', 440, 0, 270, 2); tone(165, 0.14, 'triangle', 0.16, 0, 110); break;
    case 'wave': noise(0.34, 1.3, 'bandpass', 260, 0, 330, 2); tone(147, 0.24, 'triangle', 0.12, 0, 196, 0.03); break;
    case 'quake': tone(47, 0.42, 'sine', 0.6, 0, 26); thud(88, 0.34, 0, 0.16); noise(0.36, 0.4, 'lowpass', 380, 0, 70); break;
    case 'aoe': noise(0.42, 0.9, 'lowpass', 1500, 0, 120); tone(74, 0.36, 'triangle', 0.5, 0, 32); break;
    case 'hit': thud(98, 0.58, 0, 0.11); noise(0.06, 1.8, 'bandpass', 640, 0, 400, 1.2); metal(330, 0.15, 0, 0.06); break;
    case 'sting': tone(262, 0.12, 'sawtooth', 0.12, 0, 175); noise(0.09, 0.7, 'bandpass', 520, 0, 300, 2); break;

    // Cristal: piedra que se astilla.
    case 'crystalHit': thud(140, 0.3, 0, 0.1); metal(740, 0.17, 0, 0.15); noise(0.04, 0.4, 'bandpass', 1300); break;
    case 'crystalBreak':
      for (let i = 0; i < 7; i++) metal(520 + Math.random() * 1000, 0.115, i * 0.022, 0.1 + Math.random() * 0.1);
      noise(0.55, 1.6, 'bandpass', 1800, 0, 320, 0.7);
      tone(54, 0.55, 'sine', 0.5, 0, 27);
      thud(120, 0.24, 0.18);
      thud(88, 0.2, 0.29);
      break;
    case 'erosion': noise(0.5, 0.5, 'lowpass', 260, 0, 120); for (const t of [0, 0.09, 0.24]) metal(900 + Math.random() * 300, 0.05, t, 0.06); break;

    // Apoyo: un soplo grave, sin escalas.
    case 'heal': for (const f of [196, 294, 392]) tone(f, 0.32, 'triangle', 0.16, 0, undefined, 0.05); noise(0.18, 0.1, 'lowpass', 700); break;
    case 'revive': thud(74, 0.35); for (const f of [147, 294, 440]) tone(f, 0.48, 'triangle', 0.165, 0, undefined, 0.07); break;
    case 'victory': thud(62, 0.45, 0, 0.3); if (solo) brass([131, 196, 262, 330], 1.3, 0.085); break;
    case 'defeat': thud(52, 0.45, 0, 0.3); if (solo) brass([73, 110, 175], 0.85, 0.09); break;
  }
}
