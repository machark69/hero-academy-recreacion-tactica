// La música: lee la partitura compás a compás y la programa un poco por delante. Se carga aparte, tras abrir el juego.
import { MOOD, type Mood } from './mood';
import { BAR, bar, MENU_BARS, PIECES, tempo } from './score';
import { noiseBuffer, play, room, type Desk } from './synth';

export { sfx } from './sfx';
export { limiter, noiseBuffer } from './synth';

/** Cuánto por delante se programa, en segundos: de sobra para un tirón del móvil. */
const AHEAD = 0.7;
/** Segundos sin tocar nada hasta que calla la melodía. */
const STILL = 25;

/** Aire de cada mapa: agua, viento de mar y hojas. Frecuencia, filtro, vaivén y volumen. */
const AIR: Record<string, [BiquadFilterType, number, number, number]> = {
  vado: ['bandpass', 520, 0.16, 0.02],
  faro: ['bandpass', 300, 0.07, 0.034],
  jardin: ['bandpass', 1500, 0.11, 0.007],
};

export class Music {
  private mood: Mood = MOOD;
  /** Salida de la escena en curso: al cambiar de escena se funde y entra otra. */
  private desk: Desk | null = null;
  private stop: (() => void) | null = null;
  /** Se cierra con ventanas delante o cuando juega el rival. */
  private tone: BiquadFilterNode;
  /** Se aparta un momento con los golpes. */
  private aside: GainNode;
  private hold = 0;
  private depth = 1;
  private noise: AudioBuffer;
  private wet: ConvolverNode;
  private next = 0;
  private n = 0;
  private seed = 1;
  private timer = 0;

  constructor(private ctx: BaseAudioContext, out: AudioNode, private idle: () => number) {
    this.tone = ctx.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.tone.frequency.value = 9000;
    this.aside = ctx.createGain();
    this.tone.connect(this.aside).connect(out);
    this.wet = room(ctx);
    const g = ctx.createGain();
    g.gain.value = 0.5;
    this.wet.connect(g).connect(this.tone);
    this.noise = noiseBuffer(ctx, 4);
  }

  /** Arranca el reloj. En las pruebas no hace falta: se llama a `pump` a mano. */
  start(): void {
    if (this.timer) return;
    this.timer = window.setInterval(() => {
      if (this.ctx.state === 'running') this.pump(this.ctx.currentTime + AHEAD);
    }, 200);
  }

  halt(): void {
    this.stop?.();
    this.stop = this.desk = null;
    this.mood = MOOD;
    clearInterval(this.timer);
    this.timer = 0;
  }

  set(m: Mood): void {
    const was = this.mood;
    this.mood = m;
    const t = this.ctx.currentTime;
    if (m.scene !== was.scene || (m.scene === 'battle' && m.map !== was.map)) this.enter(t);
    this.tone.frequency.setTargetAtTime(m.dim ? 700 : m.hush && m.scene === 'battle' ? 2200 : 9000, t, 0.25);
  }

  /** Repite el tema del menú si ya se había acabado. */
  encore(): void {
    if (this.mood.scene === 'menu' && this.n > MENU_BARS) this.enter(this.ctx.currentTime);
  }

  private enter(t: number): void {
    this.stop?.();
    this.stop = this.desk = null;
    const { scene, map } = this.mood;
    if (scene === 'off') return;
    // Una escena nueva no espera a que pase el último golpe: el final tiene que oírse desde su primera nota.
    this.hold = 0;
    this.aside.gain.cancelScheduledValues(t);
    this.aside.gain.setTargetAtTime(1, t, 0.05);
    const out = this.ctx.createGain();
    // El menú y la partida entran sin prisa; el final, a tiempo.
    out.gain.setValueAtTime(0, t);
    out.gain.setTargetAtTime(1, t, scene === 'menu' || scene === 'battle' ? 0.4 : 0.02);
    out.connect(this.tone);
    out.connect(this.wet);
    this.desk = { ctx: this.ctx, out, noise: this.noise };
    this.n = 0;
    this.seed = 1 + Math.floor(Math.random() * 1e6);
    this.next = t + 0.12;
    const air = scene === 'battle' ? this.air(map in PIECES ? map : 'vado', out) : null;
    this.stop = () => {
      const now = this.ctx.currentTime;
      out.gain.setTargetAtTime(0, now, 0.18);
      air?.forEach((a) => a.stop(now + 1.2));
      if (this.timer) window.setTimeout(() => out.disconnect(), 1500);
    };
  }

  private air(map: string, out: AudioNode): AudioScheduledSourceNode[] {
    const [type, freq, rate, level] = AIR[map];
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = 0.8;
    const g = this.ctx.createGain();
    g.gain.value = level;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const wave = this.ctx.createOscillator();
    wave.frequency.value = rate;
    const swell = this.ctx.createGain();
    swell.gain.value = level * 0.6;
    wave.connect(swell).connect(g.gain);
    src.connect(f).connect(g).connect(out);
    src.start();
    wave.start();
    return [src, wave];
  }

  /** La música se aparta un momento: poco con un golpe, dos segundos al romperse un cristal. */
  duck(level: number, hold: number): void {
    const p = this.aside.gain;
    const t = this.ctx.currentTime;
    // Un golpe flojo no devuelve la música que uno más fuerte acaba de callar.
    if (t < this.hold && level > this.depth) return;
    this.hold = t + hold;
    this.depth = level;
    p.cancelScheduledValues(t);
    p.setTargetAtTime(level, t, 0.03);
    p.setTargetAtTime(1, t + hold, 0.35);
  }

  /** Programa todos los compases que empiezan antes de `until`. */
  pump(until: number): void {
    if (!this.desk) return;
    // Si el sistema durmió la página, se sigue desde ahora en vez de soltar de golpe lo atrasado.
    if (this.next < this.ctx.currentTime) this.next = this.ctx.currentTime + 0.05;
    while (this.next < until) {
      const beat = 60 / tempo(this.mood);
      for (const x of bar(this.n, this.mood, this.seed, this.idle() > STILL)) play(this.desk, x.i, x.n, this.next + x.at * beat, x.d * beat, x.v);
      this.n++;
      this.next += BAR * beat;
    }
  }
}
