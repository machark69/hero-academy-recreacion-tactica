// Efectos de sonido sintetizados con Web Audio API (sin archivos de audio).

type Sfx =
  | 'click' | 'select' | 'deny' | 'deploy' | 'step' | 'slash' | 'arrow' | 'bolt' | 'chain' | 'mortar' | 'bullet'
  | 'harpoon' | 'quake' | 'bite' | 'spore' | 'wave' | 'hit' | 'heal' | 'revive' | 'ko' | 'crystalHit' | 'crystalBreak'
  | 'equip' | 'aoe' | 'stomp' | 'turn' | 'victory' | 'defeat' | 'discard' | 'refund' | 'undo' | 'status';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  enabled = true;
  volume = 0.7;

  /**
   * Debe llamarse tras un gesto del usuario (requisito de los navegadores). Se llama en cada toque: además de crear
   * el contexto la primera vez, lo reanuda si el sistema lo pausó (en iOS queda «interrumpido» tras una llamada,
   * Siri o volver de segundo plano). Con el sonido apagado no crea nada, para no quitarle el audio a otra app.
   */
  unlock(): void {
    if (!this.enabled) return;
    if (this.ctx) {
      if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => undefined);
      return;
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    // Sonido «ambiente»: se mezcla con la música del jugador y respeta el interruptor de silencio (Safari 16.4+).
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'ambient';
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.volume;
    const comp = this.ctx.createDynamicsCompressor();
    this.master.connect(comp).connect(this.ctx.destination);
    const len = this.ctx.sampleRate;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }

  /** Activa o apaga el sonido. Al apagarlo se suspende el contexto y se libera la sesión de audio del sistema. */
  setEnabled(on: boolean): void {
    this.enabled = on;
    if (on) this.unlock();
    else if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend().catch(() => undefined);
  }

  setVolume(v: number): void {
    this.volume = v;
    if (this.master) this.master.gain.value = v;
  }

  private tone(freq: number, dur: number, type: OscillatorType, gain: number, at = 0, slideTo?: number, attack = 0.003): void {
    const c = this.ctx!;
    const t = c.currentTime + at;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private noise(dur: number, gain: number, filter: BiquadFilterType, freq: number, at = 0, freqTo?: number, q = 1): void {
    const c = this.ctx!;
    const t = c.currentTime + at;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = filter;
    f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    if (freqTo) f.frequency.exponentialRampToValueAtTime(freqTo, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master!);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  }

  /** Golpe seco: cuerpo grave que cae y un chasquido corto (lo que se oye en el altavoz de un móvil). */
  private thud(freq: number, gain: number, at = 0, dur = 0.13): void {
    this.tone(freq, dur, 'triangle', gain, at, freq * 0.5);
    this.noise(0.05, gain * 1.6, 'bandpass', freq * 4.5, at);
  }

  /** Metal golpeado: parciales que no forman nota y mueren enseguida. */
  private metal(freq: number, gain: number, at = 0, dur = 0.12): void {
    [1, 1.48, 2.12, 2.76].forEach((r, i) => this.tone(freq * r, dur * (1 - i * 0.18), 'triangle', gain / (1 + i * 0.6), at));
  }

  /** Metales graves: un solo acorde que se abre y se apaga. */
  private brass(freqs: number[], dur: number, gain: number): void {
    const c = this.ctx!;
    const t = c.currentTime;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(220, t);
    f.frequency.exponentialRampToValueAtTime(760, t + 0.12);
    f.frequency.exponentialRampToValueAtTime(180, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.06);
    g.gain.setValueAtTime(gain, t + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    f.connect(g).connect(this.master!);
    for (const freq of freqs) {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = freq;
      o.connect(f);
      o.start(t);
      o.stop(t + dur + 0.02);
    }
  }

  play(name: Sfx): void {
    if (!this.enabled || !this.ctx || !this.master || this.volume <= 0) return;
    if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => undefined);
    switch (name) {
      // Interfaz: piedra y madera, apenas un toque.
      case 'click': this.tone(440, 0.045, 'triangle', 0.2, 0, 380); this.noise(0.02, 0.14, 'bandpass', 700, 0, undefined, 2); break;
      case 'select': this.tone(349, 0.07, 'triangle', 0.32, 0, 277); this.noise(0.035, 0.55, 'bandpass', 640, 0, undefined, 2); break;
      case 'deny': this.thud(98, 0.3, 0, 0.1); break;
      case 'undo': this.tone(440, 0.06, 'triangle', 0.18, 0, 250); this.noise(0.05, 0.14, 'bandpass', 420, 0, 260); break;
      case 'discard': this.noise(0.13, 1.2, 'bandpass', 330, 0, 262, 2.5); this.tone(284, 0.08, 'triangle', 0.23, 0.01, 233); this.tone(165, 0.08, 'triangle', 0.16, 0, 110); break;
      case 'turn': this.thud(82, 0.4); this.metal(262, 0.25, 0, 0.3); break;
      case 'equip': this.thud(150, 0.16, 0, 0.08); this.metal(700, 0.085, 0.03, 0.1); break;
      case 'refund': this.thud(196, 0.14, 0, 0.08); this.metal(494, 0.175, 0.02, 0.18); break;
      case 'status': this.tone(294, 0.14, 'triangle', 0.26, 0, 220); this.noise(0.05, 0.24, 'bandpass', 520); break;
      // Pisadas y caídas.
      case 'step': this.thud(66, 0.17, 0, 0.05); break;
      case 'deploy': this.thud(88, 0.5, 0, 0.16); this.noise(0.2, 1.2, 'bandpass', 560, 0, 300, 1.4); this.metal(330, 0.19, 0.01, 0.14); break;
      case 'stomp': this.thud(66, 0.52, 0, 0.15); this.noise(0.12, 0.24, 'lowpass', 320); break;
      // La figura tarda unas dos décimas en llegar al suelo.
      case 'ko': this.thud(66, 0.25, 0.15, 0.2); this.noise(0.16, 0.2, 'lowpass', 600, 0.16, 160); this.metal(262, 0.03, 0.17, 0.12); break;
      // Armas: aire y filo; el cuerpo del impacto lo pone «hit».
      case 'slash': this.noise(0.09, 0.3, 'bandpass', 1500, 0, 480, 2); this.tone(84, 0.13, 'triangle', 0.5, 0.06, 46); this.metal(560, 0.05, 0.06, 0.12); break;
      case 'bite': this.noise(0.05, 0.36, 'bandpass', 760); this.noise(0.05, 0.36, 'bandpass', 520, 0.06); this.tone(98, 0.1, 'square', 0.16, 0.02, 60); break;
      case 'arrow': this.tone(130, 0.08, 'triangle', 0.26, 0, 84); this.noise(0.1, 0.75, 'bandpass', 1200, 0, 480); this.metal(392, 0.1, 0.01, 0.07); break;
      case 'bullet': this.noise(0.07, 1.25, 'lowpass', 2400, 0, 400); this.tone(82, 0.1, 'triangle', 0.45, 0, 40); break;
      case 'harpoon': this.thud(110, 0.26, 0, 0.09); this.noise(0.13, 0.5, 'bandpass', 950, 0, 380); this.metal(420, 0.1, 0.04, 0.16); break;
      case 'mortar': this.thud(74, 1, 0, 0.2); this.noise(0.18, 1.8, 'bandpass', 330, 0, 262, 2.5); break;
      case 'bolt': this.noise(0.17, 0.7, 'bandpass', 900, 0, 260, 2); this.tone(392, 0.17, 'sawtooth', 0.16, 0, 131); break;
      case 'chain':
        for (let i = 0; i < 4; i++) this.tone(280 + Math.random() * 320, 0.04, 'square', 0.09, i * 0.035);
        this.noise(0.16, 0.24, 'bandpass', 1500, 0, 500);
        break;
      case 'spore': this.noise(0.28, 1.5, 'bandpass', 440, 0, 270, 2); this.tone(165, 0.14, 'triangle', 0.16, 0, 110); break;
      case 'wave': this.noise(0.34, 1.3, 'bandpass', 260, 0, 330, 2); this.tone(147, 0.24, 'triangle', 0.12, 0, 196, 0.03); break;
      case 'quake': this.tone(47, 0.42, 'sine', 0.6, 0, 26); this.thud(88, 0.34, 0, 0.16); this.noise(0.36, 0.4, 'lowpass', 380, 0, 70); break;
      case 'aoe': this.noise(0.42, 0.9, 'lowpass', 1500, 0, 120); this.tone(74, 0.36, 'triangle', 0.5, 0, 32); break;
      case 'hit': this.thud(98, 0.58, 0, 0.11); this.noise(0.06, 1.8, 'bandpass', 640, 0, 400, 1.2); this.metal(330, 0.15, 0, 0.06); break;
      // Cristal: piedra que se astilla.
      case 'crystalHit': this.thud(140, 0.3, 0, 0.1); this.metal(740, 0.17, 0, 0.15); this.noise(0.04, 0.4, 'bandpass', 1300); break;
      case 'crystalBreak':
        for (let i = 0; i < 7; i++) this.metal(520 + Math.random() * 1000, 0.115, i * 0.022, 0.1 + Math.random() * 0.1);
        this.noise(0.55, 1.6, 'bandpass', 1800, 0, 320, 0.7);
        this.tone(54, 0.55, 'sine', 0.5, 0, 27);
        this.thud(120, 0.24, 0.18);
        this.thud(88, 0.2, 0.29);
        break;
      // Apoyo: un soplo grave, sin escalas.
      case 'heal': for (const f of [196, 294, 392]) this.tone(f, 0.32, 'triangle', 0.16, 0, undefined, 0.05); this.noise(0.18, 0.1, 'lowpass', 700); break;
      case 'revive': this.thud(74, 0.35); for (const f of [147, 294, 440]) this.tone(f, 0.48, 'triangle', 0.165, 0, undefined, 0.07); break;
      case 'victory': this.thud(62, 0.45, 0, 0.3); this.brass([98, 147, 196, 247], 1.3, 0.085); break;
      case 'defeat': this.thud(52, 0.45, 0, 0.3); this.brass([73, 110, 175], 0.85, 0.09); break;
    }
  }
}

export const audio = new AudioEngine();
export type { Sfx };
