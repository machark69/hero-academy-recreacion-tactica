# Cristalia — Documento de diseño

Duelo táctico por turnos para 2 jugadores, con las mecánicas descritas en `docs/RULES.md`.
Nombre, facciones, unidades, ítems, mapas, arte y sonido son originales.

## 1. Pilares de diseño

1. **Cada acción cuenta.** 5 acciones libres por turno: la tensión viene de elegir entre
   desplegar, avanzar, golpear, curar o equipar.
2. **Información clara.** Antes de confirmar un ataque se ve el daño exacto, quién cae KO y a
   quién salpica. El motor es determinista: la vista previa nunca miente.
3. **Riesgo y rescate.** Una unidad KO puede revivirse un turno; el rival puede pisotearla.
4. **Facciones con identidad**, todas con los mismos 5 roles para que se aprendan rápido.
5. **Una arena de piedra.** Figuras con oficio sobre peanas, un tablero de losas talladas y una
   interfaz sobria de piedra y metal. El color vivo es para los bandos, los héroes y la acción
   principal (`ARTE.md`, `PERSONAJES.md`).
6. **Sin leer.** Quien aún no lee juega su primer turno sin ayuda: iconos, una mano que señala y
   un solo botón principal por pantalla. Las cifras exactas están a un toque, no a la vista.

## 2. Arquitectura

```
src/
  engine/          Motor de reglas puro (sin DOM). Determinista y serializable.
    types.ts       Tipos de estado, acciones y eventos.
    data/          Facciones, unidades, ítems y mapas (solo datos).
    rng.ts         PRNG con semilla (mulberry32) guardado dentro del estado.
    setup.ts       Creación de partida, bolsa y mano inicial.
    rules.ts       Acciones legales, aplicación de acciones, fin de turno, victoria.
    combat.ts      Fórmulas de daño, curación, KO y efectos.
    los.ts         Línea de visión (línea supercover entre centros de casilla).
    preview.ts     Vista previa de una acción (aplica sobre una copia).
  ai/
    evaluate.ts    Función de evaluación del tablero.
    levels.ts      Nombres y descripciones de las dificultades (sin cargar la IA).
    ai.ts          Búsqueda de jugadas por dificultad (Aprendiz, Veterano, Maestro).
    worker.ts      Web Worker: la IA piensa sin bloquear la interfaz.
    client.ts      Cliente del worker: tiempo límite de 12 s y, si el worker falla, la IA se
                   carga aparte y piensa en el hilo principal.
  main.ts          Arranque y enrutado entre pantallas, botón Atrás del sistema (historial) y
                   registro del service worker con aviso de versión nueva.
  ui/              DOM + SVG + Web Animations API (sin framework).
    game.ts        Vista y controlador de la partida: tablero, mano, marcador, selección, vista
                   previa, deshacer, turnos del rival, cortina, pausa, resultado, registro y
                   la mano que guía (primera batalla y pistas).
    screens.ts     Menú, elegir equipo, «Más opciones», álbum + cinco tarjetas de reglas y
                   ajustes.
    arte/          Las 25 figuras y los 3 escenarios, en WebP (ver `arte-ia.md`).
    puppets.ts     Medidas de cada figura, su eje, su recorte de retrato y sus heridas.
    cast.ts        Carácter de cada figura: epíteto, tres rasgos, frase y una línea por
                   habilidad y objeto (todas de 12 palabras o menos).
    world.ts       Escenario de cada mapa y sus detalles vivos; pausa las animaciones
                   de ambiente con la pestaña oculta.
    life.ts        Balanceo de reposo de las figuras.
    guide.ts       Primera batalla guiada: semilla, mapa y rival fijos; semillas de las pistas.
    fx.ts          Animaciones a partir de los eventos del motor. Un único ayudante (`anim`)
                   decide qué se ve con «reducir movimiento».
    art.ts         Iconos, objetos, casillas, cristales (tres fases de grietas) y logotipo.
    text.ts        Bloques de información (estadísticas, habilidades, casillas).
    audio.ts       La mesa de sonido: canales de música y efectos, arranque tras el primer toque y
                   silencio al ocultar el juego. Lo demás se carga aparte (`import()`):
    score.ts       La partitura, solo datos: qué notas suenan en cada compás según la partida.
    synth.ts       Los instrumentos (Web Audio, sin grabaciones), la sala y el limitador.
    music.ts       Programa la partitura un poco por delante y cambia de ambiente.
    sfx.ts         Las recetas de los efectos.
    mood.ts        De la partida al ambiente: quién juega, quién va herido, qué cristal peligra.
    storage.ts     Guardado automático y ajustes (localStorage, con memoria de respaldo).
                   Cada partida guardada lleva `SAVE_VERSION`; al abrirla se migra
                   (`MIGRATIONS`) y se valida. Si es ilegible se aparta en
                   `cristalia.save.rescue` y el menú lo avisa.
    styles.css     Base: colores, tipografía, botones y diálogos. Todas las medidas van en
                   rem y la raíz crece con el lado corto de la ventana.
    screens.css, game.css, puppets.css, world.css
                   Pantallas, partida, figuras y escenarios.
scripts/
  simulate.ts      Partidas IA vs IA en paralelo (worker_threads), informe de balance.
  gen-docs.ts      Genera docs/FACTIONS.md desde los datos.
  gen-icons.ts     Genera los iconos PNG de la PWA desde el emblema SVG.
  e2e.mjs          Partidas completas con Playwright (móvil y escritorio), offline y capturas.
  store-assets.mjs Iconos, gráfico destacado y capturas para las tiendas (`npm run store`).
  audit/           Comprobaciones repetibles de la interfaz (ver § 10): palabras, jerarquía,
                   «solo toco lo que late», movimiento, tamaños, accesibilidad, sin conexión,
                   sonido, peso y Lighthouse.
  escucha.mjs      Página para oír toda la música y los efectos y anotar cuáles molestan.
public/            privacidad.html, licencias.txt (fuentes OFL), _headers (CSP y caché para
                   Netlify/Cloudflare Pages), manifest e iconos.
vite.config.ts     Build con `base: './'` y plugin que genera `sw.js` con todo precacheado
                   (lista ordenada: el mismo código da el mismo `sw.js`). `--mode native`
                   (`npm run build:native`) genera `dist-native/` sin service worker para
                   empaquetar con Capacitor.
tests/             Vitest: reglas, ítems, KO, victoria, IA y ramas defensivas del motor;
                   `ui.test.ts` comprueba el elenco y que la primera batalla guiada se gana;
                   `figures.test.ts`, que hay una imagen por unidad, bien medida, y sus heridas.
```

