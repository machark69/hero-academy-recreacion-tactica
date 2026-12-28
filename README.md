# Cristalia

Duelo táctico por turnos para dos jugadores en un tablero de 9 × 5. Cada turno tienes **5
acciones** para desplegar, mover, atacar, curar o usar objetos; ganas al **romper los dos
cristales** del rival o dejarlo sin unidades. Cinco facciones originales, tres mapas, IA con
tres niveles y partida a dos en el mismo dispositivo. Funciona en móvil y escritorio, se instala
como app (PWA) y se juega sin conexión.

Está hecho para jugarse **sin leer**: veinticinco figuras con silueta propia, grandes y por
encima de todo lo demás, un tablero de losas en perspectiva, una mano que señala qué tocar en la primera batalla y un solo botón principal por
pantalla. De abrir el juego a estar jugando hay dos toques.

Todo el contenido es original: nombres, facciones, arte, música, sonidos, textos y mapas. Las
figuras y los tres escenarios son imágenes hechas con inteligencia artificial a partir de encargos
propios (la receta está en [`docs/arte-ia.md`](docs/arte-ia.md)); el resto del arte es SVG por código, y
la música y los sonidos se sintetizan al momento. La única pieza ajena es la letra Nunito, con
licencia libre.

<p align="center">
  <img src="docs/screenshots/movil-menu.webp" width="200" alt="Menú: las cinco capitanas y un botón «Jugar»">
  <img src="docs/screenshots/movil-elegir.webp" width="200" alt="Elegir equipo tocando a una capitana">
  <img src="docs/screenshots/movil-primera-batalla.webp" width="200" alt="Primera batalla: una mano señala la casilla que hay que tocar">
  <img src="docs/screenshots/movil-vista-previa.webp" width="200" alt="Vista previa de una curación con el botón «Curar»">
</p>
<p align="center">
  <img src="docs/screenshots/escritorio-partida.webp" width="700" alt="Partida en escritorio con la vista previa de una curación">
</p>

Más capturas (partida, resultado, cómo se juega, álbum de personajes, tableta y móvil en
horizontal) en [`docs/screenshots/`](docs/screenshots/). Se regeneran con
`npm run build && node scripts/docs-shots.mjs`.

## Jugar

```bash
npm install
npm run dev          # http://localhost:5173 (también en la red local: ver la URL «Network»)
```

Build de producción (con service worker para jugar sin conexión):

```bash
npm run build        # genera dist/
npm run preview      # sirve dist/ en http://localhost:4173
```

`dist/` es estático y funciona en cualquier subcarpeta (`base: './'`). En Netlify y Cloudflare
Pages, `dist/_headers` añade cabeceras de seguridad (CSP) y de caché.

**Publicar en la web, Google Play o el App Store:** guía completa, con textos de la ficha y
recursos, en [`docs/LANZAMIENTO.md`](docs/LANZAMIENTO.md).

### Instalarlo en el móvil

El modo sin conexión y la instalación necesitan **HTTPS** (o `localhost`). Opciones:

1. **Publicar `dist/`** en cualquier hosting estático con HTTPS (GitHub Pages, Netlify,
   Cloudflare Pages, Vercel…). Por ejemplo, con Netlify: arrastra la carpeta `dist/` a
   <https://app.netlify.com/drop>.
2. Abre la URL en el móvil y:
   - **Android (Chrome)**: menú ⋮ → *Instalar aplicación* / *Añadir a pantalla de inicio*.
   - **iPhone/iPad (Safari)**: botón *Compartir* → *Añadir a pantalla de inicio*.
3. Ábrelo una vez con conexión; a partir de ahí funciona sin red.

Para probar rápido en la red de casa sin instalar: `npm run dev` y abre la URL *Network* desde
el móvil (sin modo offline, porque no es HTTPS).

## Cómo se juega (resumen)

- **Saca figuras** de tu mano a una de tus dos casillas con flechas (el rival no puede pisarlas).
- **Toca una figura**: pisadas = mover (salta por encima de todo), rojo = atacar, verde = curar.
  Toca el objetivo para ver la **vista previa exacta** y pulsa el botón amarillo (con ratón:
  pasa por encima y haz clic).
- **Línea de visión**: las unidades y cristales enemigos tapan los disparos; las casillas en
  alcance pero tapadas se ven rayadas. Curar y usar objetos no la necesita.
- Tienes **5 acciones** por turno (quien empieza, 3 en su primer turno). Puedes **deshacer**
  dentro del turno. Al terminar robas hasta tener 6 fichas.
- Figura a 0 de vida = **KO**: puede revivirse durante tu siguiente turno; si alguien se mueve
  encima la **pisotea** para siempre.
- Casillas: **Fuerza** (+100 poder), **Bastión** (+20 % res. física), **Égida** (+20 % res.
  mágica), **Asedio** (+300 a todos tus ataques contra cristales por cada unidad tuya encima).
- **Erosión**: desde el turno 80 los cristales se desgastan cada turno, así que nadie se
  atrinchera para siempre.

En el tablero la vida es una barra y los cristales se agrietan; las cifras exactas están en la
vista previa y en la hoja de cada figura (botón ⓘ). Si pasan 6 s sin tocar nada, una mano
sugiere una jugada (se apaga en *Ajustes → Pistas*).

También se juega con teclado (flechas, Intro, Escape) y con lector de pantalla.

