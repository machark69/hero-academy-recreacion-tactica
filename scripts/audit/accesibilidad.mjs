// Accesibilidad: axe-core (WCAG 2.1 y 2.2 A/AA + buenas prácticas) en todas las pantallas y diálogos,
// en móvil y en escritorio, y un recorrido con teclado (foco, Tab, Escape, flechas en el tablero).
//
//   node scripts/audit/accesibilidad.mjs [carpeta-construida=dist]
//
// Necesita `axe-core` además de Playwright. No es dependencia del proyecto: se busca en NODE_PATH
// o en la ruta que indique AXE_PATH (el archivo axe.min.js).
import { createRequire } from 'node:module';
import { FIRST_RUN, fixture, open, serve, settle, sleep, VIEWPORTS, waitReady } from './lib.mjs';

const require = createRequire(import.meta.url);
let AXE = process.env.AXE_PATH;
try {
  AXE ??= require.resolve('axe-core/axe.min.js');
} catch {
  console.error('Falta axe-core. Instálalo fuera del proyecto y pásalo en NODE_PATH o en AXE_PATH=/ruta/axe.min.js');
  process.exit(2);
}

const dist = process.argv[2] ?? 'dist';
const srv = await serve(dist);
const save = fixture('partida-media.json');
let fail = 0;
let scans = 0;

async function scan(page, name) {
  await settle(page, 250);
  if (!(await page.evaluate(() => !!window.axe))) await page.addScriptTag({ path: AXE });
  const r = await page.evaluate(async () => {
    const res = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }, resultTypes: ['violations', 'incomplete'] });
    return {
      v: res.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, help: v.help, nodes: v.nodes.slice(0, 4).map((n) => n.target.join(' ') + ' :: ' + (n.failureSummary ?? '').split('\n').slice(1, 2).join('').trim()) })),
      unsure: res.incomplete.filter((v) => v.id === 'color-contrast').reduce((a, v) => a + v.nodes.length, 0),
    };
  });
  scans++;
  if (!r.v.length) return;
  fail++;
  console.log(`ERR ${name}`);
  for (const v of r.v) {
    console.log(`      [${v.impact}] ${v.id} ×${v.n} — ${v.help}`);
    for (const n of v.nodes) console.log(`         ${n}`);
  }
}

const check = (ok, msg) => {
  scans++;
  if (ok) return;
  fail++;
  console.log(`ERR ${msg}`);
};

