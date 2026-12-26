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
5. **Un juguete vivo.** Figuras con carácter sobre peanas, un tablero dentro de un paisaje y una
   interfaz que parece un objeto. Nada debe recordar a un panel de control (`ARTE.md`,
   `PERSONAJES.md`).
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
    puppets.ts     Las 20 figuras: muñecos SVG por partes (cuerpo, cabeza, ojos, boca, brazo o
                   arma) con dos niveles de detalle, ficha de tablero y retrato.
    cast.ts        Carácter de cada figura: epíteto, tres rasgos, frase y una línea por
                   habilidad y objeto (todas de 12 palabras o menos).
    world.ts       Escenario de cada mapa en capas y sus detalles vivos; pausa las animaciones
                   de ambiente con la pestaña oculta.
    life.ts        Parpadeo y gestos de reposo de las figuras.
    guide.ts       Primera batalla guiada: semilla, mapa y rival fijos; semillas de las pistas.
    fx.ts          Animaciones a partir de los eventos del motor. Un único ayudante (`anim`)
                   decide qué se ve con «reducir movimiento».
    art.ts         Iconos, objetos, casillas, cristales (tres fases de grietas) y logotipo.
    text.ts        Bloques de información (estadísticas, habilidades, casillas).
    audio.ts       Efectos sintetizados con Web Audio API.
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
                   peso y Lighthouse.
public/            privacidad.html, licencias.txt (fuentes OFL), _headers (CSP y caché para
                   Netlify/Cloudflare Pages), manifest e iconos.
vite.config.ts     Build con `base: './'` y plugin que genera `sw.js` con todo precacheado
                   (lista ordenada: el mismo código da el mismo `sw.js`). `--mode native`
                   (`npm run build:native`) genera `dist-native/` sin service worker para
                   empaquetar con Capacitor.
tests/             Vitest: reglas, ítems, KO, victoria, IA y ramas defensivas del motor;
                   `ui.test.ts` comprueba el elenco y que la primera batalla guiada se gana.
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
la esconde y se apaga en Ajustes («Pistas»).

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

Las cuatro comparten la estructura de bolsa del original: **13 unidades** (3 tanques,
3 tiradores, 3 sanadores, 3 magos, 1 élite) y **15 ítems** (3 armaduras, 3 armas,
3 cascos, 2 pociones, 2 hechizos de área, 2 especiales). Las cifras definitivas, tras el
balanceo, están en `docs/FACTIONS.md`, que se genera desde los datos.

| Facción | Color | Estilo | Firma |
|---|---|---|---|
| **Orden del Alba** | oro y marfil | sólida y curativa | Guardián que empuja, Heraldo con rayo en cadena, Paladina con aura de curación, Pergamino ×3 |
| **Marea Abisal** | turquesa y añil | control y drenaje | Arponera que atrae, Sirena que debilita, Hechicera que roba vida, Leviatán que devora cadáveres, Concha protectora |
| **Forja de Bronce** | cobre y hierro | asedio y área | Autómata rompecristales, Mosquetera perforante, Mecánica que repara cristales, Morterista de área, Coloso sísmico, Bomba de brea |
| **Círculo de Espinas** | verde y violeta | movilidad y desgaste | Bestia con espinas, Cazadora rematadora, Druida de curación en área, Micomante venenoso, Fiera alfa que recupera acciones |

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

De abrir el juego a estar jugando hay dos toques: «Jugar» y «¡Vamos!».

1. **Menú**: «Jugar» gigante (o «Seguir» si hay partida guardada), «2 jugadores» como
   secundario y dos iconos: cómo se juega y ajustes. Las cuatro capitanas en la colina.
2. **Elegir equipo**: se toca una de las cuatro capitanas, que saluda con su frase. Rival, mapa
   y nivel se eligen solos (Aprendiz en las tres primeras partidas). Con dos jugadores elige
   primero Azul y después Rojo.
3. **Más opciones**: facción de cada bando, mapa, nivel y quién empieza. Es la preparación
   completa de antes, a un toque de «Elegir equipo».
4. **Partida**: marcador con las dos capitanas y sus cristales (la vida se ve en el brillo y en
   las grietas, sin cifras), tablero dentro del escenario del mapa, figuras con barra de vida,
   panel de la ficha elegida con una frase y el botón ⓘ que abre la hoja con los números, gemas
   de acción, deshacer, «Terminar» y la mano de fichas. Con una vista previa abierta el botón
   principal es «Usar»; «Terminar» solo pasa a principal cuando quedan 0 acciones. El equipo de
   una figura es una pilita de pegatinas junto a su peana (la última encima); cuáles son se ve
   junto al nombre al tocarla. Sin nada elegido, el panel es una píldora con tres dibujos: mano,
   figura y losa.
