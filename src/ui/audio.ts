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

  private tone(freq: number, dur: number, type: OscillatorType, gain: number, at = 0, slideTo?: number): void {
    const c = this.ctx!;
    const t = c.currentTime + at;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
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
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master!);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  }

  play(name: Sfx): void {
    if (!this.enabled || !this.ctx || !this.master || this.volume <= 0) return;
    if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => undefined);
    switch (name) {
      case 'click': this.tone(660, 0.05, 'triangle', 0.18); break;
      case 'select': this.tone(520, 0.06, 'triangle', 0.18); this.tone(780, 0.08, 'triangle', 0.16, 0.05); break;
      case 'deny': this.tone(160, 0.14, 'square', 0.08); break;
      case 'undo': this.tone(700, 0.07, 'triangle', 0.14, 0, 420); break;
      case 'discard': this.noise(0.18, 0.18, 'bandpass', 900, 0, 300); this.tone(300, 0.1, 'sine', 0.12, 0.05); break;
      case 'deploy':
        this.tone(220, 0.25, 'triangle', 0.22, 0, 660);
        this.noise(0.25, 0.15, 'lowpass', 1800, 0.05, 300);
        this.tone(880, 0.18, 'sine', 0.1, 0.18);
        break;
      case 'step': this.noise(0.06, 0.12, 'lowpass', 600); this.tone(110, 0.05, 'sine', 0.12); break;
      case 'slash': this.noise(0.16, 0.35, 'bandpass', 3000, 0, 500, 2); this.tone(120, 0.14, 'sine', 0.35, 0.08, 60); break;
      case 'arrow': this.noise(0.14, 0.2, 'highpass', 4000, 0, 1500); this.tone(180, 0.08, 'square', 0.12, 0.14); break;
      case 'bolt': this.tone(1200, 0.25, 'sawtooth', 0.08, 0, 300); this.tone(1800, 0.2, 'sine', 0.08, 0.02, 600); break;
      case 'chain':
        for (let i = 0; i < 6; i++) this.tone(400 + Math.random() * 1400, 0.05, 'square', 0.06, i * 0.035);
        this.noise(0.25, 0.12, 'highpass', 2500);
        break;
      case 'mortar': this.tone(1400, 0.35, 'sine', 0.06, 0, 500); this.noise(0.5, 0.4, 'lowpass', 900, 0.32, 80); this.tone(70, 0.4, 'sine', 0.4, 0.32, 35); break;
      case 'bullet': this.noise(0.08, 0.45, 'highpass', 2000); this.tone(90, 0.12, 'sine', 0.3, 0, 45); break;
      case 'harpoon': this.noise(0.18, 0.2, 'bandpass', 1500, 0, 600); this.tone(1500, 0.12, 'triangle', 0.1, 0.16); this.tone(2200, 0.1, 'triangle', 0.06, 0.18); break;
      case 'quake': this.tone(55, 0.6, 'sine', 0.5, 0, 30); this.noise(0.6, 0.35, 'lowpass', 300, 0, 60); break;
      case 'bite': this.noise(0.07, 0.35, 'bandpass', 1200, 0); this.noise(0.07, 0.35, 'bandpass', 900, 0.08); this.tone(140, 0.12, 'square', 0.12, 0.02); break;
      case 'spore': this.noise(0.4, 0.2, 'lowpass', 700, 0, 200); for (let i = 0; i < 4; i++) this.tone(500 + i * 120, 0.06, 'sine', 0.06, 0.05 + i * 0.06); break;
      case 'wave': this.noise(0.5, 0.18, 'bandpass', 500, 0, 1800, 3); this.tone(300, 0.4, 'sine', 0.08, 0, 520); break;
      case 'hit': this.tone(140, 0.12, 'sine', 0.35, 0, 70); this.noise(0.08, 0.2, 'lowpass', 1500); break;
      case 'crystalHit': this.tone(1600, 0.25, 'sine', 0.12); this.tone(2400, 0.2, 'sine', 0.08, 0.02); this.noise(0.1, 0.15, 'highpass', 3000); break;
      case 'heal': [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.25, 'sine', 0.12, i * 0.06)); break;
      case 'revive': [392, 523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.35, 'triangle', 0.13, i * 0.07)); this.noise(0.5, 0.08, 'highpass', 4000, 0.1); break;
      case 'ko': this.tone(400, 0.45, 'sawtooth', 0.12, 0, 80); this.tone(80, 0.25, 'sine', 0.35, 0.3, 40); break;
      case 'crystalBreak':
        for (let i = 0; i < 10; i++) this.tone(1800 + Math.random() * 2600, 0.3 + Math.random() * 0.3, 'sine', 0.08, Math.random() * 0.25);
        this.noise(0.9, 0.45, 'highpass', 2500, 0, 600);
        this.tone(60, 0.9, 'sine', 0.5, 0, 30);
        break;
      case 'equip': this.tone(1300, 0.08, 'square', 0.07); this.tone(1950, 0.15, 'triangle', 0.08, 0.05); break;
      case 'aoe': this.noise(0.7, 0.5, 'lowpass', 2500, 0, 120); this.tone(90, 0.6, 'sawtooth', 0.15, 0, 40); break;
      case 'stomp': this.tone(90, 0.2, 'sine', 0.4, 0, 45); this.noise(0.15, 0.3, 'lowpass', 500); break;
      case 'status': this.tone(880, 0.1, 'sine', 0.1); this.tone(660, 0.12, 'sine', 0.1, 0.06); break;
      case 'refund': [784, 988, 1175].forEach((f, i) => this.tone(f, 0.15, 'triangle', 0.12, i * 0.05)); break;
      case 'turn': this.tone(587, 0.18, 'triangle', 0.15); this.tone(880, 0.3, 'triangle', 0.15, 0.12); break;
      case 'victory':
        [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this.tone(f, i === 5 ? 0.8 : 0.2, 'sawtooth', 0.09, i * 0.14));
        [262, 330, 392].forEach((f) => this.tone(f, 1.2, 'triangle', 0.1, 0.7));
        break;
      case 'defeat': [392, 349, 311, 262].forEach((f, i) => this.tone(f, 0.45, 'triangle', 0.13, i * 0.22)); break;
    }
  }
}

export const audio = new AudioEngine();
export type { Sfx };