for (const [label, viewport] of [['móvil', VIEWPORTS.movil], ['escritorio', VIEWPORTS.escritorio]]) {
  const at = (name) => `${label} · ${name}`;

  // Primera vez: menú, elegir, opciones, dos jugadores y la primera batalla guiada.
  {
    const { browser, page, press } = await open(srv.url, { viewport, settings: FIRST_RUN });
    await scan(page, at('menú (primera vez)'));
    await press('[data-act="play"]');
    await page.waitForSelector('[data-screen="pick"]');
    await scan(page, at('elegir equipo'));
    await press('[data-act="more"]');
    await page.waitForSelector('[data-screen="setup"]');
    await scan(page, at('más opciones'));
    await press('[data-act="back"]');
    await press('[data-act="go"]');
    await waitReady(page);
    await scan(page, at('primera batalla guiada'));
    await browser.close();
  }
  {
    const { browser, page, press } = await open(srv.url, { viewport });
    await press('[data-act="local"]');
    await page.waitForSelector('[data-screen="pick"]');
    await scan(page, at('dos jugadores: elige Azul'));
    await press('[data-act="go"]');
    await settle(page, 500);
    await press('[data-act="go"]');
    await page.waitForSelector('.overlay[data-kind="curtain"]');
    await scan(page, at('pasa el dispositivo'));
    await browser.close();
  }

  // Con una partida guardada: reglas, álbum, hojas, ajustes, licencias y el aviso de empezar otra.
  {
    const { browser, page, press } = await open(srv.url, { viewport, save });
    await scan(page, at('menú con partida guardada'));
    await press('[data-act="rules"]');
    await page.waitForSelector('[data-screen="rules"]');
    await scan(page, at('cómo se juega'));
    await press('[data-act="all-rules"]');
    await page.waitForSelector('.overlay');
    await scan(page, at('todas las reglas'));
    await press('.overlay [data-act="dlg-ok"]');
    for (const f of ['alba', 'marea', 'forja', 'espinas', 'teatro']) {
      await press(`[data-tab="${f}"]`);
      await scan(page, at(`álbum ${f}`));
    }
    await press('[data-unit]');
    await page.waitForSelector('.overlay');
    await scan(page, at('hoja de personaje'));
    await press('.overlay [data-act="dlg-ok"]');
    await press('[data-item]');
    await page.waitForSelector('.overlay');
    await scan(page, at('hoja de objeto'));
    await press('.overlay [data-act="dlg-ok"]');
    await press('[data-act="done"]');
    await page.waitForSelector('[data-screen="menu"]');
    await press('[data-act="settings"]');
    await page.waitForSelector('[data-screen="settings"]');
    await scan(page, at('ajustes'));
    await press('[data-act="clear-save"]');
    await page.waitForSelector('.overlay[data-kind="confirm"]');
    await scan(page, at('aviso: borrar la partida'));
    await press('[data-act="dlg-cancel"]');
    await press('[data-act="licenses"]');
    await page.waitForFunction(() => (document.querySelector('.overlay pre')?.textContent ?? '').length > 200);
    await scan(page, at('licencias'));
    await press('.overlay [data-act="dlg-ok"]');
    await press('[data-act="done"]');
    await page.waitForSelector('[data-screen="menu"]');
    await press('[data-act="new"]');
    await page.waitForSelector('[data-screen="pick"]');
    await press('[data-act="go"]');
    await page.waitForSelector('.overlay[data-kind="confirm"]');
    await scan(page, at('aviso: empezar otra'));
    await browser.close();
  }

  // Partida guardada ilegible: aviso en el menú.
  {
    const { browser, page } = await open(srv.url, { viewport, save: '{"version":1,"state":{"broken":true}}' });
    await page.waitForSelector('.notice');
    await scan(page, at('aviso de guardado ilegible'));
    await browser.close();
  }

  // La partida: reposo, figura elegida, hoja abierta, vista previa, ficha de la mano, pausa y resultado.
  {
    const { browser, page, press } = await open(srv.url, { viewport, save });
    await press('[data-act="continue"]');
    await waitReady(page);
    await scan(page, at('partida'));
    const s = await page.evaluate(() => window.__cristalia.state());
    const mine = s.units.filter((u) => u.owner === s.current && !u.ko);
    await press(`.cell[data-x="${mine[0].x}"][data-y="${mine[0].y}"]`);
    await scan(page, at('partida con figura elegida'));
    await press('[data-act="details"]');
    await scan(page, at('partida con la hoja abierta'));
    await press('[data-act="details"]');
    // Primero las figuras (atacar o curar pide confirmar); después, la mano.
    const picks = [...mine.map((u) => `.cell[data-x="${u.x}"][data-y="${u.y}"]`), ...s.players[s.current].hand.map((_, i) => `[data-hand="${i}"]`)];
    // Con el dedo, atacar o curar abre una vista previa que hay que confirmar; con el ratón, la vista previa sale al pasar por encima.
    let previewed = false;
    for (const sel of picks) {
      if (!(await page.locator(sel).count())) continue;
      await press(sel);
      const t = (await page.evaluate(() => window.__cristalia.targets())).find((x) => x.kind !== 'move' && x.kind !== 'deploy');
      if (!t) continue;
      const [x, y] = t.key.split(',');
      const cell = `.cell[data-x="${x}"][data-y="${y}"]`;
      if (viewport.touch) {
        await press(cell);
        previewed = (await page.locator('[data-act="confirm"]').count()) > 0;
      } else {
        await page.hover(cell);
        previewed = true;
      }
      if (previewed) break;
    }
    check(previewed, at('no se pudo abrir ninguna vista previa'));
    if (previewed) {
      await scan(page, at('vista previa'));
      if (viewport.touch) await press('[data-act="cancel"]');
      else await page.keyboard.press('Escape');
    }
    await press('[data-hand="0"]');
    await scan(page, at('ficha de la mano elegida'));
    // Una jugada propia y un turno del rival, para que el registro tenga líneas de los dos.
    await press('[data-act="discard"]');
    await waitReady(page);
    await press('[data-act="end"]');
    await sleep(550);
    await press('[data-act="end"]');
    await page.waitForFunction((t) => window.__cristalia.state().turn > t + 1 && window.__cristalia.ready(), s.turn, { timeout: 60_000 });
    await press('[data-act="menu"]');
    await page.waitForSelector('.overlay[data-kind="pause"]');
    await scan(page, at('pausa'));
    await press('[data-act="log"]');
    await scan(page, at('pausa con el registro'));
    await press('[data-act="surrender"]');
    await settle(page, 500);
    await scan(page, at('pausa: ¿rendirse?'));
    await press('[data-act="surrender"]');
    await page.waitForSelector('.overlay[data-kind="result"]');
    await scan(page, at('resultado'));
    await press('[data-act="stats"]');
    await scan(page, at('resultado con los números'));
    await browser.close();
  }

  // El rival no carga: diálogo de error.
  {
    const { browser, page, press } = await open(srv.url, { viewport });
    await page.route(/assets\/(worker|ai)-/, (r) => r.abort());
    await press('[data-act="play"]');
    await press('[data-act="more"]');
    await press('[data-first="0"]');
    await press('[data-act="start"]');
    await waitReady(page);
    await press('[data-act="end"]');
    await sleep(550);
    await press('[data-act="end"]');
    const shown = await page.waitForSelector('.overlay[data-kind="ai-error"]', { timeout: 30_000 }).then(() => true, () => false);
    // El motor de la IA puede venir ya dentro del paquete principal: entonces no hay error que mostrar.
    if (shown) await scan(page, at('el rival no responde'));
    await browser.close();
  }
  console.log(`    ${label} revisado`);
}