Las cinco tarjetas de reglas, el álbum de personajes y las reglas completas están dentro del
juego (*Cómo se juega*).

## Desarrollo

| Comando | Qué hace |
|---|---|
| `npm test` | Tests del motor de reglas y de la IA (Vitest) |
| `npm run coverage` | Tests con cobertura del motor y la IA |
| `npm run simulate -- --games 1024 --diff medium` | Partidas IA contra IA en paralelo e informe de equilibrio (`--diff hard,medium` enfrenta niveles; `--report fichero.md` guarda el informe) |
| `npm run e2e` | Prueba de interfaz con Playwright: pantallas, guardado, deshacer, modo sin conexión y partidas completas con toques/clics reales en móvil (390 × 844) y escritorio (1440 × 900). Guarda capturas en `screenshots/`. Necesita `npm run build` antes y Playwright con Chromium (`npm i -D playwright && npx playwright install chromium`). `E2E_ONLY=movil-vs-ia npm run e2e` ejecuta solo una prueba; `node scripts/e2e.mjs http://localhost:5173/` la lanza contra el servidor de desarrollo |
| `npm run docs` | Regenera `docs/FACTIONS.md` desde los datos |
| `npm run build:native` | Build para empaquetar con Capacitor (`dist-native/`, sin service worker) |
| `npm run store` | Iconos, gráfico destacado y capturas para las tiendas en `store/` (con `vite preview` en marcha; necesita Playwright) |
| `npm run audit:palabras` | Cuenta las palabras visibles por pantalla y las compara con la versión anterior (menú ≤ 12, partida en reposo ≤ 15, recorrido completo al menos un 60 % menos) |
| `npm run audit:jerarquia` | Recorre cada pantalla y estado y comprueba que hay exactamente un botón principal |
| `npm run audit:guia` | «Solo toco lo que late»: un bot que solo toca el elemento `data-next` termina la primera batalla |
| `npm run audit:movimiento` | Solo se animan `transform` y `opacity`; nada se mueve en bucle con «reducir movimiento» ni con la pestaña oculta |
| `npm run audit:tamanos` | 18 tamaños de 320 × 568 a 2560 × 1440, con giro: nada cortado, tapado ni fuera de los márgenes seguros |
| `npm run audit:tablero` | Con los trece de cada bando en juego: tocar una losa o un cuerpo elige el suyo, ninguna cara ni barra queda tapada y las figuras miden al menos 1,5 cristales |
| `npm run audit:accesibilidad` | axe-core en todas las pantallas y diálogos, y recorrido con teclado (necesita `axe-core` en `NODE_PATH` o `AXE_PATH`) |
| `npm run audit:sin-conexion` | Partida completa sin conexión con las cabeceras de `public/_headers`: 0 bloqueos de CSP |
| `npm run audit:sonido` | Mide cada efecto y 15 minutos de música por mapa, y comprueba que todos los botones suenan y que la música sigue la partida |
| `node scripts/escucha.mjs` | Genera una página para oír toda la música y los efectos, y anotar cuáles molestan |
| `npm run audit:peso` | Peso de `dist/`: JS inicial ≤ 80 kB gzip, CSS ≤ 20 kB gzip, total ≤ 1,5 MB |
| `npm run audit:lighthouse` | Lighthouse móvil, mediana de 3 pasadas (necesita `lighthouse`: `LIGHTHOUSE_BIN`) |

Las auditorías trabajan sobre `dist/` (`npm run build` antes) y usan Playwright, que no es
dependencia del proyecto.

Documentación:

- [`docs/RULES.md`](docs/RULES.md): investigación de las reglas del original, con cada dato
  marcado [CONFIRMADO], [SUPUESTO] o [PROPIO], sus fuentes y las correcciones de la auditoría.
- [`docs/DESIGN.md`](docs/DESIGN.md): arquitectura, modelo de datos, máquinas de estados,
  pantallas, IA y criterios de terminado.
- [`docs/ARTE.md`](docs/ARTE.md): dirección de arte: referencias y principios, paleta, formas,
  tipografía y reglas de movimiento.
- [`docs/PERSONAJES.md`](docs/PERSONAJES.md): las 25 figuras, con epíteto, carácter, frase
  y silueta.
- [`docs/arte-ia.md`](docs/arte-ia.md): cómo se hicieron las imágenes con IA, encargo a encargo, y cómo
  añadir otra que haga juego.
- [`docs/FACTIONS.md`](docs/FACTIONS.md): todas las unidades, objetos y mapas con sus cifras.
- [`docs/BALANCE.md`](docs/BALANCE.md): resultados de las simulaciones de equilibrio.
- [`docs/LANZAMIENTO.md`](docs/LANZAMIENTO.md): veredicto, pasos para la web, Google Play y el
  App Store, textos de la ficha y lista de comprobación.
- [`docs/ROADMAP.md`](docs/ROADMAP.md): próximas versiones para que la gente siga jugando.

Privacidad: el juego no recoge datos ([`public/privacidad.html`](public/privacidad.html)).
Fuente Nunito bajo SIL Open Font License ([`public/licencias.txt`](public/licencias.txt)).

Estructura: `src/engine` (motor puro, determinista y serializable), `src/ai` (evaluación,
búsqueda y Web Worker), `src/ui` (DOM + SVG + Web Animations API, sin framework).
