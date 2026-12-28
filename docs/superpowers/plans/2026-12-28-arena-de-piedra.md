# Piel «Arena de piedra» — plan de construcción

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** cambiar todo lo que se ve, se lee y se oye en Cristalia por la piel «Arena de piedra», sin tocar reglas, IA, guardado ni disposición.

**Architecture:** la paleta vive en variables CSS (`styles.css`) y en constantes de `art.ts`; los personajes pasan de un dibujo único a un kit (`fig-kit.ts`) con dos proporciones por figura: esbelta (`lod` 1) y compacta (`lod` 0), que comparten cabeza y arma y redibujan el cuerpo. Las claves de pose (`p-fig`, `p-head`, `p-arm`, `p-eyes`, `e-*`, `m-*`, `p-ge`, `p-puff`) no cambian.

**Tech Stack:** TypeScript, Vite 6, DOM + SVG por código, Web Animations API, Web Audio, Vitest, Playwright para auditorías.

**Spec:** `docs/superpowers/specs/2026-12-28-arena-de-piedra-design.md` y sus muestras en `docs/superpowers/specs/2026-12-28-muestra/` (mirar `pieles.jpg` columna A y `fase1-estilo-mixto.jpg`; `nuevos.mjs` es la referencia de acabado).

## Global Constraints

- No tocar `src/engine/`, `src/ai/`, formato de guardado, `public/privacidad.html`, `public/_headers`, `vite.config.ts`.
- No cambiar disposición de pantallas ni posición o tamaño de botones. Solo la piel. Grosor de borde, radio, color y sombra sí.
- Sin dependencias nuevas. Sin imágenes generadas. Nunca el nombre de otro juego dentro de la app ni en textos de tienda.
- Commits con `git -c user.name="Cristalia Dev" -c user.email="dev@cristalia.local" commit`, sin datos personales, terminados con las dos líneas de atribución que da quien coordina. No se sube nada (push) desde una tarea: lo hace quien coordina.
- Nunca `playwright install`. Detener solo procesos propios, por PID.
- Paleta exacta: línea y texto `#1c2330`; línea de dibujo `#161c26`; texto secundario `#5b6678`; paneles `#eef0f2` / `#d9dee5`; acento `#f2b33d` / sombra `#a86e0c`; azul `#2f8fe6` / `#155a9c`; rojo `#e5483f` / `#96211c`; losas `#c9d0d8` / `#b8c0ca` / canto `#8a94a3`; bandeja `#5a6677` / `#343d4b`; fondo `#4a6079` → `#27364a` → `#141c28`.
- El color saturado se reserva para bandos, héroes y el botón principal (dorado, uno por pantalla).
- Radio de botones y paneles 0,5 rem; borde 0,09 rem; sombra inferior dura de 0,2 rem más una difusa. Nada de contorno grueso de pegatina.
- Azul = peana redonda, rojo = peana hexagonal, siempre.
- Contraste AA (axe sin infracciones); `prefers-reduced-motion` respetado; solo se animan `transform` y `opacity`.
- Colores con función en el tablero (casillas especiales, resaltes, barras de vida, insignias, gemas) conservan su tono; solo se ajusta claridad si el contraste lo pide.
- JS inicial ≤ 80 kB gzip, CSS ≤ 20 kB gzip, `dist/` ≤ 1,5 MB. No se relaja ningún umbral de auditoría.
- Textos en español, secos, para adolescentes y adultos. Sin onomatopeyas, «ups», consuelo ni gracias.
- Vara de medir: si una captura pudiera pasar por un juego para menores de 10 años, no está terminada.

## Review Focus

1. Contraste de `#5b6678` sobre `#d9dee5` (4,3:1): ahí el texto va en `#1c2330`. Lo fija axe en la tarea 1.
2. Texto suelto sobre el fondo oscuro (títulos de pantalla, versión, «Volver», foco de teclado): tiene que ser claro. Tarea 1.
3. Dos copias de la misma figura en pantalla con degradados del mismo `id`, una de ellas en `display:none`: la visible no puede quedarse sin color. Prueba de `id` únicos en la tarea 3.
4. La mano guía apagada por tres turnos seguidos no puede afectar a la batalla guiada ni guardarse. Pruebas en la tarea 8.
5. Figuras altas (báculos, astas) en la primera fila del tablero o en retratos: no se cortan. Lámina y `audit:tamanos` en las tareas 3–6.