El motor no conoce la interfaz. La interfaz solo llama a `legalActions`, `applyAction`,
`previewAction` y `endTurn`, y anima la lista de **eventos** que devuelve cada acción.

## 3. Modelo de datos

```ts
GameState {
  version, mapId, turn, current: 0|1, ap, firstTurnAp,
  players: [{ faction, hand: TileId[], bag: TileId[] }, …],
  units: UnitState[], crystals: CrystalState[],
  rng: number,            // estado del PRNG: mismo estado + misma acción = mismo resultado
  nextId, winner: 0|1|null, winReason: 'crystals'|'units'|'surrender'|null,
  refundUsed, repairUsed, // límites "una vez por turno"
  stats: { kos, crystalDmg, damage, healing, actions }
}
UnitState {
  id, def, owner, x, y, hp, maxHp, ko, koTurn,
  items: string[],         // ranuras ocupadas: armor, weapon, ward, boots, charm
  scroll, shell, weak, poison, poisonDmg
}
CrystalState { id, owner, x, y, hp, maxHp }
Action = deploy | move | attack | heal | item | discard | end
GameEvent = deploy | move | stomp | attack | damage | heal | revive | ko | push | chain
          | crystalBreak | equip | aoe | remove | status | discard | draw | refund
          | turn | erosion | win
```

Las fichas de la mano son identificadores de definición (unidad o ítem). La bolsa es una
lista; robar usa el PRNG del estado.

## 4. Máquina de estados

### Partida (motor)

