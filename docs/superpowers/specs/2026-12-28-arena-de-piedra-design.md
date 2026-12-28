# Cristalia · piel «Arena de piedra» — diseño

Fecha: 2026-12-28 · Rama: `claude/arena-de-piedra` · `main` no se toca hasta la aprobación final.

## Para qué

El juego se entiende sin leer (prueba «sin leer» 10/10), pero su dueño lo ve «hecho para niños
pequeños» y eso le quita las ganas de enseñarlo. Se quiere **igual de fácil de jugar, con aspecto de
juego de estrategia para adolescentes y adultos**. Es un cambio de piel: lo que se ve y lo que se lee.
No es un rediseño de pantallas ni de reglas.

## Metas

- Que nadie le eche menos de 12 años al juego al ver una captura (prueba a ciegas).
- Conservar la facilidad: «sin leer» ≥ 9/10 repetida con la piel nueva; siluetas ≥ 18/20.
- Bandos inconfundibles a tamaño de casilla, también con daltonismo.
- Mantener peso, modo sin conexión, accesibilidad y Lighthouse como están hoy.

## Fuera de alcance

- Reglas, números, IA, formato de guardado (`src/engine/`, `src/ai/`): cero cambios.
- Disposición de pantallas, posición y tamaño de botones, flujo de la partida guiada.
- Aspectos intercambiables, temas, modos nuevos, portada pintada, imágenes generadas dentro del juego.
- `public/privacidad.html`, `public/_headers`, `vite.config.ts`.

## Sería un fracaso si

- Los personajes quedan como «los mismos muñecos con el ceño fruncido».
- Se pierde la distinción azul/rojo en el tablero o baja el contraste de botones y texto.
- Vuelve el aspecto oscuro, frío y lleno de texto de la primera versión.
- Aparece el nombre o el arte de cualquier otro juego. Todo el arte es original y dibujado por código.

## Caminos considerados

| Camino | Qué es | Por qué sí / no |
|---|---|---|
| **A. Fantasía estilizada por código, piel «Arena de piedra»** (elegido) | Mismo motor de dibujo SVG, nueva paleta, acabado y proporciones | Sin dependencias ni licencias; pesa lo mismo; el dueño eligió esta piel entre tres muestras |
| B. Táctico sobrio | Volver a fichas e interfaz oscura | Es la versión que ya se rechazó por ilegible |
| C. Ilustración pintada | Imágenes hechas fuera e incrustadas | Rompe peso y coherencia entre 20 personajes; licencias sin verificar |

Dentro de A, para los personajes se enseñaron tres opciones y el dueño eligió el **estilo mixto**:
figura esbelta en panel y retrato, versión compacta del mismo personaje en la casilla.

Muestras aprobadas: `2026-12-28-muestra/pieles.jpg` (piel A) y
`2026-12-28-muestra/fase1-estilo-mixto.jpg` (Guardián y Bestia de zarzas). El SVG de esos dos
personajes está en `2026-12-28-muestra/nuevos.mjs` como referencia de acabado, no como código final.

## La piel

**Paleta** (sustituye las variables de `src/ui/styles.css` y las losas de `game.css`):

| Uso | Color |
|---|---|
| Línea y texto | `#1c2330` (línea de dibujo `#161c26`) |
| Texto secundario | `#5b6678` |
| Paneles | `#eef0f2` / `#d9dee5` |
| Acento (botón principal) | `#f2b33d` / sombra `#a86e0c` |
| Azul | `#2f8fe6` / `#155a9c` |
| Rojo | `#e5483f` / `#96211c` |
| Losas | `#c9d0d8` / `#b8c0ca` / canto `#8a94a3` |
| Bandeja del tablero | `#5a6677` / `#343d4b` |
| Fondo | degradado `#4a6079` → `#27364a` → `#141c28` |

El color saturado se reserva para bandos, héroes y el botón principal. Lo demás es piedra y metal.

**Fondo de los tres mapas.** Se quitan sol, nubes, prado, setas y juncos. Cada mapa conserva su
identidad con el tinte del degradado y uno o dos elementos de arquitectura en piedra (vado: arcos y
agua oscura; faro: torre y haz; jardín: columnas con enredadera). Los ambientes animados se reducen
a uno por mapa.

**Letra.** Se retira Grandstander. Títulos y botones en Nunito 900, ya instalada, sin dependencias
nuevas. *(Decisión mía; si tras la primera entrega sigue leyéndose infantil, se propone otra letra y
se pide permiso para la dependencia.)*

**Formas de interfaz.** Radio de botones y paneles de 0,5 rem; borde fino de 0,09 rem; sombra
inferior dura de 0,2 rem más una sombra difusa. Nada de contorno negro grueso de pegatina.

**Personajes** (los 20, y cristales, peanas e ítems):

- Proporción de unas tres cabezas en panel y retrato. En la casilla, versión compacta del mismo
  dibujo: cabeza y hombros mayores, cuerpo más bajo, **dibujada a propósito, no aplastada por
  transformación** como en la muestra.
