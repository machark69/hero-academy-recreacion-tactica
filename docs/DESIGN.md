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
    preview.ts     Vista previa de una acción (aplica sobre una copia).
  ai/
    evaluate.ts    Función de evaluación del tablero.
    ai.ts          Búsqueda de jugadas por dificultad (Aprendiz, Veterano, Maestro).
    worker.ts      Web Worker: la IA piensa sin bloquear la interfaz.
    client.ts      Cliente del worker (con alternativa síncrona).
  main.ts          Arranque y enrutado entre pantallas; registro del service worker.
  ui/              DOM + SVG + Web Animations API (sin framework).
    game.ts        Vista y controlador de la partida: tablero, mano, HUD, selección, vista
                   previa, deshacer, turnos de la IA, cortina, pausa, resultado y registro.
    screens.ts     Menú, preparación, reglas + enciclopedia y ajustes.
    fx.ts          Animaciones a partir de los eventos del motor.
    art.ts         Arte SVG procedural de unidades, ítems, casillas, cristales y logotipo.
    text.ts        Bloques de información (estadísticas, habilidades, casillas).
    audio.ts       Efectos sintetizados con Web Audio API.
    storage.ts     Guardado automático y ajustes (localStorage).
    styles.css     Estilos y diseños vertical / horizontal / horizontal compacto.
scripts/
  simulate.ts      Partidas IA vs IA en paralelo (worker_threads), informe de balance.
  gen-docs.ts      Genera docs/FACTIONS.md desde los datos.
  gen-icons.ts     Genera los iconos PNG de la PWA desde el emblema SVG.
  e2e.mjs          Partidas completas con Playwright (móvil y escritorio), offline y capturas.
vite.config.ts     Build con `base: './'` y plugin que genera `sw.js` con todo precacheado.
tests/             Vitest: reglas, ítems, KO, victoria, IA.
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

## 5. Reglas propias de Cristalia (resumen)

- Tablero 9 × 5; 2 cristales de 4500 PV por bando; 3 casillas de despliegue por bando.
- Casillas: **Fuerza** (+100 poder), **Bastión** (+20 % res. física), **Égida** (+20 % res.
  mágica), **Asedio** (+300 contra cristales).
- Daño: `(poder × (1 + arma) + Fuerza) × modificadores × (1 − resistencia)`, redondeado.
  Contra cristales no hay resistencia y se suma Asedio.
- Curación = poder efectivo × multiplicador. Revivir = poder efectivo × multiplicador de revivir.
- Movimiento ortogonal (distancia Manhattan), atravesando aliados; se termina en casilla vacía o
  sobre un cadáver enemigo (pisotón). Alcance de ataque en Manhattan, sin línea de visión.
- KO: el cadáver se retira al final del siguiente turno de su dueño si no se revive. Los ítems
  se conservan; los efectos temporales (pergamino, concha, debilidad y veneno) se pierden.
- Victoria: todos los cristales rivales destruidos o el rival sin unidades (tablero, mano y bolsa).
- Primer turno del jugador inicial: 3 acciones (ajustable a 5).
- Mano inicial con al menos 2 unidades.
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
  Unos 0,2–0,3 s por turno en un portátil.
- Urgencia: con los turnos la IA arriesga más (menos peso a la amenaza, más al avance y a los
  cristales) para que las partidas avancen.
- La IA solo ve lo que vería un jugador: el tablero, su mano y el tamaño de la mano rival; no
  el contenido de la mano rival.
- Resultados medidos (128 partidas cada uno): Maestro gana a Veterano el 86,7 %; Veterano gana
  a Aprendiz el 92,2 %.

## 8. Pantallas

1. **Menú**: Continuar (si hay partida guardada), Contra la IA, Dos jugadores, Cómo se juega,
   Ajustes.
2. **Preparación**: facción de cada jugador (con su plantel), mapa (con minimapa), dificultad de
   la IA, quién empieza.
3. **Partida**: HUD (facción, vida de cada cristal, unidades restantes, turno, erosión),
   tablero, panel de información (ficha de unidad/ítem/casilla, vista previa con confirmar),
   contador de acciones, deshacer, terminar turno (pide confirmación si sobran acciones), mano y
   bolsa. En escritorio, registro de jugadas. Introducción de 4 pasos la primera vez.
4. **Transición**: banner de turno; en dos jugadores, cortina que oculta la mano y gira el
   tablero hacia el jugador activo.
5. **Pausa**: continuar, reglas, sonido, velocidad, guardar y salir, rendirse.
6. **Victoria/derrota**: ganador, motivo, estadísticas de ambos bandos, revancha, menú.
7. **Reglas/tutorial**: guía ilustrada y enciclopedia de las 4 facciones (unidades e ítems).
8. **Ajustes**: sonido, volumen, animaciones rápidas, acciones del primer turno, amenaza rival,
   girar tablero, borrar partida guardada.

Diseños: **vertical** (tablero 5 × 9 con el jugador abajo), **horizontal** (9 × 5 con panel
lateral) y **horizontal compacto** para móviles tumbados.

## 9. Criterios de "terminado"

- [x] `npm run build` sin errores ni avisos de TypeScript.
- [x] Tests del motor en verde, cobertura del motor ≥ 95 % de líneas (98 tests; motor: 100 % de líneas, 97,6 % de ramas).
- [x] ≥ 500 partidas IA vs IA sin cuelgues ni partidas bloqueadas; cada facción entre 40 % y 60 % (512 partidas, 46–53 %; ver `BALANCE.md`).
- [x] Partidas completas jugadas con Playwright y clics reales, en móvil (390 × 844) y escritorio (1440 × 900) (`npm run e2e`).
- [x] Capturas revisadas: legibilidad, alineación, contraste (también tableta 820 × 1180 y móvil horizontal 844 × 390).
- [x] Funciona sin conexión tras la primera carga (service worker, comprobado en la prueba E2E) y es instalable (manifest + iconos).
- [x] Guardado automático: recargar la página permite continuar la partida (comprobado en la prueba E2E).