```
Setup ──► TurnoActivo(jugador, acciones)
TurnoActivo ──acción legal (coste 1)──► TurnoActivo(acciones−1)   [comprueba victoria]
TurnoActivo ──fin de turno (o acciones = 0 y el jugador confirma)──► FinDeTurno
FinDeTurno: retirar cadáveres propios caducados → rellenar mano a 6 → cambiar jugador
          → erosión (desde el turno 80) → efectos de inicio (veneno, regeneración, aura)
          → TurnoActivo(rival, 5)
Cualquier estado ──victoria──► Terminada(ganador)
```

### Interacción (interfaz)

```
Libre ──toca unidad propia──► UnidadSeleccionada (resalta mover/atacar/curar)
Libre ──toca ficha de la mano──► FichaSeleccionada (resalta despliegue o objetivos)
UnidadSeleccionada ──toca casilla de movimiento──► Animando ──► Libre/UnidadSeleccionada
UnidadSeleccionada ──toca objetivo──► VistaPrevia (números, KO, área)
VistaPrevia ──confirmar (botón o segundo toque)──► Animando ──► Libre
VistaPrevia ──toca otra cosa──► cancela
Cualquiera ──Deshacer──► restaura el estado anterior del turno
Fin de turno ──► Transición (en pasar-y-jugar, pantalla de "pasa el dispositivo")
            ──► turno de la IA (Web Worker, acciones animadas una a una)
```

Deshacer solo actúa dentro del turno actual. Es justo porque dentro del turno no hay azar: solo se
roba al terminar.

**La mano que guía.** En la primera batalla una mano animada señala qué tocar y un único
elemento late (`data-next`): la ficha de la mano, la casilla, «Usar» o «Terminar». La jugada que
señala es la que propone la IA en nivel Veterano para ese estado, con una semilla que depende
solo del turno y de las acciones que quedan, así que la batalla es reproducible. En cualquier
otra partida, tras 6 s sin tocar nada, la misma mano sugiere una jugada legal; tocar otra cosa
la esconde y se apaga en Ajustes («Pistas»). Tras tres turnos propios sin que haga falta, se retira el resto de la
partida.

## 5. Reglas propias de Cristalia (resumen)

- Tablero 9 × 5; 2 cristales de 4500 PV por bando; 2 casillas de despliegue por bando en la
  columna del fondo, prohibidas para las unidades rivales.
- Casillas: **Fuerza** (+100 poder, antes de porcentajes), **Bastión** (+20 % res. física),
  **Égida** (+20 % res. mágica), **Asedio** (+300 a todos tus ataques contra cristales por cada
  unidad tuya sobre una casilla de Asedio; escalado en cadenas y áreas).
- Daño: `(poder + Fuerza) × (1 + arma) × modificadores × (1 − resistencia)`, redondeado a la
  unidad. Contra cristales no hay resistencia y se suma el Asedio.
- Curación = poder efectivo × multiplicador (×3 con pergamino). Revivir = poder efectivo ×
  multiplicador de revivir; la poción revive con 100 PV en cualquier lugar.
- Movimiento: cualquier casilla libre a distancia Manhattan ≤ movimiento; se salta por encima
  de todo. No se puede acabar en un cristal ni en un despliegue rival. Acabar sobre un cadáver lo
  pisotea (los sanadores no pisan cadáveres propios: los reviven).
- Ataques: alcance en Manhattan y **línea de visión**: unidades enemigas vivas y cristales
  enemigos tapan los disparos (nunca a distancia 1 ni en la diagonal inmediata). Curas, objetos
  y el fuego en parábola de la Morterista no la necesitan.
- Desplegar sobre un cadáver propio en tu casilla de despliegue lo pisotea; un cadáver en su
  casilla de despliegue lo destruye un ataque enemigo adyacente.
- Empuje: solo a una casilla libre; una unidad viva nunca acaba en un despliegue rival.
- Cadena: 100 % → 80 % → 60 %, a enemigos o cristales vecinos (8 direcciones), nunca hacia atrás;
  prioridad recto > lateral > diagonal, luego menos vida, luego orden de lectura.