// ── Teclado ──
{
  const { browser, page, errors } = await open(srv.url, { viewport: VIEWPORTS.escritorio, save });
  const active = () => page.evaluate(() => { const a = document.activeElement; return { act: a?.dataset?.act ?? '', cls: a?.className ?? '', tag: a?.tagName ?? '', inOverlay: !!a?.closest?.('.overlay') }; });
  // El foco se ve con un contorno de 2 px o más, en el propio elemento o en su marco (::after, en las casillas).
  const ring = () =>
    page.evaluate(() => {
      const el = document.activeElement;
      const st = getComputedStyle(el);
      const after = getComputedStyle(el, '::after');
      return (st.outlineStyle !== 'none' && parseFloat(st.outlineWidth) >= 2) || (after.content !== 'none' && after.borderTopStyle !== 'none' && parseFloat(after.borderTopWidth) >= 2);
    });

  // Menú: el primer Tab cae en el botón principal y el foco se ve.
  await page.keyboard.press('Tab');
  let a = await active();
  check(a.act === 'continue', `teclado: el primer Tab del menú va al botón principal (fue a «${a.act}»)`);
  check(await ring(), 'teclado: el foco se ve en el menú');

  // Un diálogo: el foco entra, Tab no sale y Escape lo cierra devolviendo el foco.
  await page.focus('[data-act="rules"]');
  await page.keyboard.press('Enter');
  await page.waitForSelector('[data-screen="rules"]');
  await page.focus('[data-act="all-rules"]');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.overlay');
  await settle(page);
  check((await active()).inOverlay, 'teclado: el foco entra en el diálogo');
  let escaped = '';
  for (let i = 0; i < 14 && !escaped; i++) {
    await page.keyboard.press(i % 3 === 2 ? 'Shift+Tab' : 'Tab');
    a = await active();
    if (!a.inOverlay && a.tag !== 'BODY') escaped = `${a.tag}.${a.cls}`;
  }
  check(!escaped, `teclado: Tab no sale del diálogo (${escaped})`);
  await page.keyboard.press('Escape');
  await settle(page);
  check((await page.locator('.overlay').count()) === 0, 'teclado: Escape cierra el diálogo');
  check((await active()).act === 'all-rules', 'teclado: al cerrar, el foco vuelve al botón que lo abrió');
  await page.keyboard.press('Escape');
  await page.waitForSelector('[data-screen="menu"]');

  // Partida: una sola casilla en el orden de tabulación, flechas para moverse, Intro para elegir.
  await page.focus('[data-act="continue"]');
  await page.keyboard.press('Enter');
  await waitReady(page);
  check((await page.locator('.cell[tabindex="0"]').count()) === 1, 'teclado: el tablero es una sola parada de tabulación');
  const s = await page.evaluate(() => window.__cristalia.state());
  const mine = s.units.find((u) => u.owner === s.current && !u.ko);
  await page.focus(`.cell[data-x="${mine.x}"][data-y="${mine.y}"]`);
  check(await ring(), 'teclado: el foco se ve en el tablero');
  check(!!(await page.evaluate(() => document.activeElement.getAttribute('aria-label'))), 'teclado: la casilla enfocada tiene nombre accesible');
  await page.keyboard.press('Enter');
  await settle(page);
  check((await page.evaluate(() => window.__cristalia.sel().kind)) === 'unit', 'teclado: Intro elige la figura');
  const before = await page.evaluate(() => [document.activeElement.dataset.x, document.activeElement.dataset.y].join());
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  const after = await page.evaluate(() => [document.activeElement.dataset.x, document.activeElement.dataset.y].join());
  check(before !== after && after !== ',', `teclado: las flechas mueven el foco por el tablero (${before} → ${after})`);
  await page.keyboard.press('Escape');
  await settle(page);
  check((await page.evaluate(() => window.__cristalia.sel().kind)) !== 'unit', 'teclado: Escape suelta la selección');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.overlay[data-kind="pause"]', { timeout: 3000 }).catch(() => {});
  check((await page.evaluate(() => window.__cristalia.overlay())) === 'pause', 'teclado: Escape abre la pausa');
  check((await active()).inOverlay, 'teclado: el foco entra en la pausa');
  await page.keyboard.press('Escape');
  await settle(page);
  check((await page.evaluate(() => window.__cristalia.overlay())) === null, 'teclado: Escape cierra la pausa');
  check(!errors.length, `teclado: sin errores en la consola (${errors.join(' | ')})`);
  await browser.close();
  console.log('    teclado revisado');
}

