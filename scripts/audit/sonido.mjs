// Lo que se puede medir del sonido sin oídos. Que guste o no solo lo dice una persona: esto detecta averías.
//
//   node scripts/audit/sonido.mjs [carpeta-construida=dist] [--wav carpeta]
//
// 1. Cada efecto y cada ambiente, tocados por el propio juego en un contexto sin altavoz: nivel, picos y si se oirían en
//    el altavoz de un móvil (que apenas da nada por debajo de 300 Hz). 2. Quince minutos seguidos de música por mapa.
// 3. El juego de verdad: cada botón suena y la música cambia con la partida. 4. Apagado es apagado.
// Las tres partes van a la vez, cada una en su navegador.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fixture, open, serve, sleep, VIEWPORTS, waitReady } from './lib.mjs';

const args = process.argv.slice(2);
const wav = args.includes('--wav') ? args[args.indexOf('--wav') + 1] : null;
const dist = args[0] && !args[0].startsWith('--') ? args[0] : 'dist';
const chunk = readdirSync(join(dist, 'assets')).find((f) => /^music-.*\.js$/.test(f));
const names = [...readFileSync('src/ui/audio.ts', 'utf8').split('export type Sfx =')[1].split(';')[0].matchAll(/'([\w-]+)'/g)].map((m) => m[1]);

let fail = 0;
const check = (ok, text) => {
  if (!ok) fail++;
  console.log(`${ok ? 'OK ' : 'ERR'} ${text}`);
};
const db = (v) => (v > 0 ? 20 * Math.log10(v) : -99);
const f1 = (v) => v.toFixed(1).padStart(6);

const site = await serve(dist);

/** Cada ambiente: nombre, qué pasa y cuántos segundos se escucha. */
const SCENES = [
  ['menú', { scene: 'menu' }, 50], ['vado, tranquilo', {}, 60], ['vado, combate', { heat: 1 }, 60], ['faro, combate', { map: 'faro', team: 'marea', heat: 1 }, 60],
  ['jardín, combate', { map: 'jardin', team: 'espinas', heat: 1 }, 60], ['faro, teatro', { map: 'faro', team: 'teatro', heat: 1 }, 60], ['forja, cristal caído', { team: 'forja', heat: 2 }, 60], ['mi cristal casi roto', { heat: 2, threat: true }, 60],
  ['el suyo casi roto', { heat: 2, edge: true }, 60], ['turno del rival', { heat: 1, hush: true }, 60], ['victoria', { scene: 'win' }, 12], ['derrota', { scene: 'lose', team: 'marea' }, 16],
];

/** Una página que toca cosas en un contexto sin altavoz y mide lo que sale. */
async function studio() {
  const quiet = await open(site.url, { viewport: VIEWPORTS.movil });
  await quiet.page.evaluate(async (url) => {
    const kit = await import(url);
    const mood = { scene: 'battle', map: 'vado', team: 'alba', heat: 0, threat: false, edge: false, hush: false, dim: false };
    window.__render = async ({ sfx = [], music = null, secs, full = false }) => {
      const rate = 24000;
      const ctx = new OfflineAudioContext(1, Math.round(rate * secs), rate);
      const out = kit.limiter(ctx);
      const bus = (v) => {
        const g = ctx.createGain();
        g.gain.value = v;
        g.connect(out);
        return g;
      };
      // Los volúmenes con los que llega el juego.
      if (music) {
        const m = new kit.Music(ctx, bus(0.6 * 0.55), () => 0);
        m.set({ ...mood, ...music });
        // Poco a poco, como en el juego: programarlo todo de golpe falsea lo que cuesta.
        m.pump(1.7);
        for (let t = 1; t < secs; t++) void ctx.suspend(t).then(() => (m.pump(t + 1.7), ctx.resume()));
      }
      const desk = { ctx, out: bus(0.7), noise: kit.noiseBuffer(ctx, 1.5) };
      for (const n of sfx) kit.sfx(desk, n, false);
      const t0 = performance.now();
      const d = (await ctx.startRendering()).getChannelData(0);
      const took = (performance.now() - t0) / 1000;
      // Nivel del medio segundo más fuerte, y el mismo sin graves (paso alto de 300 Hz, dos polos).
      let peak = 0, bad = 0;
      const win = Math.round(rate * 0.4);
      const loudest = (x) => {
        let s = 0, best = 0;
        for (let i = 0; i < x.length; i++) {
          s += x[i] * x[i] - (i >= win ? x[i - win] * x[i - win] : 0);
          if (s > best) best = s;
        }
        return Math.sqrt(best / win);
      };
      const hp = new Float32Array(d.length);
      const a = 1 / (1 + (2 * Math.PI * 300) / rate);
      let x1 = 0, y1 = 0, z1 = 0, sum = 0, silent = 0, run = 0;
      for (let i = 0; i < d.length; i++) {
        const v = d[i];
        if (!Number.isFinite(v)) bad++;
        peak = Math.max(peak, Math.abs(v));
        sum += v * v;
        if (Math.abs(v) < 0.0005) run++;
        else run = 0;
        silent = Math.max(silent, run);
        const y = a * (y1 + v - x1);
        hp[i] = a * (z1 + y - y1);
        x1 = v; y1 = y; z1 = hp[i];
      }
      let end = d.length - 1;
      while (end > 0 && Math.abs(d[end]) < 0.001) end--;
      return { peak, bad, loud: loudest(d), phone: loudest(hp), avg: Math.sqrt(sum / d.length), dur: end / rate, silent: silent / rate, took, data: full ? Array.from(d, (v) => Math.round(Math.max(-1, Math.min(1, v)) * 32767)) : null };
    };
  }, `${site.url}assets/${chunk}`);
  return { render: (o) => quiet.page.evaluate((x) => window.__render(x), o), close: () => quiet.browser.close() };
}