- KO: el cadáver se retira al final del siguiente turno de su dueño si no se revive. Conserva
  los objetos y el pergamino; pierde concha, debilidad y veneno.
- Victoria: todos los cristales rivales destruidos o el rival sin unidades vivas (tablero, mano y
  bolsa; las KO no cuentan).
- Primer turno del jugador inicial: 3 acciones (ajustable a 5).
- Mano inicial con al menos 3 unidades.
- Reparar un cristal propio (Mecánica): como máximo una vez por turno.
- **Erosión** (regla anti-bloqueo propia): desde el turno global 80, al empezar cada turno los
  cristales del jugador activo pierden 100 × (rondas transcurridas + 1): 100, 100, 200, 200,
  300… Si así cae su último cristal, gana el rival. Garantiza que ninguna partida se eternice
  (sin ella, en simulación aparecían asedios mutuos infinitos entre facciones con mucha curación).
- Rendirse: disponible en el menú de pausa.

## 6. Facciones (originales)

Las cinco comparten la estructura de bolsa del original: **13 unidades** (3 tanques,
3 tiradores, 3 sanadores, 3 magos, 1 élite) y **15 ítems** (3 armaduras, 3 armas,
3 cascos, 2 pociones, 2 hechizos de área, 2 especiales). Las cifras definitivas, tras el
balanceo, están en `docs/FACTIONS.md`, que se genera desde los datos.

| Facción | Color | Estilo | Firma |
|---|---|---|---|
| **Orden del Alba** | oro y marfil | sólida y curativa | Guardián que empuja, Heraldo con rayo en cadena, Paladina con aura de curación, Pergamino ×3 |
| **Marea Abisal** | turquesa y añil | control y drenaje | Arponera que atrae, Sirena que debilita, Hechicera que roba vida, Leviatán que devora cadáveres, Concha protectora |
| **Forja de Bronce** | cobre y hierro | asedio y área | Autómata rompecristales, Mosquetera perforante, Mecánica que repara cristales, Morterista de área, Coloso sísmico, Bomba de brea |
| **Círculo de Espinas** | verde y violeta | movilidad y desgaste | Bestia con espinas, Cazadora rematadora, Druida de curación en área, Micomante venenoso, Fiera alfa que recupera acciones |
| **Teatro de Máscaras** | hueso, negro y ciruela | trueque y remate | Forzudo que debilita, Cuchillera que lanza por encima, Titiritera que levanta caídos, Ilusionista que cambia de sitio con su blanco, Arlequín que crece con cada caído |

## 7. Inteligencia artificial

- **Evaluación**: material (vida, valor de rol, ítems), cristales, amenazas del rival en su
  próximo turno, unidades KO rescatables o pisoteables, casillas especiales y avance.
- **Fácil (Aprendiz)**: voraz con ruido; a veces elige jugadas peores y no mira amenazas.
- **Normal (Veterano)**: voraz completa, acción a acción, con amenazas y oportunidades.
- **Difícil (Maestro)**: búsqueda en haz (anchura 6) sobre secuencias de hasta 8 acciones y
  respuesta simulada del rival (voraz, sin ver su mano) para los 4 mejores finales de turno.
  Unos 0,13 s por turno de media (máximo medido: 0,36 s) en un portátil.
- Urgencia: con los turnos la IA arriesga más (menos peso a la amenaza, más al avance y a los
  cristales) para que las partidas avancen.
- La IA solo ve lo que vería un jugador: el tablero, su mano y el tamaño de la mano rival; no
  el contenido de la mano rival.
- Conoce las reglas v2: línea de visión, saltos, despliegues prohibidos y el Asedio global (valora
  tener unidades en casillas de Asedio cerca de los cristales rivales).
- Resultados medidos (128 partidas cada uno): Maestro gana a Veterano el 84,4 %; Veterano gana
  a Aprendiz el 91,4 %.

## 8. Pantallas

De abrir el juego a estar jugando hay dos toques: «Jugar» y otra vez «Jugar».

1. **Menú**: «Jugar» gigante (o «Seguir» si hay partida guardada), «2 jugadores» como
   secundario y dos iconos: cómo se juega y ajustes. Las cinco capitanas en la arena.
