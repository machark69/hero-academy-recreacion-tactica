// El tablero en perspectiva se juega bien: cada losa responde en su centro y cada figura en su cuerpo, la del fondo se
// puede tocar, y con los trece de cada bando apretados ninguna cara queda tapada ni ninguna barra de vida cae sobre otra
// figura. Y mandan los personajes: miden bastante más que un cristal y que su losa.
//
//   node scripts/audit/tablero.mjs [carpeta-construida=dist] [carpeta-de-capturas]
import { mkdirSync, readFileSync } from 'node:fs';
import { fixture, open, serve, settle, waitReady } from './lib.mjs';

const [dist = 'dist', shots] = process.argv.slice(2);
if (shots) mkdirSync(shots, { recursive: true });
const SIZES = [[390, 844], [844, 390], [320, 568], [667, 375], [820, 1180], [1280, 800]];
const UNITS = { alba: ['guardian', 'ballestera', 'clariga', 'heraldo', 'paladina'], marea: ['coloso', 'arponera', 'sirena', 'hechicera', 'leviatan'], forja: ['automata', 'mosquetera', 'mecanica', 'morterista', 'coloso'], espinas: ['bestia', 'cazadora', 'druida', 'micomante', 'fiera'], teatro: ['forzudo', 'cuchillera', 'titiritera', 'ilusionista', 'arlequin'] };
const TEAMS = Object.keys(UNITS);
/** Cara (el centro de su retrato) y tronco (alrededor de su eje) de cada figura, en fracciones de su imagen. */
const FACE = Object.fromEntries(
  [...readFileSync(new URL('../../src/ui/puppets.ts', import.meta.url), 'utf8').matchAll(/^ {2}(\w+): fig\((\d+), (\d+), \d+, \d+, \[(-?\d+), (-?\d+), (\d+)\]\)/gm)].map(([, id, w, axis, x, y, side]) => [
    id,
    { face: [(+x + side * 0.32) / w, (+y + side * 0.25) / 360, (+x + side * 0.68) / w, (+y + side * 0.62) / 360], core: [axis / w - 0.2, 0.1, axis / w + 0.2, 0.85] },
  ]),
);

/** Partida con las trece unidades de cada bando ocupando sus tres columnas, sanas a medias o malheridas (dobladas). */
function full(blue, red, hp = 600) {
  const save = JSON.parse(fixture('partida-media.json'));
  const s = save.state ?? save;
  const taken = new Set(s.crystals.map((c) => `${c.x},${c.y}`));
  s.units = [];
  [blue, red].forEach((team, owner) => {
    s.players[owner] = { ...s.players[owner], faction: team, hand: [], bag: [] };
    const roster = [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 4].map((k) => `${team}_${UNITS[team][k]}`);
    for (let y = 0; y < 5; y++) for (let c = 0; c < 3; c++) {
      const x = owner ? 8 - c : c;
      if (!taken.has(`${x},${y}`)) s.units.push({ id: 100 + s.units.length, def: roster.pop(), owner, x, y, hp, maxHp: 1000, ko: false, koTurn: 0, items: [], scroll: 0, shell: false, weak: false, poison: 0, poisonDmg: 0 });
    }
  });
  s.nextId = 500;
  return save;
}