---

### Task 1: Textos, letra, paleta, formas de interfaz y fondos

**Files:** Modify `src/ui/styles.css`, `src/ui/screens.css`, `src/ui/game.css`, `src/ui/world.css`, `src/ui/world.ts`, `src/ui/cast.ts`, `src/ui/screens.ts`, `src/ui/game.ts` (solo textos), `src/ui/art.ts` (constantes de color, marcos de retrato), `src/ui/fx.ts` (colores), `src/main.ts` (letra), `index.html`, `public/manifest.webmanifest`, `public/licencias.txt`, `package.json` + `package-lock.json` (quitar Grandstander); Test `tests/ui.test.ts`; scripts con textos o colores antiguos.

**Produces:** variables CSS con los mismos nombres que hoy (`--ink`, `--ink2`, `--paper`, `--paper2`, `--sun`, `--sun2`, `--p0`, `--p0d`, `--p0l`, `--p1`, `--p1d`, `--p1l`, `--good`, `--good-d`, `--mora`, `--display`, `--body`) más `--bw: 0.09rem`, `--r: 0.5rem`, `--sh` (sombra completa de botón/panel) y `--tray`/`--tray-d`; `skyHTML()` y `sceneHTML()` conservan firma.

- [ ] **Step 1 (prueba primero):** en `tests/ui.test.ts`, «los textos no suenan infantiles»: para cada `CAST[u.id]`, `phrase` no contiene `¡`, `!`, `…` ni casa con `/\b(ups|bip|bop|pum|grr+|achís|mmm|eh)\b/i`; ningún rasgo está en `['risueño','risueña','rarito','cosquillosa','mimosa','dormilón','golosa','glotón','juguetón','tierno','cariñosa','coqueta','despistada','bonachón','torpe','manchada']`. Verla fallar con `npx vitest run tests/ui.test.ts`.
- [ ] **Step 2:** reescribir `CAST` (epíteto 2–3 palabras, tres rasgos con oficio, frase ≤ 5 palabras afirmativa y seca). Ejemplos de tono: Guardián «Muro del Alba» · «Por aquí no se pasa.»; Mosquetera «Pólvora y pulso» · «Dos blancos, un disparo.»; Coloso de vapor «Caldera de asedio» · «Apartaos o caed.». `does` se queda, quitando puntos suspensivos y diminutivos. Verla pasar.
- [ ] **Step 3:** textos de pantalla: «¡Vamos!» → «Jugar» (elegir y más opciones); «¡Casi!» → «Derrota»; «Otra vez» → «Revancha»; «¡Victoria!» → «Victoria»; «¡Gana X!» → «Gana X»; «¡cristal roto!»/«¡victoria!» sin exclamación; descripción de `index.html` y del manifiesto en tono seco, sin «figuras llenas de carácter». Los títulos de resultado y de equipo, en mayúsculas por CSS (`text-transform`), como en la muestra.
- [ ] **Step 4:** letra: quitar Grandstander (import, dependencia, licencias, texto de respaldo). `--display` = Nunito; títulos y botones a peso 900. Los pesos que dejen de usarse se quitan del import.
- [ ] **Step 5:** paleta y formas en los cuatro CSS según las restricciones globales. Paneles claros sobre fondo oscuro. Ninguna regla conserva `#2b1a3d`, `rgba(43, 26, 61, …)`, `#fff4d9`, `#ffe9b8`, amarillos arena ni maderas. El marcador, los retratos y las fichas de la mano pasan a borde fino; los círculos que son identidad de equipo se quedan. El brillo blanco del botón principal se reduce a un filo superior discreto. `TEAM_COLORS`/`TEAM_DARK`/`TEAM_LIGHT` y `PALETTES.bg*` (fondos de retrato en piedra teñida, apagados) en `art.ts`.
- [ ] **Step 6:** mundo: menú, elegir, reglas, ajustes y opciones comparten una sala de piedra: degradado del fondo, sin sol, nubes, colina ni prado; donde estaba el prado, una grada o plataforma de piedra con canto (misma geometría). Mapas: vado = arcos de puente y agua oscura (tinte azul verdoso); faro = torre de piedra y haz (tinte azul noche); jardín = columnas con enredadera (tinte verde pizarra). Uno o dos elementos por mapa, sin contorno grueso, más oscuros que el tablero, en vertical y en apaisado (`sc-prop.pt` y `side-scene`). Un solo ambiente animado por mapa: reflejo del agua, haz del faro, luz que entra entre columnas. Se borra todo lo que quede sin uso.
- [ ] **Step 7:** resto de huellas: `theme-color`, `background_color` y fondo de `html` a `#1b2636`; barra de estado de iOS a `black-translucent`; colores de `fx.ts` (`STATUS_ICON`), `DICE` y minimapas.
- [ ] **Step 8:** `rg -n "2b1a3d|43, 26, 61|fff4d9|ffd98a|ffc83d|Grandstander|¡Vamos|¡Casi|Otra vez" src index.html public scripts` solo puede devolver cosas que otra tarea sustituye (dibujo de personajes, casillas, ítems, iconos); se listan en el informe.
- [ ] **Step 9:** construir, capturar (`node scripts/audit/capturas.mjs <carpeta>`), mirar las capturas de los tres tamaños junto a la muestra A y corregir. Pasar `npx tsc --noEmit`, `npm test`, `npm run build`, `npm run e2e`, y las auditorías de palabras, jerarquía, tamaños, accesibilidad, movimiento y peso. Commit: `Piel de piedra: textos, letra, paleta, formas y fondos`.