2. **Elegir equipo**: se toca una de las cinco capitanas, que saluda con su frase. Rival, mapa
   y nivel se eligen solos (Aprendiz en las tres primeras partidas). Con dos jugadores elige
   primero Azul y después Rojo.
3. **Más opciones**: facción de cada bando, mapa, nivel y quién empieza. Es la preparación
   completa de antes, a un toque de «Elegir equipo».
4. **Partida**: marcador con las dos capitanas y sus cristales (la vida se ve en el brillo y en
   las grietas, sin cifras), tablero dentro del escenario del mapa, figuras con barra de vida,
   panel de lo elegido, gemas de acción, deshacer, «Terminar» y la mano de fichas (la bolsa es una
   ficha más). El panel enseña dibujo y nombre, con las insignias de lo que lleva debajo; la frase
   queda para el lector de pantalla y los números, tras el botón ⓘ. Mide siempre lo mismo, haya
   figura, objeto, vista previa o nada, así que el tablero no se mueve al tocar. Con una vista
   previa abierta el botón principal es el verbo («Usar», «Atacar»…) y se ve a quién le toca y la
   cifra; «Terminar» solo pasa a principal cuando quedan 0 acciones. El equipo de una figura son
   insignias enteras en el borde de su losa: tres, dos o una según el tamaño de la casilla; si
   lleva más, la última dice cuántas faltan («+2»). Las barras de vida van en una capa propia, encima
   de todas las figuras. Sin nada elegido, el panel es una píldora con tres dibujos (mano, figura, losa) que se apaga
   mientras la mano guía señala: una sola pista a la vez.
5. **Transición**: banner de turno; en dos jugadores, cortina que oculta la mano y gira el
   tablero hacia el jugador activo.
6. **Pausa**: seguir, sonido, música, velocidad y pistas (sobre pizarra si están encendidos,
   sobre papel y cruzados por una barra si no), cómo se juega (libro), registro (lista), salir y rendirse. Lo destructivo solo
   vive aquí y es lo menos vistoso de la bandeja: una bandera roja sobre papel.
7. **Resultado**: «Victoria» con tres figuras y ascuas doradas, o «Derrota» con la capitana propia;
   «Revancha», salir y los números de la partida detrás de un icono.
8. **Cómo se juega**: cinco tarjetas ilustradas de 8 palabras o menos y el álbum de las 20
   figuras (nombre y frase; el epíteto, los rasgos y los números están en su hoja). La hoja de
   cada figura y de cada objeto, y las reglas completas, están a un toque.
9. **Ajustes**: sonido y música (cada uno con su volumen), pistas, rápido, ver peligro, girar tablero, acciones del primer
   turno y borrar la partida guardada. *Acerca de*: versión, privacidad y licencias.

Diálogos: empezar una partida nueva con otra guardada y borrar la guardada piden confirmación; si
la IA no se puede cargar aparece «El rival no responde» con *Reintentar*, *Recargar* y *Salir*.

Botón Atrás del sistema (Android, gesto o navegador): fuera del menú hay siempre una entrada de más
en el historial, que se quita al volver a él. En la partida, Atrás cierra la hoja de detalles,
deselecciona y abre o cierra la pausa. Fuera de ella cierra el diálogo abierto (reglas completas,
licencias, una pregunta) y, si no hay ninguno, hace lo mismo que «Volver»: de «Más opciones» a elegir
equipo, de la elección de Rojo a la de Azul, de las reglas a la partida en pausa o al menú. Desde el
menú sale de la app a la primera.

Actualizaciones (web): el service worker nuevo se instala y **espera**; la página abierta sigue
con sus archivos (también los de la IA) y el menú ofrece «Actualizar». Al aceptar, el worker
nuevo se activa, borra la caché anterior y la página se recarga; la partida guardada continúa.