async function measure() {
  const { render, close } = await studio();

  // ── Efectos ──
  const LOUD = ['hit', 'crystalHit', 'crystalBreak', 'quake', 'mortar', 'aoe', 'deploy', 'stomp'];
  const SOFT = ['click', 'open', 'close', 'page', 'on', 'off', 'intent', 'hint', 'undo', 'step', 'draw'];
  const level = {};
  console.log('efecto            nivel   móvil   pico  dura');
  for (const n of names) {
    const r = await render({ sfx: [n], secs: 2.6 });
    level[n] = r;
    console.log(`  ${n.padEnd(14)} ${f1(db(r.loud))}  ${f1(db(r.phone))} ${f1(db(r.peak))}  ${r.dur.toFixed(2)} s`);
  }
  const mean = (l) => l.reduce((a, n) => a + db(level[n].loud), 0) / l.length;
  check(names.every((n) => level[n].loud > 0 && !level[n].bad), `los ${names.length} efectos suenan`);
  check(names.every((n) => db(level[n].peak) < -1), 'ningún efecto pasa de −1 dB');
  check(mean(LOUD) - mean(SOFT) >= 8, `los golpes (${mean(LOUD).toFixed(1)} dB) mandan sobre la interfaz (${mean(SOFT).toFixed(1)} dB)`);
  const deaf = names.filter((n) => db(level[n].phone) < -58);
  check(deaf.length === 0, `todos dejan algo por encima de 300 Hz para el altavoz del móvil${deaf.length ? `: ${deaf}` : ''}`);
  const crowd = await render({ sfx: ['crystalBreak', 'hit', 'crystalHit', 'quake', 'chain', 'aoe', 'ko', 'danger'], music: { heat: 2, threat: true, edge: true }, secs: 6 });
  check(db(crowd.peak) < -0.5, `ocho golpes a la vez sobre la música más densa no saturan (${db(crowd.peak).toFixed(1)} dB)`);

  // ── Música ──
  console.log('ambiente                    nivel   móvil   pico');
  const scene = {};
  for (const [n, m, secs] of SCENES) {
    const r = await render({ music: m, secs, full: !!wav });
    scene[n] = r;
    if (wav) save(n, r.data);
    console.log(`  ${n.padEnd(24)} ${f1(db(r.loud))}  ${f1(db(r.phone))} ${f1(db(r.peak))}`);
  }
  const battle = SCENES.filter(([, m]) => !m.scene).map(([n]) => scene[n]);
  const top = Math.max(...battle.map((r) => db(r.loud)));
  check(Object.values(scene).every((r) => r.loud > 0 && !r.bad && db(r.peak) < -1), 'todos los ambientes suenan y ninguno pasa de −1 dB');
  check(battle.every((r) => db(r.phone) > -58), 'la música de partida se oye en el altavoz de un móvil');
  check(db(level.hit.peak) - top >= 6, `un golpe sobresale de la música (${db(level.hit.peak).toFixed(1)} de pico frente a ${top.toFixed(1)} dB)`);
  check(db(scene['turno del rival'].avg) < db(scene['vado, combate'].avg), 'en el turno del rival hay menos música que en el propio');
  await close();
}

async function long(map) {
  const { render, close } = await studio();
  const r = await render({ music: { map, heat: 2 }, secs: 900 });
  await close();
  check(!r.bad && db(r.peak) < -1 && r.silent < 8 && r.took < 900 * 0.08, `${map}: 15 minutos seguidos, pico ${db(r.peak).toFixed(1)} dB, hueco más largo ${r.silent.toFixed(1)} s, cuesta un ${((r.took / 900) * 100).toFixed(1)} % de un núcleo`);
}