const srv = await serve(dist);
let fail = 0;
const jobs = SIZES.flatMap(([w, h], i) => (i < 2 ? TEAMS.flatMap((t, k) => [600, 250].map((hp) => [w, h, t, TEAMS[(k + 1) % 5], hp])) : [[w, h, TEAMS[i % 5], 'teatro']]));
const run = async ([w, h, blue, red, hp]) => {
  const { browser, page, press, errors } = await open(srv.url, { viewport: { width: w, height: h, touch: w < 1000 }, save: full(blue, red, hp), scale: shots ? 2 : 1 });
  await press('[data-act="continue"]');
  await waitReady(page);
  await settle(page);
  const r = await page.evaluate(([FACE, standing]) => {
    const out = [];
    const box = (e) => e.getBoundingClientRect();
    const hit = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    const area = (a) => (a.right - a.left) * (a.bottom - a.top);
    const part = (b, [x0, y0, x1, y1]) => ({ left: b.left + b.width * x0, right: b.left + b.width * x1, top: b.top + b.height * y0, bottom: b.top + b.height * y1 });
    /** Lo mismo con una figura, que puede ir girada o doblada: las esquinas pasan por sus giros. */
    const turned = (img, [x0, y0, x1, y1]) => {
      const m = img.getScreenCTM();
      const at = (k) => +img.getAttribute(k);
      const c = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => new DOMPoint(at('x') + at('width') * x, at('y') + at('height') * y).matrixTransform(m));
      return { left: Math.min(...c.map((p) => p.x)), right: Math.max(...c.map((p) => p.x)), top: Math.min(...c.map((p) => p.y)), bottom: Math.max(...c.map((p) => p.y)) };
    };
    const touch = (x, y) => { const p = window.__cristalia.touch(x, y); return p ? `${p.x},${p.y}` : 'nada'; };
    const state = window.__cristalia.state();
    let small = [999, 999];
    const cells = [...document.querySelectorAll('.cell')];
    for (const c of cells) {
      const b = box(c);
      small = [Math.min(small[0], b.width), Math.min(small[1], b.height)];
      const at = touch((b.left + b.right) / 2, (b.top + b.bottom) / 2);
      // Si en esa losa no hay nadie, la cabeza que la tapa es de quien está delante.
      const taken = [...state.units, ...state.crystals].some((o) => `${o.x},${o.y}` === `${c.dataset.x},${c.dataset.y}`);
      if (at !== `${c.dataset.x},${c.dataset.y}` && (taken || at === 'nada')) out.push(`tocar el centro de ${c.dataset.x},${c.dataset.y} da en ${at}`);
    }
    if (cells.length !== 45) out.push(`hay ${cells.length} losas`);
    const figs = [...document.querySelectorAll('.piece.unit')].map((el) => {
      const u = state.units.find((v) => v.id === +el.dataset.uid);
      const img = el.querySelector('image');
      return { u, z: +getComputedStyle(el).zIndex || 0, tall: box(img).height, face: turned(img, FACE[u.def].face), core: turned(img, FACE[u.def].core) };
    });
    const crystals = [...document.querySelectorAll('.piece.crystal')].map((el) => ({ z: +getComputedStyle(el).zIndex || 0, tall: box(el.querySelector('svg')).height * 0.81, b: part(box(el.querySelector('svg')), [0.2, 0.22, 0.8, 0.9]) }));
    const bars = [...document.querySelectorAll('.hp')].filter((e) => e.getClientRects().length).map(box);
    const mean = (l) => l.reduce((a, b) => a + b.tall, 0) / l.length;
    // La talla se mide de pie: malherida va doblada a propósito.
    if (standing && mean(figs) < mean(crystals) * 1.5) out.push(`las figuras solo miden ${(mean(figs) / mean(crystals)).toFixed(2)} veces un cristal`);
    const tile = cells.reduce((a, c) => a + box(c).height, 0) / cells.length;
    if (standing && mean(figs) < tile * 1.4) out.push(`las figuras miden ${(mean(figs) / tile).toFixed(2)} losas`);
    for (const f of figs) {
      const at = touch((f.core.left + f.core.right) / 2, f.core.bottom - (f.core.bottom - f.core.top) * 0.15);
      if (at !== `${f.u.x},${f.u.y}`) out.push(`tocar el cuerpo de ${f.u.def} (${f.u.x},${f.u.y}) da en ${at}`);
    }
    // Las cabezas del fondo asoman por encima del suelo: ahí no hay losa, y tocarlas también vale.
    let heads = 0;
    for (const f of figs) {
      const [x, y] = [(f.face.left + f.face.right) / 2, (f.face.top + f.face.bottom) / 2];
      if (document.elementFromPoint(x, y)?.closest('.cell')) continue;
      heads++;
      const at = touch(x, y);
      if (at !== `${f.u.x},${f.u.y}`) out.push(`tocar la cara de ${f.u.def} (${f.u.x},${f.u.y}) da en ${at}`);
    }
    if (!heads) out.push('ninguna cara asoma por el fondo: la prueba no mira nada');
    // El retrato del rival va girado: que siga dentro de su marco.
    const faces = [...document.querySelectorAll('.hud .face .por')];
    if (faces.length !== 2) out.push(`hay ${faces.length} retratos arriba`);
    for (const p of faces) if (hit(box(p), box(p.querySelector('image'))) / area(box(p)) < 0.6) out.push('un retrato se sale de su marco');
    const who = (f) => `${f.u.def} (${f.u.x},${f.u.y})`;
    for (const f of figs) {
      const cover = (o) => hit(f.face, o) / area(f.face);
      for (const g of figs) if (g !== f && g.z >= f.z && cover(g.core) > 0.15) out.push(`${who(g)} tapa la cara de ${who(f)} (${Math.round(cover(g.core) * 100)} %)`);
      for (const c of crystals) if (c.z >= f.z && cover(c.b) > 0.15) out.push(`un cristal tapa la cara de ${who(f)} (${Math.round(cover(c.b) * 100)} %)`);
      for (const b of bars) if (cover(b) > 0.05) out.push(`una barra pisa la cara de ${who(f)}`);
      for (const b of bars) if (hit(f.core, b) / area(b) > 0.25) out.push(`una barra cae sobre el cuerpo de ${who(f)}`);
    }
    return { out, small: small.map(Math.round), wide: box(document.querySelector('.board')).width / innerWidth, figs: figs.length };
  }, [FACE, hp !== 250]);
  if (r.figs !== 26) r.out.push(`hay ${r.figs} figuras`);
  // En el móvil tumbado manda la altura: cinco filas, la mano y la barra en 390 px.
  if (w === 390 && Math.min(...r.small) < 44) r.out.push(`la losa más pequeña mide ${r.small.join('×')}`);
  if (w === 844 && (r.wide < 0.8 || r.small[1] < 36 || r.small[0] < 44)) r.out.push(`tablero al ${Math.round(r.wide * 100)} % del ancho, losa ${r.small.join('×')}`);
  r.out.push(...errors);
  if (r.out.length) fail++;
  console.log(`${r.out.length ? 'ERR' : 'ok '} ${w}×${h} ${blue}/${red}${hp === 250 ? ' malheridos' : ''} · losa menor ${r.small.join('×')} · tablero ${Math.round(r.wide * 100)} % del ancho`);
  for (const p of r.out.slice(0, 8)) console.log(`      ✗ ${p}`);
  if (shots) await page.screenshot({ path: `${shots}/${w}x${h}-${blue}${hp === 250 ? '-malheridos' : ''}.png` });
  await browser.close();
};
await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await run(jobs.shift()); }));

