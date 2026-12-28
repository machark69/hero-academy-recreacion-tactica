// El mundo: cada mapa es un lugar de piedra. Escenario en capas (fondo, arquitectura y un solo detalle vivo).
// Los detalles se animan en world.css solo con transform y opacity, y se paran con la pestaña oculta.

const svg = (w: number, h: number, inner: string, extra = '') => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"${extra}>${inner}</svg>`;

// ───────────── La sala: una arena vista desde el suelo ─────────────

/** Punto del muro circular en el lienzo de 1600 × 1000: `b` en arcos desde el centro, `z` en alturas. */
const pt = (b: number, z: number): string => {
  const a = (b * Math.PI) / 20;
  const k = 1100 / (0.5 + Math.cos(a));
  return `${Math.round(800 + k * Math.sin(a))} ${Math.round(620 - k * z)}`;
};
const poly = (ps: [number, number][]) => `M${ps.map((p) => pt(...p)).join('L')}Z`;
const range = (a: number, b: number, step = 1) => Array.from({ length: Math.round((b - a) / step) + 1 }, (_, i) => a + i * step);

/** Hueco de arco centrado en `b`: medio ancho `w`, base `z0` y arranque de la curva `z1`. */
const opening = (b: number, w: number, z0: number, z1: number) =>
  poly([[b - w, z0], ...range(0, 10).map((k): [number, number] => [b - w * Math.cos((k * Math.PI) / 10), z1 + w * 0.157 * Math.sin((k * Math.PI) / 10)]), [b + w, z0]]);

/** Franja horizontal del muro entre dos alturas. */
const band = (z0: number, z1: number) => poly([...range(-7, 7, 0.5).map((b): [number, number] => [b, z1]), ...range(-7, 7, 0.5).map((b): [number, number] => [-b, z0])]);

// Borde superior del muro: entero a la izquierda, derrumbado a la derecha.
const RIM: [number, number][] = [
  ...range(-7, 1, 0.5).map((b): [number, number] => [b, 0.52]),
  [1.4, 0.52], [1.52, 0.47], [1.95, 0.455], [2.05, 0.39], [2.5, 0.37], [2.62, 0.31], [3.4, 0.3], [4.4, 0.285], [4.5, 0.34], [5, 0.36], [5.1, 0.52], [6, 0.52], [7, 0.52],
];

/** Estandarte colgado del muro, con la forma de su bando: círculo para Azul, hexágono para Rojo. */
const banner = (b: number, fill: string, dark: string, sides: number): string =>
  `<path fill="${fill}" d="${poly([[b - 0.17, 0.475], [b + 0.17, 0.475], [b + 0.17, 0.27], [b, 0.295], [b - 0.17, 0.27]])}"/><path fill="${dark}" d="${poly([[b - 0.17, 0.475], [b - 0.1, 0.475], [b - 0.1, 0.28], [b - 0.17, 0.27]])}${poly([[b - 0.2, 0.482], [b + 0.2, 0.482], [b + 0.2, 0.474], [b - 0.2, 0.474]])}"/>` +
  `<path fill="none" stroke="#c9d6e4" stroke-width="3.5" d="${poly(range(0, sides - 1).map((i): [number, number] => [b + 0.03 + 0.085 * Math.cos((i * 2 * Math.PI) / sides), 0.395 + 0.0135 * Math.sin((i * 2 * Math.PI) / sides)]))}"/>`;