// El foco no se pierde cuando desaparece el botón pulsado, y mantener Intro no confirma lo que pide confirmación.
{
  const onBoard = (page) => page.evaluate(() => !!document.activeElement?.closest('.cell'));
  const local = JSON.parse(save);
  Object.assign(local, { mode: 'local', ai: [false, false] });
  const { browser, page } = await open(srv.url, { viewport: VIEWPORTS.escritorio, save: local });
  await page.focus('[data-act="continue"]');
  await page.keyboard.press('Enter');
  await page.waitForSelector('[data-act="reveal"]:not([disabled])');
  await page.focus('[data-act="reveal"]');
  await page.keyboard.press('Enter');
  await waitReady(page);
  await settle(page);
  check(await onBoard(page), 'teclado: tras la cortina, el foco pasa al tablero');
  await page.focus('[data-hand="1"]');
  await page.keyboard.press('Enter');
  await page.focus('[data-act="discard"]');
  await page.keyboard.press('Enter');
  await waitReady(page);
  await settle(page);
  check(await onBoard(page), 'teclado: tras devolver una ficha, el foco pasa al tablero');
  const turn = () => page.evaluate(() => window.__cristalia.state().turn);
  const t = await turn();
  await page.focus('[data-act="end"]');
  await page.keyboard.down('Enter');
  await sleep(500);
  for (let i = 0; i < 6; i++) {
    await page.keyboard.down('Enter');
    await sleep(33);
  }
  await page.keyboard.up('Enter');
  check((await turn()) === t, 'teclado: mantener Intro no termina el turno con acciones sin gastar');
  await browser.close();
}

// De abrir el juego a estar jugando solo con el teclado: dos pulsaciones de Intro.
{
  const { browser, page } = await open(srv.url, { viewport: VIEWPORTS.escritorio, settings: FIRST_RUN });
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.waitForSelector('[data-screen="pick"]');
  await settle(page);
  const onGo = await page.evaluate(() => document.activeElement?.dataset?.act === 'go');
  if (!onGo) await page.focus('[data-act="go"]');
  await page.keyboard.press('Enter');
  const playing = await waitReady(page).then(() => true, () => false);
  check(playing, 'teclado: de abrir a jugar con dos pulsaciones de Intro');
  check(onGo, 'teclado: al llegar a «Elegir», el foco ya está en el botón principal');
  await browser.close();
}

// Tab llega a todos los controles de cada pantalla, aunque el foco empiece en el botón principal (el último del documento).
{
  const { browser, page, press } = await open(srv.url, { viewport: VIEWPORTS.escritorio, save });
  const walk = async (name) => {
    await settle(page);
    const total = await page.evaluate(() => {
      const els = [...document.querySelectorAll('.screen :is(button, a[href], input)')].filter((e) => !e.disabled && e.getClientRects().length);
      els.forEach((e, i) => (e.dataset.stop = i));
      return els.length;
    });
    const seen = new Set();
    for (let i = 0; i < total + 2; i++) {
      await page.keyboard.press('Tab');
      const stop = await page.evaluate(() => document.activeElement?.dataset?.stop);
      if (stop) seen.add(stop);
    }
    check(total > 0 && seen.size === total, `teclado: Tab alcanza ${seen.size} de ${total} controles en ${name}`);
  };
  await walk('menú');
  await press('[data-act="settings"]');
  await walk('ajustes');
  await press('[data-act="done"]');
  await press('[data-act="rules"]');
  await walk('reglas');
  await press('[data-act="done"]');
  await press('[data-act="new"]');
  await walk('elegir');
  await press('[data-act="more"]');
  await walk('más opciones');
  await browser.close();
}

await srv.close();
console.log(fail ? `\n${fail} problemas en ${scans} comprobaciones.` : `\n${scans} comprobaciones de accesibilidad: 0 fallos de axe y teclado correcto.`);
process.exit(fail ? 1 : 0);