### Task 2: Tablero

**Files:** Modify `src/ui/game.css`, `src/ui/art.ts` (`pedestalSVG`, `TILE_GLYPH`, `tileIcon`, `crystalSVG`), `src/ui/screens.css` (muestras de casillas).

**Consumes:** variables de la tarea 1. **Produces:** `pedestalSVG(team)` con el mismo `viewBox` 100 × 38; `crystalSVG(team, frac)` con las mismas fases y clases (`c-halo`, `c-spark`, `ph0`–`ph3`).

- [ ] **Step 1:** losas `#c9d0d8`/`#b8c0ca` con canto inferior `#8a94a3` y un filo claro arriba; bandeja `#5a6677` con canto `#343d4b`, esquinas menos redondas. Cada mapa tiñe losa y bandeja sin salir de la piedra. Sin bordes gruesos.
- [ ] **Step 2:** casillas especiales: losa del mismo tono de función que hoy, algo más apagada, con el emblema como grabado o incrustación (línea fina `#161c26`, dos tonos), sin aspecto de pegatina. Despliegue: runa o marca de equipo redonda o hexagonal con las dos flechas.
- [ ] **Step 3:** peanas: disco de piedra (`#98a3b3` / `#5a6677`) con esmalte del color de equipo encima, redondo o hexagonal, como en `fase1-estilo-mixto.jpg`. El color ocupa lo bastante para leerse a 44 px.
- [ ] **Step 4:** cristales: aristas talladas con facetas en tres tonos, línea fina, engaste de piedra; las cuatro fases se distinguen a 40 px; el roto queda gris con esquirlas.
- [ ] **Step 5:** resaltes de mover, atacar, curar, objeto, área y sin visión: mismos tonos, borde fino, legibles sobre piedra; barras de vida, gemas, insignias y pegatinas de equipo con línea fina.
- [ ] **Step 6:** capturas de los tres mapas, corregir, mismas verificaciones que la tarea 1. Commit: `Tablero de piedra: losas, casillas, cristales y peanas`.

### Task 3: Kit de figuras y Orden del Alba

**Files:** Create `src/ui/fig-kit.ts`, `src/ui/fig-alba.ts`; Modify `src/ui/puppets.ts`, `src/ui/puppets.css`, `scripts/audit/lamina.ts`, `scripts/audit/siluetas.ts`; Test `tests/figures.test.ts`.

**Produces (`fig-kit.ts`):**