const arena = (): string => {
  const low = range(-6, 6);
  const high = [-6, -5, -4, -3, -2, -1, 0, 1, 6];
  const wall = poly([...RIM, ...range(-7, 7, 0.5).map((b): [number, number] => [-b, -0.24])]);
  return svg(
    1600,
    1000,
    // Los arcos altos son huecos de verdad: por ellos se ve el cielo.
    `<path fill="#33445a" fill-rule="evenodd" d="${wall}${high.map((b) => opening(b, 0.27, 0.3, 0.41)).join('')}"/>` +
      `<path fill="#22303f" d="${high.map((b) => poly([[b - 0.27, 0.3], [b - 0.27, 0.42], [b - 0.17, 0.44], [b - 0.17, 0.3]])).join('')}"/>` +
      `<path fill="#3f536b" d="${band(0.235, 0.265)}${band(-0.03, -0.005)}"/><path fill="#5b7088" d="${band(0.265, 0.272)}${band(-0.005, 0)}"/>` +
      // Pilastras, dovelas y fondo de los arcos bajos.
      `<path fill="#3c4f66" d="${range(-6.5, 6.5).map((b) => poly([[b - 0.07, 0], [b - 0.07, 0.235], [b + 0.07, 0.235], [b + 0.07, 0]])).join('')}"/>` +
      `<path fill="#4a5f78" d="${low.map((b) => opening(b, 0.38, 0, 0.13)).join('')}"/><path fill="#1c2836" d="${low.map((b) => opening(b, 0.33, 0, 0.13)).join('')}"/>` +
      `<path fill="#111a26" d="${low.map((b) => opening(b + (b > 0 ? 0.07 : b < 0 ? -0.07 : 0), 0.24, 0, 0.13)).join('')}"/>` +
      `<path fill="#1a2533" d="${band(-0.6, -0.17)}"/>` +
      // La luz toca el filo del muro.
      `<path fill="none" stroke="#8ea4bd" stroke-width="3" stroke-linejoin="round" d="M${RIM.map((p) => pt(...p)).join('L')}"/>` +
      [-5.5, -1.5].map((b) => banner(b, '#235f9e', '#174473', 20)).join('') +
      [1.5, 5.5].map((b) => banner(b, '#a3352e', '#742019', 6)).join(''),
    ' preserveAspectRatio="xMidYMid slice"',
  );
};

/** Fondo del menú y del resto de pantallas: la arena, con luz fría que cae desde arriba. */
export function skyHTML(): string {
  return `<div class="scene sc-hall" aria-hidden="true">${arena()}<i class="amb a-shaft s1"></i><i class="amb a-shaft s2"></i></div>`;
}

// ───────────── Arquitectura de los mapas ─────────────

/** Puente de `n` arcos sobre el agua. */
const bridge = (n: number): string => {
  const w = n * 130 + 30;
  const xs = range(0, n - 1).map((i) => 30 + i * 130);
  const hole = (x: number, d = 0) => `M${x + d} 200V${108 + d * 0.2}A${50 - d} ${50 - d} 0 0 1 ${x + 100 - d} ${108 + d * 0.2}V200Z`;
  return svg(
    w,
    200,
    `<path fill="#2c464e" fill-rule="evenodd" d="M0 34H${w}V200H0Z${xs.map((x) => hole(x)).join('')}"/>` +
      `<path fill="#1a2f37" d="${xs.map((x) => `M${x} 200V108A50 50 0 0 1 ${x + 50} 58A62 62 0 0 0 ${x + 16} 108V200Z`).join('')}"/>` +
      `<path fill="none" stroke="#3d5b63" stroke-width="5" d="${xs.map((x) => `M${x - 3} 112V108A53 53 0 0 1 ${x + 103} 108V112`).join('')}"/>` +
      `<path fill="#3d5b63" d="M0 34H${w}V41H0Z${range(0, n).map((i) => `M${i * 130 + 2} 150L${i * 130 + 15} 138L${i * 130 + 28} 150V200H${i * 130 + 2}Z`).join('')}"/>` +
      `<path fill="#35525a" d="M0 18H${w}V26H0Z${range(0, n * 5).map((i) => `M${i * 26 + 9} 26h12v8h-12Z`).join('')}"/><path fill="#5d7f86" d="M0 16H${w}V19H0Z"/>`,
  );
};

