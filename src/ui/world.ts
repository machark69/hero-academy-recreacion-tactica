// El mundo: cada mapa es un lugar de piedra. Un escenario pintado y un solo detalle vivo.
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

/** Lo único que se mueve en cada mapa: reflejos en el agua, la luz del faro y la que entra entre los árboles. */
const AMB: Record<string, string> = {
  vado: [4, 8, 13, 17].map((y, i) => `<i class="amb a-glint" style="top:${y}%;left:${[12, 34, 20, 44][i]}%;animation-delay:${-i * 1.9}s"></i>`).join(''),
  faro: `<i class="amb a-glow"></i>`,
  jardin: `<i class="amb a-shaft s1"></i><i class="amb a-shaft s2"></i>`,
};

/** Escenario de un mapa: su pintura (world.css) y un detalle vivo. */
export function sceneHTML(mapId: string): string {
  const id = AMB[mapId] ? mapId : 'vado';
  return `<div class="scene sc-${id}" aria-hidden="true">${AMB[id]}</div>`;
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