```ts
export const LINE = '#161c26';
export type Mat = readonly [light: string, base: string, shade: string];
export const M: Record<string, Mat>;            // acero, hierro, oro, tela blanca, carmesí, cuero, madera, hueso, piel…
export interface Fig {
  size?: number; flat?: boolean; gesture: Gesture;
  back?: (slim: boolean) => string;             // capa, cola, asta
  body: (slim: boolean) => string;              // dos dibujos distintos: esbelto y compacto
  head: () => string; hat?: () => string;       // compartidos
  face: Face; arm?: () => string;               // compartidos
  neck?: [number, number]; pivot?: [number, number]; armBehind?: boolean;
  /** Casilla: dónde se coloca y cuánto crece la cabeza (desde el cuello) y el arma (desde el pivote). */
  chibi: { head: [x: number, y: number, k: number]; arm?: [x: number, y: number, k: number] };
  bust: [x: number, y: number, side: number];
}
export function render(id: string, fig: Fig, slim: boolean): string; // contenido del <svg>, con sus <defs>
```

**Decisiones de dibujo:** lienzo 100 × 116, pies en y = 104, mira a la derecha. Esbelta: cabeza de y 13 a 45 centrada en x 50, hombros en 52, cintura en 78. Compacta: cabeza ×1,3–1,4 apoyada en y ≈ 57, hombros 62, cintura 82; el cuerpo se dibuja aparte. Línea 1,6 en esbelta y 2,3 en compacta **ya dibujada** (dentro de un grupo escalado, 2,3 / k). Volumen en dos tonos y brillo con un degradado radial de parada dura por material (`objectBoundingBox`, cx 0,2 cy 0,15 r 1,05: claro solo en metales hasta 0,2; base hasta 0,62; sombra después), con `id` único por SVG. Los detalles finos (remaches, cosidos, emblemas) solo en la esbelta.

- [ ] **Step 1 (prueba primero)** `tests/figures.test.ts`: para cada unidad ya migrada y ambos `lod`: el SVG contiene `p-fig`, `p-body`, `p-head`, `p-eyes`, `e-open`, `e-joy`, `e-hurt`, `e-ko`; esbelta y compacta difieren en `p-body`; no hay `<circle` ni `<ellipse` dentro de `e-open` (ni pupilas redondas ni ojos de botón); dos llamadas seguidas no comparten ningún `id="…"`; cada `url(#x)` tiene su `id="x"` en el mismo SVG; todos los trazos en compacta usan `#161c26`, nunca `#2b1a3d`.
- [ ] **Step 2:** `fig-kit.ts` con lo anterior y la cara: ojos en rendija o luz. Estados: abierto (rendija inclinada, o luz con halo en yelmos), alegría (rendija más ancha y viva), golpe (rendija corta y apretada, tenue), KO (luz apagada: una línea oscura). Boca solo como línea; abierta al atacar, apretada al recibir. `puppets.ts` usa el kit para las figuras migradas y el dibujo antiguo para el resto hasta la tarea 6.
- [ ] **Step 3:** las cinco del Alba (dominante · silueta · objeto en la casilla):
  - Guardián: acero y oro · escudo torre y lanza, penacho carmesí · escudo. Partir de `nuevos.mjs`.
  - Ballestera: carmesí · capucha en punta y capa corta · ballesta ancha en T.
  - Clériga: blanco y oro · túnica larga y estrecha, toca alta · báculo con disco solar.
  - Heraldo: ciruela oscura y latón · gorra con pluma y tabardo · cuerno de guerra largo alzado.
  - Paladina: acero claro y capa carmesí · yelmo con alas, la más alta (élite) · estandarte.
- [ ] **Step 4:** `puppets.css`: mismas claves; transiciones sin sobrepaso; KO y recibir ajustados a figuras esbeltas. `lamina.ts` y `siluetas.ts` con fondo de losa `#c9d0d8`, texto `#1c2330` y peana en cada figura.
- [ ] **Step 5:** lámina a 230, 72 y 44 px con las cinco en los seis estados; mirar, comparar con la muestra y corregir hasta que no haya formas rotas, piezas sueltas ni caras infantiles. Capturas de partida con el Alba. Verificaciones de la tarea 1. Commit: `Orden del Alba redibujada en estilo mixto`.
- [ ] **Step 6 (quien coordina):** prueba a ciegas de edad aparente con 10 revisores: mediana ≥ 12, ninguno < 9. Si no pasa, se corrige antes de seguir.