Diseños: **vertical** (tablero 5 × 9 con el jugador abajo), **horizontal** (9 × 5 con columna
lateral) y **horizontal compacto** para móviles tumbados. Cada mapa tiene dos decorados: en
vertical los objetos asoman por los bordes del tablero; en horizontal se apoyan enteros sobre la
tarjeta de la columna derecha, que tiene altura fija y descansa en las gemas y en «Terminar». En
tableta el panel y la barra se recogen al ancho del tablero y crecen de escala. En pantallas
bajas (< 720 px) un modo apretado compacta marcador, panel, barra y mano para dar más sitio al
tablero. Los detalles se abren siempre en una hoja flotante. Reglas, ajustes y «Más opciones»
comparten la arena de piedra con el menú, y «Volver» ocupa la misma esquina en todas. Todas las
medidas van en rem: en un móvil 1 rem son 16 px y en tableta y escritorio la raíz crece con el
lado corto de la ventana, así que botones, texto y trazos escalan a la vez. Probado de
320 × 568 a 2560 × 1440, con giro de pantalla (`scripts/audit/tamanos.mjs`).

Accesibilidad: diálogos modales con el foco atrapado y devuelto al cerrar, fondo inerte, tablero
manejable con flechas, Intro y Escape (Escape suelta la selección, abre y cierra la pausa y
vuelve atrás fuera de la partida), cada casilla con su descripción para lectores de pantalla,
contraste AA y respeto a «reducir movimiento» (sin bucles ni sacudidas, solo fundidos). Cada
texto que el rediseño quitó de la vista sigue en el `aria-label` de su elemento.

## 9. Criterios de "terminado"

- [x] `npm run build` y `npm run build:native` sin errores ni avisos de TypeScript.
- [x] Tests en verde (254; motor: 100 % de líneas, ramas, funciones y sentencias).
- [x] ≥ 500 partidas IA vs IA sin cuelgues ni partidas bloqueadas; cada facción entre 40 % y 60 % (3200 partidas con cinco facciones, 46,1–53,0 %; ver `BALANCE.md`).
- [x] Partidas completas jugadas con Playwright y toques reales, en móvil y escritorio, contra la IA y a dos jugadores (`npm run e2e`).
- [x] Funciona sin conexión tras la primera carga y con la política de seguridad de `_headers`: partida entera, 0 bloqueos (`audit:sin-conexion`). Instalable (manifest + iconos).
- [x] Guardado automático: recargar la página permite continuar la partida (`npm run e2e`).
- [x] Accesibilidad: axe-core sin infracciones en 90 comprobaciones de pantallas, diálogos y estados (móvil y escritorio) y teclado correcto. Lighthouse móvil: 99 en rendimiento y 100 en accesibilidad, buenas prácticas y SEO.
- [x] De 320 × 568 a 2560 × 1440 y girando: 18 tamaños, 252 comprobaciones, nada se corta ni se sale.
- [x] Peso: JS inicial 61 kB gzip (tope 80), CSS 14,2 kB gzip (tope 20), `dist/` 1296 kB (tope 1536), de ellos unos 900 de figuras y escenarios.
- [x] Motor de Safari (WebKitGTK): partida completa, recarga a mitad de turno, sin conexión y actualización de versión (la partida completa, repetida con esta versión, también en Firefox 162; lo demás, medido en la v1.0).
- [x] Preparado para publicar: política de privacidad, licencias, cabeceras de seguridad, build nativo y recursos de tienda (ver `LANZAMIENTO.md`).

Criterios propios de la interfaz («arena de piedra» y «sin leer»):