5. **Transición**: banner de turno; en dos jugadores, cortina que oculta la mano y gira el
   tablero hacia el jugador activo.
6. **Pausa**: seguir, sonido, velocidad, pistas, cómo se juega, registro, salir y rendirse (lo
   destructivo solo vive aquí).
7. **Resultado**: fiesta de tres figuras con confeti o consuelo de la capitana propia; «Otra
   vez», salir y los números de la partida detrás de un icono.
8. **Cómo se juega**: cinco tarjetas ilustradas de 8 palabras o menos y el álbum de las 20
   figuras (epíteto y frase); la hoja de cada figura y de cada objeto, y las reglas completas,
   están a un toque.
9. **Ajustes**: sonido, volumen, pistas, rápido, ver peligro, girar tablero, acciones del primer
   turno y borrar la partida guardada. *Acerca de*: versión, privacidad y licencias.

Diálogos: empezar una partida nueva con otra guardada pide confirmación; si la IA no se puede
cargar aparece «La IA no ha podido jugar» con *Reintentar*, *Recargar* y *Salir al menú*.

Botón Atrás del sistema (Android, gesto o navegador): cada pantalla deja una entrada en el
historial. Atrás cierra la hoja de detalles, deselecciona, abre o cierra la pausa, vuelve de
reglas, ajustes y preparación al menú, y desde el menú sale de la app.

Actualizaciones (web): el service worker nuevo se instala y **espera**; la página abierta sigue
con sus archivos (también los de la IA) y el menú ofrece «Actualizar». Al aceptar, el worker
nuevo se activa, borra la caché anterior y la página se recarga; la partida guardada continúa.

Diseños: **vertical** (tablero 5 × 9 con el jugador abajo), **horizontal** (9 × 5 con panel
lateral) y **horizontal compacto** para móviles tumbados. Cada mapa tiene dos decorados: en
vertical los objetos asoman por los bordes del tablero; en horizontal se agrupan enteros en la
columna derecha, sobre la tarjeta de información, que se apoya en las gemas y en «Terminar». En vertical el panel de información
tiene altura fija (el tablero no cambia de tamaño al seleccionar) y los detalles se abren en una
hoja flotante; en pantallas bajas (< 720 px) un modo apretado compacta marcador, panel, barra y
mano para dar más sitio al tablero. Todas las medidas van en rem: en un móvil 1 rem son 16 px
y en tableta y escritorio la raíz crece con el lado corto de la ventana, así que botones, texto
y trazos escalan a la vez. Probado de 320 × 568 a 2560 × 1440, con giro de pantalla
(`scripts/audit/tamanos.mjs`).

Accesibilidad: diálogos modales con el foco atrapado y devuelto al cerrar, fondo inerte, tablero
manejable con flechas, Intro y Escape (Escape suelta la selección, abre y cierra la pausa y
vuelve atrás fuera de la partida), cada casilla con su descripción para lectores de pantalla,
contraste AA y respeto a «reducir movimiento» (sin bucles ni sacudidas, solo fundidos). Cada
texto que el rediseño quitó de la vista sigue en el `aria-label` de su elemento.

## 9. Criterios de "terminado"

- [x] `npm run build` sin errores ni avisos de TypeScript.
- [x] Tests del motor en verde, cobertura del motor ≥ 95 % de líneas (129 tests; motor: 100 % de líneas, ramas, funciones y sentencias con Vitest 5).
- [x] ≥ 500 partidas IA vs IA sin cuelgues ni partidas bloqueadas; cada facción entre 40 % y 60 % (1024 partidas, 47,7–52,1 %; ver `BALANCE.md`).
- [x] Partidas completas jugadas con Playwright y clics reales, en móvil (390 × 844) y escritorio (1440 × 900) (`npm run e2e`).
- [x] Capturas revisadas: legibilidad, alineación, contraste (también tableta 820 × 1180 y móvil horizontal 844 × 390).
- [x] Funciona sin conexión tras la primera carga (service worker, comprobado en la prueba E2E) y es instalable (manifest + iconos).
- [x] Guardado automático: recargar la página permite continuar la partida (comprobado en la prueba E2E).
- [x] Accesibilidad: axe-core sin infracciones en 41 pantallas, diálogos y estados (móvil y escritorio); Lighthouse 100 en rendimiento, accesibilidad, buenas prácticas y SEO (también con la CSP de `_headers`).
- [x] Motor de Safari (WebKitGTK): partida completa, recarga a mitad de turno, sin conexión y actualización de versión.
- [x] Preparado para publicar: política de privacidad, licencias, cabeceras de seguridad, build nativo y recursos de tienda (ver `LANZAMIENTO.md`).