### Task 4: Círculo de Espinas

**Files:** Create `src/ui/fig-espinas.ts`; Modify `src/ui/puppets.ts`, `tests/figures.test.ts`. **Consumes:** `Fig`, `M`, helpers de `fig-kit.ts`.

- [ ] Bestia: verde musgo y corteza · mole de zarza con espinas de hueso, brazo de raíz · sin arma. Partir de `nuevos.mjs`; la flor morada pasa a baya u ojo de resina, no flor.
- [ ] Cazadora: pelaje rojizo y capa verde · orejas de zorro angulosas, hocico, cola · arco largo.
- [ ] Druida: verde oscuro y barba gris · capucha con astas, barba larga, túnica · cayado retorcido con ámbar.
- [ ] Micomante: violeta oscuro y pálido · sombrero de hongo ancho y ajado que tapa la cara, luces por ojos · incensario de esporas.
- [ ] Fiera alfa: verde negruzco · lobo a cuatro patas, crin de espinas, élite y única silueta horizontal · sin arma.
- [ ] Lámina, corrección, verificaciones, commit: `Círculo de Espinas redibujado en estilo mixto`.

### Task 5: Marea Abisal

**Files:** Create `src/ui/fig-marea.ts`; Modify `src/ui/puppets.ts`, `tests/figures.test.ts`.

- [ ] Coloso de coral: roca verdeazulada y coral · mole ancha con ramas de coral por cuernos, puños de roca, cabeza hundida con dos luces · sin arma.
- [ ] Arponera: escamas verdeazuladas · trenza en aleta, coraza ceñida · arpón largo en diagonal.
- [ ] Sirena: coral y nácar · cola enroscada hacia un lado, melena larga, coraza de conchas de cuello alto · orbe de agua.
- [ ] Hechicera abisal: azul petróleo casi negro · capucha honda con apéndice y farol colgante, dos luces · farol.
- [ ] Leviatán: azul verdoso profundo y vientre pálido · fauces enormes con dientes en sierra, aleta dorsal, garras cortas, élite · sin arma.
- [ ] Lámina, corrección, verificaciones, commit: `Marea Abisal redibujada en estilo mixto`.

### Task 6: Forja de Bronce

**Files:** Create `src/ui/fig-forja.ts`; Modify `src/ui/puppets.ts` (queda solo como fachada: se borra el dibujo antiguo, `LOOKS`, `face` y el maniquí), `src/ui/art.ts`, `tests/figures.test.ts` (recorre `UNITS` enteras).

- [ ] Autómata: latón y hierro · torso-caldera cuadrado, casco con visor, llave de cuerda a la espalda · puño de pistón.
- [ ] Mosquetera: cobre oscuro y cuero · ala ancha con pluma, casaca larga · mosquete largo casi horizontal.
- [ ] Mecánica: delantal de cuero y acero · gafas de soldar en la frente, pelo recogido · llave inglesa enorme.
- [ ] Morterista: hierro y barba · bajo y ancho, casco, tubo de mortero a la espalda · bomba en la mano.
- [ ] Coloso de vapor: cobre y negro · caldera con dos chimeneas, rejilla encendida, puños hasta el suelo, élite · sin arma.
- [ ] Lámina, corrección, verificaciones, commit: `Forja de Bronce redibujada en estilo mixto`.

### Task 7: Ítems, iconos, icono de la app y pantalla de carga

**Files:** Modify `src/ui/art.ts` (`itemGlyph`, `IC`, `logoSVG`), `src/ui/fx.ts` y `src/ui/game.ts` (iconos de estado), `index.html`, `scripts/gen-icons.ts`, `scripts/store-assets.mjs`, `public/icons/*`, `docs/LANZAMIENTO.md` (color de fondo).