| Criterio | Resultado |
|---|---|
| Palabras visibles | Menú 3 (tope 12); partida en reposo 1 (tope 15); recorrido menú → elegir → batalla → resultado, 18 frente a 420: un 95,7 % menos (objetivo, 60 %). Ningún párrafo pasa de 12 palabras. |
| Jerarquía | 22 pantallas y estados con exactamente 1 botón principal, de 56 px o más. En partida, sin nada que confirmar y con acciones por gastar, no hay principal: lo que toca es el tablero. |
| «Solo toco lo que late» | Un bot que solo toca el elemento `data-next` termina la primera batalla: 157 toques, gana en el turno 25. |
| «Sin leer» | Con el texto oculto, un revisor sin contexto dijo qué tocaría en 10 momentos: 10 de 10. |
| Siluetas | Lámina de las 25 fichas a 36 px en gris: dos revisores sin contexto emparejaron 25 de 25 con sus retratos. |
| Lectura del tablero | Dos lectores sin contexto transcribieron el tablero lleno, en vertical y en horizontal: 90 de 90 losas bien (quién, bando, cristal, vacía y color de la vida), lo mismo que con el tablero plano de antes. Lo encuentran algo menos cómodo (7 de 10 frente a 8): las figuras grandes tapan parte de la losa de atrás. |
| Edad aparente | Cinco revisores a ciegas, solo con capturas de esta versión: edad típica del jugador entre 13 y 18–25 (objetivo: mediana ≥ 12 y ninguna < 9). Los revisores son modelos de IA, no personas. |
| Daltonismo | Simulación de protanopia, deuteranopia y tritanopia: los colores de los bandos siguen muy lejos (ΔE 77,6, 101,3 y 122,1) y la peana cambia además de forma. |
| Movimiento | Solo `transform` y `opacity`; con la pestaña oculta no queda nada en marcha; con «reducir movimiento», 0 bucles y solo fundidos. |

## 10. Decisiones de la interfaz

Una línea por decisión, para no reabrirlas sin motivo.

- **Tipografía**: Nunito, 900 en títulos y botones; OFL y servida desde el propio juego. Grandstander se retiró por infantil.
- **Sin librería de animación**: Web Animations API y CSS dan los muelles y secuencias que hacían falta; `motion` no se añadió.
- **Solo `transform` y `opacity`**, y bucles parados con la pestaña oculta. Las entradas sí terminan aunque la página nazca oculta.
- **La primera pantalla no nace invisible**: si todo arranca con opacidad 0 y después solo lo mueve el compositor, el navegador a veces no registra ningún «primer pintado» (una de cada cuatro cargas, medido). La clase `boot` lo evita.
- **«Reducir movimiento»**: sin bucles ni sacudidas; lo que entraba con movimiento, se funde. El halo del botón principal se queda quieto y visible.
- **Latido**: el botón que toca lleva un halo blanco que se expande (`.btn.pulse`, `[data-next]`); es la misma señal en menú, preparación y partida.
- **Primera batalla guiada**: semilla 7 en Vado de Ámbar, con estado inicial construido con la API pública del motor; la mano señala la jugada que propone la IA.
- **Pistas**: tras 6 s sin tocar, la mano sugiere una jugada legal; se apaga en Ajustes y en la pausa. Mientras la mano señala, la píldora de dibujos calla.
- **La mano entra tumbada** cuando señala la fila de abajo, por el lado con sitio, para no tapar lo de arriba.
- **Equipos por forma además de color**: marco redondo para Azul, hexagonal para Rojo.
- **Vida sin cifras**: barra en las figuras; brillo y grietas en tres fases en los cristales. Los números exactos, en la vista previa y en la hoja ⓘ.
- **Frases fuera de la vista, no fuera del juego**: cada texto retirado sigue como `aria-label` o texto solo para lector de pantalla.
- **Insignias de equipo por tamaño de casilla** (3, 2 o 1) en vez de una pila superpuesta, que se leía como un fallo.
- **Panel de altura fija** en cada diseño: el tablero no cambia de tamaño al seleccionar.
- **Lo destructivo, en la pausa** y sin relleno: «Rendirse» no puede ser lo más vistoso de la bandeja.
- **Escala en rem** con la raíz ligada al lado corto de la ventana: tableta y escritorio no se quedan con controles de móvil.
- **Barra de estado de iOS en `black-translucent`**: sobre la piedra oscura la hora se lee en blanco. Sin probar en un teléfono físico.
- **`zoom` en Ajustes para tableta** y `:has()` en la vista previa: mejoras progresivas; donde no existen, el diseño base sigue siendo válido.

## 11. Auditorías repetibles

Todas trabajan sobre la carpeta construida (`npm run build` antes) y están en `scripts/audit/`.
Playwright, axe-core y Lighthouse no son dependencias del proyecto: se toman de `NODE_PATH` y,
para Lighthouse, de `LIGHTHOUSE_BIN` o del `PATH`, con el Chrome de `CHROME_PATH`.