- Línea fina `#161c26` (1,6 en retrato, ~2,3 en casilla sobre lienzo de 100), sombra en dos tonos por
  pieza, un brillo en metal.
- Un color dominante y una silueta propia por personaje; ojos como rendijas o luces, sin pupilas
  redondas, mofletes ni flores.
- Peana azul redonda, roja hexagonal: el bando se distingue por color y por forma.
- Se mantienen las poses y animaciones existentes de cada personaje (mismas claves, mismo ritmo).

**Textos.** Informar, no consolar ni hacer gracias:

| Hoy | Nuevo |
|---|---|
| «¡Vamos!» | «Jugar» |
| «¡Casi!» | «Derrota» |
| «Otra vez» | «Revancha» |
| «¡Victoria!» / «¡Gana Azul!» | «Victoria» / «Gana Azul» |

Las frases de personaje (`src/ui/cast.ts`) se reescriben con carácter seco; se van las onomatopeyas y
los «ups». Epítetos y rasgos infantiles («risueño», «rarito») se cambian por otros con oficio.

**Movimiento y sonido.** Los rebotes elásticos (`--pop`) pasan a una curva sin sobrepaso; los golpes
ganan una pausa de 60–80 ms y una sacudida corta; los sonidos sintetizados bajan de tono y acortan la
cola. La mano guía y el latido dejan de aparecer cuando el jugador ya completó la batalla guiada y
lleva tres turnos sin quedarse parado.

## Decisiones de detalle (mías, tras la revisión del diseño)

1. **Caras y gestos.** Se conserva el esqueleto por piezas actual (cuerpo, cabeza, brazo, ojos) y sus
   estados (alegría, golpe, KO, parpadeo, mirada hacia el objetivo). Los ojos pasan a rendijas o luces
   que cambian de forma y brillo según el estado; en los yelmos cerrados el gesto lo llevan la luz del
   visor y el cuerpo. `puppets.css` se reajusta, no se borra.
2. **Peso.** El tope de 80 kB de JS inicial no se sube. La versión compacta comparte cabeza, brazos y
   arma con la esbelta; solo se redibujan cuerpo y proporciones. Si aun así no cabe, el arte de
   retrato se carga aparte al abrir el álbum.
3. **Colores con función en el tablero** (casillas especiales, resaltes de mover/atacar/curar, barras
   de vida, insignias, gemas de acción): conservan su tono actual. Solo se ajusta su claridad si hace
   falta para el contraste sobre la piedra.
4. **Mano guía.** Fuera de la batalla guiada usa el temporizador de inactividad que ya existe. Si el
   jugador ya terminó la batalla guiada y encadena tres turnos propios sin que salte, la mano queda
   apagada el resto de esa partida (contador en memoria, nada nuevo guardado). El ajuste «pistas»
   sigue mandando. El latido del botón «Terminar» sin acciones se queda.
5. **Quién juzga las pruebas a ciegas.** Revisores nuevos que solo ven capturas, como en las rondas
   anteriores. Edad aparente: 10 revisores, pasa si la mediana es ≥ 12 y ninguno dice menos de 9. Se
   hace por primera vez tras el primer equipo, cuando corregir aún es barato. La última palabra es
   del dueño.
6. **Detalle en la casilla.** La versión compacta lleva silueta, color dominante y un único objeto
   identificador (lanza, arco, bastón…). Capa, emblemas y adornos pueden quedarse solo en el retrato.

## Orden de entrega (cada paso se enseña antes del siguiente)

1. Textos, letra, paleta, formas de interfaz y fondos de los tres mapas.
2. Tablero: losas, casillas especiales, cristales y peanas.
3. Personajes, equipo por equipo (alba → espinas → marea → forja). Parada tras el primero.
4. Movimiento y sonido.
5. Verificación completa y, con el visto bueno del dueño, paso a `main`.

## Verificación

- Tras cada paso: `tsc`, pruebas (138), `npm run build`, `npm run e2e`, y las auditorías de
  `scripts/audit/` (tamaños, accesibilidad, jerarquía, palabras, movimiento, sin conexión, peso).
- Las auditorías y scripts que llevan colores o textos actuales fijados (`siluetas.ts`, `lamina.ts`,
  `gen-icons.ts`, `store-assets.mjs`, y cualquier otra que falle por ello) se actualizan a la piel
  nueva sin relajar el criterio.
- Nuevas al final: prueba a ciegas de edad aparente (≥ 12), «sin leer» (≥ 9/10), siluetas (≥ 18/20),
  simulación de daltonismo de azul/rojo en el tablero.
- Capturas de `docs/screenshots/` e imágenes de tienda regeneradas; `docs/ARTE.md`,
  `docs/PERSONAJES.md` y `docs/DESIGN.md` al día.

## Queda a criterio de quien lo construya

- El dibujo concreto de cada personaje, dentro de las reglas de arriba y de su rol.
- Los elementos de arquitectura de cada mapa y el tinte exacto de su fondo.
- Icono de la app y pantalla de carga, coherentes con la piel.
- Cómo organizar el código de dibujo, respetando la estructura actual de `src/ui/`.