// Con una figura elegida: tocar la cara de un enemigo a tiro es apuntarle, aunque detrás haya una losa a la que andar;
// y la cifra del golpe sale sobre quien lo recibe hoy, no donde lo dejará el trueque. Tumbado y de pie: «detrás» cambia de eje.
for (const [w, h, hx, hy, behind] of [[1280, 800, 3, 3, '4,2'], [900, 1200, 4, 2, '5,3']]) {
  const save = full('teatro', 'espinas');
  const s = save.state ?? save;
  const at = (def, owner, x, y, hp) => ({ ...s.units[0], id: 900 + owner, def, owner, x, y, hp });
  s.units = [at('teatro_ilusionista', 0, hx, hy, 90), at('espinas_bestia', 1, 4, 3, 1000)];
  const { browser, page, press } = await open(srv.url, { viewport: { width: w, height: h }, save });
  await press('[data-act="continue"]');
  await waitReady(page);
  await settle(page);
  const spot = (id, k) => page.evaluate(([id, k]) => { const b = document.querySelector(`.piece[data-uid="${id}"] image`).getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height * k]; }, [id, k]);
  await page.mouse.click(...await spot(900, 0.8));
  const [x, y] = await spot(901, 0.3);
  const got = await page.evaluate(([x, y, behind]) => ({ over: Object.values(document.elementFromPoint(x, y).closest('.cell')?.dataset ?? {}).join(), free: window.__cristalia.targets().some((t) => t.key === behind), touch: window.__cristalia.touch(x, y) }), [x, y, behind]);
  const bad = [];
  if (got.over !== behind || !got.free) bad.push(`el caso no se da: ${JSON.stringify(got)}`);
  if (got.touch?.x !== 4 || got.touch?.y !== 3) bad.push(`tocar la cara del enemigo da en ${JSON.stringify(got.touch)}`);
  // Como detrás hay adónde ir, un clic solo enseña el golpe: pegar pide el segundo.
  await page.mouse.click(x, y);
  if (await page.evaluate(() => window.__cristalia.state().ap) !== (s.ap ?? 5)) bad.push('un solo clic dudoso ha gastado la acción');
  const marks = await page.evaluate(() => [...document.querySelectorAll('.mark')].map((m) => { const b = m.getBoundingClientRect(); return { left: b.left + b.width / 2, text: m.textContent }; }).sort((a, b) => a.left - b.left));
  if (marks.length !== 2 || Math.abs(marks[0].left - (await spot(900, 0.5))[0]) > 60) bad.push(`las cifras del trueque salen mal: ${JSON.stringify(marks)}`);
  if (bad.length) fail++;
  console.log(`${bad.length ? 'ERR' : 'ok '} ${w}×${h} apuntar a la cara y cifras del trueque (${marks.map((m) => m.text).join(' y ')})`);
  for (const p of bad) console.log(`      ✗ ${p}`);
  if (shots) await page.screenshot({ path: `${shots}/apuntar-${w}.png` });
  await browser.close();
}
await srv.close();
console.log(fail ? `${fail} tableros con problemas` : 'Tablero: todo bien');
process.exit(fail ? 1 : 0);