| Orden | Qué comprueba |
|---|---|
| `npm run audit:palabras` | Palabras visibles por pantalla, párrafo más largo y recorrido completo frente a `main` (`palabras-main.json`). |
| `npm run audit:jerarquia` | Exactamente un botón principal, de 56 px o más, en cada pantalla y estado. |
| `npm run audit:guia` | El bot que solo toca `data-next` termina la primera batalla; con una carpeta, guarda los 10 momentos sin texto. |
| `npm run audit:movimiento` | Solo `transform` y `opacity`, nada en marcha con la pestaña oculta, «reducir movimiento», pistas y arranque en frío (12 cargas con «primer pintado»; menú entero si la página nace oculta). |
| `npm run audit:tamanos` | 18 tamaños y sus giros: nada cortado, fuera de márgenes seguros ni solapado. |
| `npm run audit:accesibilidad` | axe-core en pantallas, diálogos y estados, y recorrido con teclado. |
| `npm run audit:sin-conexion` | Con las cabeceras de `_headers` y sin red: partida completa, licencias y 0 bloqueos de la política de seguridad. |
| `npm run audit:sonido` | Mide los 57 efectos y 15 minutos de música por mapa, comprueba que cada botón suena y que la música sigue una partida real. Detecta averías, no si gusta. |
| `npm run audit:peso` | JS inicial, CSS y `dist/` frente a sus topes. |
| `npm run audit:lighthouse` | Lighthouse móvil, mediana de tres pasadas, con sus umbrales. |

`scripts/audit/capturas.mjs` saca las capturas de revisión (móvil, tableta y escritorio) y
`lamina.ts` la lámina de siluetas.

## 12. Música y sonido

Todo es original y se sintetiza al momento: no hay grabaciones, muestras ni melodías de terceros.
Un solo motivo, **re-la-sol-do**, recorre el juego. El menú lo canta entero; la victoria por fin lo
resuelve en do mayor; la derrota lo dice al revés. Los efectos con nota usan la misma escala.

**La música**

| Lo que pasa | Lo que cambia |
|---|---|
| Mapa | Escala, tempo y ambiente: agua (Vado), mar y campana (Faro), gotas (Jardín) |
| Tu equipo | Instrumento: metal (Alba), agua con vibrato (Marea), yunque (Forja), cuerda (Espinas) |
| Hay heridos · ha caído un cristal | Entra el tambor · entra la figura rítmica |
| Tu cristal, a un tercio de vida o menos | Latido y roce de semitono |
| El del rival, a un tercio o menos | La figura sube de octava |
| Turno del rival | Calla la melodía y se cierra el brillo |
| Ventana abierta · nadie toca en 25 s · en 2 min | Se aparta · calla la melodía · se duerme el audio |
| Golpe · cristal roto | Baja un instante · calla dos segundos |

De cada tres vueltas, una es solo para respirar. Las capas cambian al empezar un compás.

**Los efectos.** Cada uno contesta a una pregunta y tiene siempre su señal visible: se puede jugar
en silencio.

| Pregunta | Sonidos | Lo que se ve |
|---|---|---|
| ¿Me ha hecho caso? | tocar, elegir, abrir, cerrar, encender, «¿seguro?», no se puede | el botón se hunde, la ventana, el cambio |
| ¿A quién le toca? | tu turno (agudo), el rival (grave), sin acciones | el rótulo, las gemas, «Terminar» en dorado |
| ¿Qué ha pasado? | 10 armas, impacto, cura, estados, caída, empujón, casilla especial… | la animación, la cifra, el icono |
| ¿Voy bien? | golpe al cristal, cristal roto, tu cristal peligra, final | las grietas, el marcador, el resultado |

Mudos a propósito: el fin de turno y el de partida en el motor (los cantan el rótulo y la pantalla
del resultado), pasar el ratón y los toques mientras juega el rival. Un botón sin sonido propio
suena a «clic», así que ninguno queda mudo por olvido. `tests/score.test.ts` exige que todo suceso
nuevo del motor suene o se apunte aquí.