// El haz nace en la linterna y gira con ella.
const TOWER = `<i class="amb a-beam"></i>${svg(
  110,
  240,
  `<path fill="#1b2740" d="M0 240L10 214H34L40 200H72L80 218H100L110 240Z"/><path fill="#2c3b58" d="M30 206L38 74H72L80 206Z"/><path fill="#3b4d6e" d="M38 74H52L48 206H30Z"/>` +
    `<path fill="none" stroke="#1f2c47" stroke-width="2" d="M36 104H74M35 132H76M33 160H77M32 186H79"/><path fill="#131d31" d="M52 118h7v16h-7ZM51 168h8v18h-8Z"/>` +
    `<path fill="#3b4d6e" d="M30 66H80V74H30ZM34 74h6l3 8h-5ZM70 74h6l-4 8h-5Z"/><path fill="#5a6f94" d="M30 64H80V67H30Z"/><path fill="#6f87ad" d="M43 40H67V64H43Z"/><path fill="#eaf2fa" d="M55 43L62 52L55 61L48 52Z"/><path fill="none" stroke="#2c3b58" stroke-width="1.6" d="M43 40L67 64M67 40L43 64"/><path fill="#2c3b58" d="M40 40h5v24h-5ZM65 40h5v24h-5Z"/>` +
    `<path fill="#3b4d6e" d="M36 40L55 18L74 40Z"/><path fill="#5a6f94" d="M36 40L55 18L51 40ZM54 6h2v14h-2Z"/>`,
)}`;

/** Columna estriada de `x` a `x + 60`, con capitel en `y` y basa en `end`, y su enredadera. */
const column = (x: number, y: number, end: number, vine: number): string => {
  const leaves = range(0, Math.floor(vine / 15)).map((i) => {
    const s = i % 2 ? 1 : -1;
    const lx = x + 30 + Math.sin(i * 0.55) * 20;
    const ly = y + 30 + i * 15;
    return `M${(lx + s * 2).toFixed(1)} ${ly}q${s * 5} -11 ${s * 18} -8q${s * -1} 13 ${s * -18} 8Z`;
  });
  const stem = range(0, Math.floor(vine / 15)).map((i) => `${(x + 30 + Math.sin(i * 0.55) * 20).toFixed(1)} ${y + 30 + i * 15}`);
  return (
    `<path fill="#2f4541" d="M${x + 8} ${y + 24}H${x + 52}V${end - 20}H${x + 8}Z"/><path fill="#3f5a54" d="M${x + 8} ${y + 24}h11V${end - 20}h-11Z"/><path fill="#20332f" d="M${x + 26} ${y + 30}h3V${end - 26}h-3ZM${x + 37} ${y + 30}h3V${end - 26}h-3ZM${x + 47} ${y + 24}h5V${end - 20}h-5Z"/>` +
    `<path fill="#3f5a54" d="M${x} ${y}H${x + 60}V${y + 10}L${x + 52} ${y + 24}H${x + 8}L${x} ${y + 10}ZM${x + 4} ${end - 20}H${x + 56}V${end - 11}H${x + 4}ZM${x - 2} ${end - 11}H${x + 62}V${end}H${x - 2}Z"/><path fill="#5f7d74" d="M${x} ${y}H${x + 60}V${y + 3}H${x}ZM${x - 2} ${end - 11}H${x + 62}V${end - 9}H${x - 2}Z"/>` +
    (vine ? `<path fill="none" stroke="#27483a" stroke-width="3" d="M${stem.join('L')}"/><path fill="#3f6b4e" d="${leaves.filter((_, i) => i % 3).join('')}"/><path fill="#55865f" d="${leaves.filter((_, i) => i % 3 === 0).join('')}"/>` : '')
  );
};

