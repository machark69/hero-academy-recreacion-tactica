# Cristalia

Duelo táctico por turnos para dos jugadores en un tablero de 9 × 5. Cada turno tienes **5
acciones** para desplegar, mover, atacar, curar o usar objetos; ganas al **romper los dos
cristales** del rival o dejarlo sin unidades. Cuatro facciones originales, tres mapas, IA con
tres niveles y partida a dos en el mismo dispositivo. Funciona en móvil y escritorio, se instala
como app (PWA) y se juega sin conexión.

Recrea las **mecánicas** de *Hero Academy* (Robot Entertainment, 2012): tablero, economía de
acciones, mano y bolsa, casillas especiales, KO/revivir/pisotear y roles de unidad. Nombres,
facciones, arte, sonidos, textos y mapas son originales (arte SVG y sonido generados por código).

<p align="center">
  <img src="docs/screenshots/movil-partida.webp" width="230" alt="Partida en el móvil">
  <img src="docs/screenshots/movil-vista-previa.webp" width="230" alt="Vista previa de una curación antes de confirmar">
  <img src="docs/screenshots/movil-resultado.webp" width="230" alt="Pantalla de resultado">
</p>
<p align="center">
  <img src="docs/screenshots/escritorio-partida.webp" width="700" alt="Partida contra la IA en escritorio, con registro de jugadas y vista previa de una curación">
</p>

Más capturas (menú, preparación, introducción, cortina entre turnos, enciclopedia, tableta, móvil
en horizontal, móvil pequeño de 360 × 640 y hoja del registro) en [`docs/screenshots/`](docs/screenshots/).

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

- **Despliega** una ficha de unidad de tu mano en una de tus dos casillas con flechas (el rival
  no puede pisarlas).
- **Toca una unidad**: azul = mover (salta por encima de todo), rojo = atacar, verde = curar.
  Toca el objetivo para ver la **vista previa exacta** y confirma (con ratón: pasa por encima y
  haz clic).
- **Línea de visión**: las unidades y cristales enemigos tapan los disparos; las casillas en
  alcance pero tapadas se ven rayadas. Curar y usar objetos no la necesita.
- Tienes **5 acciones** por turno (quien empieza, 3 en su primer turno). Puedes **deshacer**
  dentro del turno. Al terminar robas hasta tener 6 fichas.
- Unidad a 0 de vida = **KO**: puede revivirse durante tu siguiente turno; si alguien se mueve
  encima la **pisotea** para siempre.
- Casillas: **Fuerza** (+100 poder), **Bastión** (+20 % res. física), **Égida** (+20 % res.
  mágica), **Asedio** (+300 a todos tus ataques contra cristales por cada unidad tuya encima).
- **Erosión**: desde el turno 80 los cristales se desgastan cada turno, así que nadie se
  atrinchera para siempre.

También se juega con teclado (flechas, Intro, Escape) y con lector de pantalla.

Reglas completas y enciclopedia dentro del juego (*Cómo se juega · Facciones*).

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

Documentación:

- [`docs/RULES.md`](docs/RULES.md): investigación de las reglas del original, con cada dato
  marcado [CONFIRMADO], [SUPUESTO] o [PROPIO], sus fuentes y las correcciones de la auditoría.
- [`docs/DESIGN.md`](docs/DESIGN.md): arquitectura, modelo de datos, máquinas de estados,
  pantallas, IA y criterios de terminado.
- [`docs/FACTIONS.md`](docs/FACTIONS.md): todas las unidades, objetos y mapas con sus cifras.
- [`docs/BALANCE.md`](docs/BALANCE.md): resultados de las simulaciones de equilibrio.
- [`docs/LANZAMIENTO.md`](docs/LANZAMIENTO.md): veredicto, pasos para la web, Google Play y el
  App Store, textos de la ficha y lista de comprobación.
- [`docs/ROADMAP.md`](docs/ROADMAP.md): próximas versiones para que la gente siga jugando.

Privacidad: el juego no recoge datos ([`public/privacidad.html`](public/privacidad.html)).
Fuentes Cinzel y Nunito bajo SIL Open Font License ([`public/licencias.txt`](public/licencias.txt)).

Estructura: `src/engine` (motor puro, determinista y serializable), `src/ai` (evaluación,
búsqueda y Web Worker), `src/ui` (DOM + SVG + Web Animations API, sin framework).