- [ ] **Step 1:** los ítems con el acabado del kit (línea fina, dos tonos, brillo en metal) y dibujo propio por facción donde hoy comparten uno; reconocibles a 22 px.
- [ ] **Step 2:** `logoSVG`: cristal tallado mitad azul, mitad rojo, línea fina, engaste de piedra; sin destello amarillo de juguete. `IC.hand` como guantelete o mano sobria con línea fina.
- [ ] **Step 3:** icono de la app: emblema sobre degradado de piedra. Regenerar con `npx tsx scripts/gen-icons.ts` y mirarlo a 192 y 64 px.
- [ ] **Step 4:** pantalla de carga: dentro de `#app` en `index.html`, fondo de piedra y emblema en SVG con estilos permitidos por la CSP de `public/_headers` (sin JS en línea); desaparece al montar la primera pantalla y no empeora el primer pintado.
- [ ] **Step 5:** `store-assets.mjs` con los colores y textos nuevos. Verificaciones, incluida `audit:sin-conexion`. Commit: `Ítems, emblema, icono y pantalla de carga`.

### Task 8: Movimiento y sonido

**Files:** Modify `src/ui/styles.css` (`--pop`), `src/ui/*.css`, `src/ui/fx.ts`, `src/ui/audio.ts`, `src/ui/game.ts`, `src/ui/guide.ts`; Test `tests/ui.test.ts`.

**Produces (`guide.ts`):** `export const HANDS_OFF_TURNS = 3; export function quietTurns(prev: number, hinted: boolean): number` (0 si la mano saltó en ese turno; si no, `prev + 1`).

- [ ] **Step 1 (prueba primero):** `quietTurns(0,false)===1`, `quietTurns(2,false)===3`, `quietTurns(2,true)===0`; ninguna curva `cubic-bezier` de `src/ui/*.css` y `src/ui/*.ts` tiene ordenadas > 1 ni < 0.
- [ ] **Step 2:** `--pop` a `cubic-bezier(0.2, 0.8, 0.2, 1)`; entradas, despliegue, salto de alegría y diálogos sin estirar ni aplastar más de un 6 %, sin rebote final.
- [ ] **Step 3:** golpes: pausa de 60–80 ms en el impacto (atacante y víctima quietos), sacudida corta (≤ 160 ms, 2–4 px; mayor al romper un cristal), retroceso del que recibe en la dirección del golpe. «Rápido» y «reducir movimiento» se respetan. El confeti de victoria pasa a chispas o ascuas doradas sobrias.
- [ ] **Step 4:** sonidos: tono más bajo (en torno a −5 a −7 semitonos), colas más cortas, golpes con cuerpo grave y transitorio seco; curación, victoria y derrota sobrias.
- [ ] **Step 5:** mano guía: si `settings.guideDone`, no es la batalla guiada y `quietTurns` llega a 3, la mano y su latido no vuelven en esa partida. Contador en memoria. «Pistas» sigue mandando; el latido de «Terminar» sin acciones se queda.
- [ ] **Step 6:** `audit:movimiento`, `audit:guia`, e2e y el resto. Commit: `Movimiento con peso, sonido seco y mano que se retira`.

### Task 9: Verificación final, documentos y entrega

- [ ] **Step 1:** todas las órdenes y auditorías; `git diff main -- src/engine src/ai` vacío.
- [ ] **Step 2:** pruebas a ciegas con revisores nuevos: edad aparente (10; mediana ≥ 12, mínimo ≥ 9), «sin leer» ≥ 9/10, siluetas ≥ 18/20, daltonismo (tres simulaciones, azul y rojo distinguibles).
- [ ] **Step 3:** `ponytail-audit`, `ponytail-review`, `code-review`, consejo; corregir y repetir el paso 1.
- [ ] **Step 4:** `docs/screenshots/`, `docs/ARTE.md`, `docs/PERSONAJES.md`, `docs/DESIGN.md`, `README.md`, `docs/LANZAMIENTO.md` al día.
- [ ] **Step 5:** rama, `main` en avance rápido, artefacto privado.
- [ ] **Step 6:** repaso desde un clon limpio de `main`: diseño punto por punto, todas las órdenes, reglas fijas, capturas de los tres tamaños, los 20 personajes y una partida entera en el artefacto. Si algo falla, se arregla y se repite desde el clon.