const COLUMN = svg(80, 640, column(10, 0, 640, 460));
const RUIN = svg(
  250,
  210,
  `<path fill="#2f4541" d="M4 14H176L188 26L180 38H4Z"/><path fill="#5f7d74" d="M4 12H176V16H4Z"/><path fill="#20332f" d="M4 32H183L180 38H4Z"/>${column(14, 38, 206, 120)}${column(112, 38, 206, 0)}` +
    `<path fill="#2f4541" d="M196 206V150L206 140L216 147L228 136L240 146V206Z"/><path fill="#3f5a54" d="M196 206V150L206 140V206ZM190 196H246V206H190Z"/>`,
);

type Prop = [svg: string, css: string];

/** En vertical la arquitectura asoma a los lados del tablero; en apaisado (`land`) va en la columna de la derecha. */
type SideProp = [svg: string, cls: 'big' | 'low', css: string];

const SCENES: Record<string, { props: Prop[]; land: SideProp[]; amb: string }> = {
  vado: {
    props: [[bridge(4), 'left:-6vmin;bottom:46%;width:112vmin']],
    // Dos arcos ocupan la columna; el resto sigue por detrás del tablero hasta el otro lado de la pantalla.
    land: [[bridge(14), 'low', 'right:-32%;width:638%']],
    // El reflejo del agua.
    amb: [58, 64, 71, 78, 86, 94].map((y, i) => `<i class="amb a-glint" style="top:${y}%;left:${[4, 82, 12, 70, 2, 86][i]}%;animation-delay:${-i * 1.3}s"></i>`).join(''),
  },
  faro: {
    props: [[TOWER, 'right:0;top:7%;width:24vmin']],
    land: [[TOWER, 'big', 'right:14%']],
    amb: '',
  },
  jardin: {
    props: [
      [COLUMN, 'left:1vmin;top:9%;width:15vmin'],
      [COLUMN, 'right:1vmin;top:9%;width:15vmin'],
    ],
    land: [[RUIN, 'low', 'left:0;width:100%']],
    amb: `<i class="amb a-shaft s1"></i><i class="amb a-shaft s2"></i>`,
  },
};

/** Escenario de un mapa. */
export function sceneHTML(mapId: string): string {
  const sc = SCENES[mapId] ?? SCENES.vado;
  const props = sc.props.map(([s, css]) => `<span class="sc-prop pt" style="${css}">${s}</span>`).join('');
  return `<div class="scene sc-${SCENES[mapId] ? mapId : 'vado'}" aria-hidden="true">${props}${sc.amb}</div>`;
}

/**
 * Decorado de la columna derecha en apaisado: lo alto arriba (`big`) y lo ancho (`low`) apoyado justo
 * encima de la tarjeta de información.
 */
export function sideSceneHTML(mapId: string): string {
  const sc = SCENES[mapId] ?? SCENES.vado;
  return sc.land.map(([s, cls, css]) => `<span class="sc-side ${cls}" style="${css}">${s}</span>`).join('');
}

/**
 * Pausa los detalles vivos cuando la pestaña no se ve y los reanuda al volver.
 *
 * Se paran los bucles (ambiente, latidos, respiración) y lo que mueve el código (gestos, efectos). Las
 * animaciones de entrada de la hoja de estilos terminan siempre: si se congelaran, una pantalla que arranca
 * oculta se quedaría invisible, a medio aparecer.
 */
export function watchVisibility(): void {
  const held = new Set<Animation>();
  let timer = 0;
  const pauseLoops = () => {
    for (const a of document.getAnimations()) {
      if (a.playState !== 'running') continue;
      if (!(a instanceof CSSAnimation) || a.effect?.getComputedTiming().iterations === Infinity) {
        a.pause();
        held.add(a);
      }
    }
  };
  const set = () => {
    clearInterval(timer);
    if (document.visibilityState !== 'visible') {
      pauseLoops();
      // Lo que empiece a moverse mientras sigue oculta (otra pantalla, el turno del rival) también se para.
      timer = window.setInterval(pauseLoops, 1000);
    } else {
      for (const a of held) if (a.playState === 'paused') a.play();
      held.clear();
    }
  };
  document.addEventListener('visibilitychange', set);
  set();
}