/** Guarda una grabación de `render({ full: true })` como WAV mono de 16 bits. */
function save(name, d) {
  const b = Buffer.alloc(44 + d.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + d.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(24000, 24); b.writeUInt32LE(48000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(d.length * 2, 40);
  d.forEach((v, i) => b.writeInt16LE(v, 44 + i * 2));
  mkdirSync(wav, { recursive: true });
  writeFileSync(join(wav, `${name.replace(/[^\p{L}]+/gu, '-')}.wav`), b);
}

// ── En el juego ──
const PLAYER = { viewport: VIEWPORTS.movil, settings: { sound: true, music: true, fast: true } };

/** Apunta cada sonido y cada ambiente que pide el juego. */
async function listen(o) {
  const g = await open(site.url, o);
  await g.page.evaluate(() => {
    const a = window.__audio;
    const play = a.play.bind(a);
    const feel = a.feel.bind(a);
    Object.assign(window, { __heard: [], __moods: [] });
    a.play = (n) => (window.__heard.push(n), play(n));
    a.feel = (m) => (feel(m), window.__moods.push(a.mood));
  });
  const heard = () => g.page.evaluate(() => window.__heard.splice(0));
  const mood = () => g.page.evaluate(() => window.__audio.mood);
  const mute = [];
  const tap = async (sel, what = sel) => {
    await heard();
    await g.press(sel);
    await sleep(120);
    const h = await heard();
    if (!h.length) mute.push(what);
    return h;
  };
  return { ...g, heard, mood, mute, tap };
}

async function screens() {
  const { browser, page, errors, press, tap, mood, mute } = await listen(PLAYER);
  await tap('[data-act="rules"]');
  for (const t of ['alba', 'rules', 'teatro']) await tap(`[data-tab="${t}"]`);
  await tap('[data-unit]');
  await tap('[data-act="dlg-ok"]');
  await tap('[data-act="done"]');
  await tap('[data-act="settings"]');
  for (const s of ['hints', 'hints', 'music', 'music', 'fast', 'fast']) await tap(`[data-setting="${s}"]`, `ajuste ${s}`);
  await tap('[data-act="licenses"]');
  await tap('[data-act="dlg-ok"]');
  await tap('[data-act="back"]');
  check((await mood()).scene === 'menu', 'fuera de la partida suena el tema');
  await tap('[data-act="play"]');
  const signs = [];
  for (const f of ['marea', 'forja', 'espinas', 'teatro', 'alba']) signs.push(...(await tap(`[data-faction="${f}"]`)));
  check(new Set(signs.filter((s) => s.startsWith('sign-'))).size === 5, 'cada equipo tiene su firma al elegirlo');
  const start = await tap('[data-act="go"]');
  await waitReady(page);
  check(start.includes('start') && (await mood()).scene === 'battle', 'al empezar suena la llamada y entra la música de la partida');
  await tap('[data-act="menu"]');
  check((await mood()).dim, 'con la pausa abierta, la música se aparta');
  for (const s of ['sound', 'sound', 'music', 'music', 'log', 'surrender', 'resume']) await tap(`.pause [data-act="${s}"]`, `pausa ${s}`);
  check(!(await mood()).dim, 'y vuelve al cerrarla');
  const state = () => page.evaluate(() => window.__audio.ctx.state);
  check((await state()) === 'running', 'el audio está en marcha');
  await tap('[data-act="menu"]');
  await tap('.pause [data-act="rules"]');
  await tap('[data-act="done"]');
  await waitReady(page);
  check(!(await mood()).dim, 'y al volver de mirar las reglas');
  await tap('[data-act="menu"]');
  await tap('[data-act="quit"]');
  check(mute.length === 0, `todos los botones suenan${mute.length ? `; mudos: ${mute.join(', ')}` : ''}`);
  // Salir enseguida de volver, y nadie delante.
  await page.evaluate(() => (window.__audio.wake(), window.__audio.sleep()));
  await sleep(200);
  check((await state()) === 'suspended', 'ocultar el juego lo calla aunque acabe de volver');
  // El final que llega en el turno del rival no suena tapado, y un golpe flojo no devuelve la música que calló un cristal roto.
  const [tone, aside] = await page.evaluate(async () => {
    const a = window.__audio;
    a.wake();
    a.feel({ scene: 'lose', hush: true });
    a.play('crystalBreak');
    a.play('hit');
    await new Promise((r) => setTimeout(r, 1300));
    const now = [a.music.tone.frequency.value, a.music.aside.gain.value];
    a.feel({ scene: 'menu', hush: false });
    return now;
  });
  check(tone > 8000, 'la derrota no suena tapada');
  check(aside < 0.1, 'al romperse un cristal, la música calla de verdad');
  await press('[data-act="settings"]');
  const named = await page.$$eval('[role="switch"]', (l) => l.every((b) => b.getAttribute('aria-label') || b.getAttribute('aria-labelledby')));
  check(named, 'todos los interruptores tienen nombre');
  await page.evaluate(() => (window.__audio.touched -= 130_000));
  await sleep(5300);
  check((await state()) === 'suspended', 'a los dos minutos sin tocar nada, el audio se duerme');
  await press('[data-setting="sound"]');
  await press('[data-setting="music"]');
  await sleep(300);
  check((await state()) === 'suspended', 'con sonido y música apagados el audio se detiene');
  check(errors.length === 0, `sin errores en la consola${errors.length ? `: ${errors.slice(0, 3).join(' | ')}` : ''}`);
  await browser.close();
  const old = await open(site.url, { settings: { sound: false } });
  await old.press('[data-act="settings"]');
  check((await old.page.evaluate(() => window.__audio.ctx)) === null, 'quien ya tenía el sonido apagado no oye música al actualizar');
  await old.press('[data-setting="music"]');
  await sleep(300);
  check((await old.page.evaluate(() => window.__audio.ctx?.state)) === 'running', 'y si la enciende, suena al momento');
  await old.browser.close();
}

/** Un final reñido: un cristal mío casi roto y uno suyo ya caído. La IA dice qué tocar, y se toca como una persona. */
async function duel() {
  const save = JSON.parse(fixture('partida-media.json'));
  // Propio, suyo, propio, suyo.
  save.state.crystals.forEach((c, i) => (c.hp = [1300, 0, 4100, 2600][i]));
  const { browser, page, errors, press, heard, mood, tap, mute } = await listen({ ...PLAYER, save });
  await tap('[data-act="continue"]');
  const all = new Set();
  const cell = (x, y) => `.cell[data-x="${x}"][data-y="${y}"]`;
  const look = () => page.evaluate(() => ({ ready: window.__cristalia.ready(), over: window.__cristalia.overlay() }));
  const t0 = Date.now();
  let over = false;
  while (!over && Date.now() - t0 < 150_000) {
    const st = await look();
    if (st.over === 'result') over = true;
    else if (!st.ready) await sleep(40);
    else {
      const a = (await page.evaluate(() => (window.__cristalia.state().ap ? window.__cristalia.plan() : [])))[0] ?? { type: 'end' };
      if (a.type === 'end') {
        await press('[data-act="end"]');
        await sleep(500);
        if ((await look()).ready) await press('[data-act="end"]').catch(() => undefined);
      } else {
        const pick = await page.evaluate((x) => {
          const u = 'unit' in x && window.__cristalia.state().units.find((v) => v.id === x.unit);
          const sel = window.__cristalia.sel();
          if (!u) return { hand: x.hand };
          return sel.kind === 'unit' && sel.id === u.id ? null : { x: u.x, y: u.y };
        }, a);
        if (pick) await press(pick.hand === undefined ? cell(pick.x, pick.y) : `[data-hand="${pick.hand}"]`);
        await press(a.type === 'discard' ? '[data-act="discard"]' : cell(a.x, a.y));
        if (await page.locator('[data-act="confirm"]').count()) {
          await sleep(270);
          await press('[data-act="confirm"]').catch(() => undefined);
        }
      }
    }
    for (const h of await heard()) all.add(h);
  }
  check(over, 'la partida llega al final');
  const need = ['select', 'step', 'hit', 'ko', 'turn', 'rival', 'intent', 'spent', 'crystalHit'];
  const miss = need.filter((n) => !all.has(n));
  check(!miss.length, `en ella se oyeron ${all.size} sonidos distintos: ${[...all].join(', ')}${miss.length ? `; FALTAN ${miss}` : ''}`);
  check(all.has('victory') || all.has('defeat'), 'y el final');
  const moods = await page.evaluate(() => window.__moods);
  check(moods.some((m) => m.hush) && moods.some((m) => m.heat === 2 && m.threat) && ['win', 'lose'].includes((await mood()).scene), 'la música siguió la partida: turno del rival, cristal en peligro y final');
  await tap('[data-act="stats"]');
  await tap('[data-act="to-menu"]');
  check(!mute.length && !errors.length, `sin botones mudos ni errores${mute.length || errors.length ? `: ${[...mute, ...errors.slice(0, 3)].join(' | ')}` : ''}`);
  await browser.close();
}

await Promise.all([measure(), screens(), duel()]);
await Promise.all(['vado', 'faro', 'jardin'].map(long));
await site.close();
console.log(fail ? `\n${fail} fallos` : '\nTodo bien. Medido, no escuchado: si gusta o molesta solo lo dice una persona.');
process.exit(fail ? 1 : 0);
