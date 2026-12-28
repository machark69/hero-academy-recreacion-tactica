# Reglas de referencia — investigación sobre *Hero Academy* (Robot Entertainment, 2012)

Este documento recoge lo que se pudo confirmar sobre las **mecánicas** del juego original
(cerrado el 8 de abril de 2019) y cómo se trasladan a **Cristalia**, la recreación de
uso personal. Cristalia replica las reglas y el ritmo; **no** usa nombres, personajes,
arte, sonidos, textos ni mapas del original. Las facciones, unidades, objetos y mapas de
Cristalia son originales (ver `docs/DESIGN.md` y `docs/FACTIONS.md`).

Etiquetas:

- **[CONFIRMADO]**: lo dice al menos una fuente (guía, código de un clon, tesis, wiki de fans o reseña). Se cita la fuente.
- **[SUPUESTO]**: no se encontró la cifra o la regla exacta. Se eligió un valor razonable y se documenta.
- **[PROPIO]**: regla nueva de Cristalia que no existe en el original.

> **Nota de método.** La red del entorno de desarrollo bloquea la wiki de fans, Destructoid y
> la mayoría de blogs, y la petición para abrirla fue rechazada. La información se obtuvo de los
> extractos del buscador y, sobre todo, de tres fuentes alojadas en GitHub que sí eran
> accesibles (ver «Fuentes»):
>
> 1. **Guía de Hamlet** (*Hero Academy guide*, 2012), la referencia de reglas más completa de la
>    comunidad, reproducida íntegra en el proyecto de fans *fan-academy* (`aboutText.ts`).
> 2. **hero-aicademy**, el clon en Java de Niels Justesen (ITU) usado para investigación en IA,
>    con las cifras del juego en el código.
> 3. **Tesis de máster de Justesen** (ITU, 2015), *Artificial Intelligence for Hero Academy*,
>    cuyo capítulo 2 describe las reglas.
>
> Cuando las fuentes discrepan se anota la discrepancia y la opción elegida.

---

## 1. Tablero

| Regla | Estado | Cristalia |
|---|---|---|
| Tablero de 9 × 5 casillas | [CONFIRMADO] tesis de Justesen; *The Digital Fix* («nine by five»); los 7 mapas de *fan-academy* son de 9 × 5 | Igual. |
| 2 cristales por bando de 4500 PV en los mapas normales | [CONFIRMADO] guía de Hamlet; hero-aicademy (`4500`); *fan-academy*: 3000 PV con 3 cristales, 4500 con 2, 9000 con 1 | 2 cristales de 4500 PV en los tres mapas. |
| El daño a los cristales es permanente | [CONFIRMADO] Destructoid | Igual, con una excepción [PROPIO]: la Mecánica de la Forja repara un cristal una vez por turno. |
| 2 casillas de despliegue por bando, en la columna del fondo | [CONFIRMADO] tesis y artículos de Justesen («45 − 4 − 2 = 39 casillas»); todos los mapas de *fan-academy*; mapa *Outdoor Four Crystal Cluster* (A1 y A5) | Igual. |
| Las unidades enemigas no pueden entrar en tu casilla de despliegue, ni siquiera para pisotear | [CONFIRMADO] guía de Hamlet; Justesen excluye esas casillas de las legales | Igual. Tampoco se puede empujar allí a una unidad viva. |
| Desplegar sobre un cadáver propio en tu casilla de despliegue lo pisotea | [CONFIRMADO] guía de Hamlet | Igual. |
| Un cadáver en su propia casilla de despliegue lo destruye un ataque enemigo adyacente | [CONFIRMADO] guía de Hamlet | Igual («destrozar el cuerpo», 1 acción). |
| Se despliega solo en casillas de despliegue propias libres | [CONFIRMADO] Justesen («unoccupied deploy zone») | Igual (o sobre un cadáver propio, que se pisotea). |

### Casillas especiales

| Casilla | Estado | Cristalia |
|---|---|---|
| Ataque (espada) | [CONFIRMADO] +100 de poder (Destructoid); se suma **antes** de los porcentajes (Hamlet). hero-aicademy lo suma después del arma: se sigue a Hamlet | Casilla de **Fuerza**: +100 de poder antes de porcentajes. |
| Defensa (escudo) | [CONFIRMADO] +20 % de resistencia física (Destructoid, Hamlet) | **Bastión**: +20 % física. |
| Defensa mágica | [CONFIRMADO] +20 % de resistencia mágica (Hamlet; TouchArcade, actualización de abril de 2012: «Resist boost») | **Égida**: +20 % mágica. |
| Asalto (cristal) | [CONFIRMADO] +300 al daño contra cristales **por cada unidad propia** que esté sobre una casilla de asalto, acumulable, sin tipo, ignora resistencias, reducido en ataques de área y cadena (Hamlet). Gamezebo: «aumenta el ataque de todo el equipo contra cristales» | **Asedio**: igual (+300 × unidades propias encima, escalado por el factor de la cadena o el área). |
| Teletransporte y velocidad | [CONFIRMADO] existen en algunos mapas (Hamlet) | No se usan. |

Una unidad solo recibe la bonificación mientras está encima (Destructoid).

## 2. Turno y economía de acciones

| Regla | Estado | Cristalia |
|---|---|---|
| 5 acciones por turno | [CONFIRMADO] Destructoid; Hamlet; hero-aicademy | Igual. |
| Una unidad puede actuar varias veces por turno, en cualquier orden | [CONFIRMADO] Justesen; foros | Igual. |
| Cuesta 1 acción: desplegar, mover, atacar, curar o revivir, habilidad, equipar, usar objeto, devolver una ficha a la bolsa | [CONFIRMADO] Hamlet | Igual. Devolver una ficha la sustituye al final del turno. |
| El jugador que empieza tiene **3 acciones** en su primer turno | [CONFIRMADO] Hamlet (agosto de 2012) la da como regla del juego; hero-aicademy (`STARTING_AP = 3`); obligatoria en las ligas (*League Rules*). En marzo de 2012 Wyatt Cheng aún la discutía como propuesta: probablemente llegó en un parche | 3 acciones (configurable a 5 en Ajustes). |
| Mano de 6 fichas, se rellena desde una bolsa propia y limitada | [CONFIRMADO] reseñas; Destructoid; Justesen | Igual; se rellena al terminar tu turno. |
| La mano inicial siempre tiene al menos 3 unidades | [CONFIRMADO] Hamlet (hero-aicademy reparte exactamente 3) | Al menos 3. |
| No hay *mulligan* | [CONFIRMADO] ZTGD | Igual. |
| Bolsa de 28 fichas: 13 unidades y 15 objetos | [CONFIRMADO] Hamlet (recuento del Council); blog de Wyatt Cheng | Cada facción de Cristalia tiene su propia bolsa (ver `FACTIONS.md`). |
| Quién empieza se sortea | [CONFIRMADO] Justesen | Se elige o se sortea al crear la partida. |

## 3. Movimiento

| Regla | Estado | Cristalia |
|---|---|---|
| Solo en ortogonal: una diagonal cuenta como 2 casillas (distancia Manhattan) | [CONFIRMADO] *Out of Eight* (2012); Hamlet | Igual para mover y para el alcance. |
| Se **salta** por encima de cualquier unidad o cristal: solo importa que la casilla final esté libre | [CONFIRMADO] tesis de Justesen («can jump over any number of units along their path»); hero-aicademy y *fan-academy* no comprueban el camino | Cualquier casilla libre a distancia Manhattan ≤ movimiento. La animación recorre el camino más corto y salta los obstáculos. |
| No se puede acabar en un cristal ni en la casilla de despliegue enemiga | [CONFIRMADO] Hamlet; Justesen | Igual. |
| Moverse sobre un cadáver lo elimina para siempre (pisotón), sea de quien sea | [CONFIRMADO] Hamlet («any player»); reseñas | Igual. [PROPIO] Los sanadores no pisan cadáveres propios: al tocarlos se entiende que quieres revivirlos. |

## 4. Combate

| Regla | Estado | Cristalia |
|---|---|---|
| Daño físico y mágico; cada unidad tiene resistencias propias | [CONFIRMADO] wiki (Caballero: 20 % física, 0 % mágica) | `daño = poder × (1 − resistencia)`, como en hero-aicademy, redondeado a la unidad. |
| **Línea de visión**: los ataques a distancia los bloquean unidades enemigas vivas y cristales enemigos en la línea; los aliados no bloquean; un objetivo adyacente o en la diagonal inmediata nunca está tapado | [CONFIRMADO] Hamlet; hero-aicademy (línea *supercover*). Indicios en la wiki: el Granadero «sin restricciones de línea de visión», el Espía tapa a sus aliados | Igual, con línea *supercover* (Bresenham / Dedu). Las casillas en alcance pero tapadas se marcan rayadas. |
| Curaciones y objetos no necesitan línea de visión | [CONFIRMADO] Hamlet | Igual. |
| Fuego indirecto (Granadero) ignora la línea de visión | [CONFIRMADO] wiki; *heroacademystrategy* | La **Morterista** de la Forja dispara en parábola y la ignora. |
| Nadie puede curarse ni potenciarse a sí mismo | [CONFIRMADO] Hamlet; wiki (Clériga) | Igual: nadie puede elegirse. [PROPIO] La Druida sí recibe su propia salpicadura cuando cura a alguien de al lado. |
| Empuje: solo si la casilla de destino está libre; nunca a la casilla de despliegue enemiga salvo que la unidad esté KO | [CONFIRMADO] Hamlet; wiki (Caballero) | Igual; los cadáveres también se pueden empujar. |
| Ataque en cadena del mago: 100 % → 80 % → 60 % | [CONFIRMADO con discrepancia] wiki 100/80/60; Hamlet y hero-aicademy 100/75/56; Destructoid 100/75/50 | 100/80/60. Salta a enemigos o cristales adyacentes, nunca hacia atrás. |
| El orden de la cadena no es aleatorio: depende de la dirección del disparo | [CONFIRMADO] Wyatt Cheng; Destructoid («parece aleatorio pero es consistente») | Determinista: recto > lateral > diagonal; a igualdad, menos vida; después, orden de lectura. |
| Tirador débil cuerpo a cuerpo (50 %) | [CONFIRMADO] Hamlet; wiki | La Ballestera del Alba hace ×0,5 a distancia 1; los tiradores de las otras facciones tienen debilidades propias. |
| Una unidad no puede llevar dos objetos del mismo tipo; los de tipos distintos se acumulan | [CONFIRMADO] Destructoid; logro *Well Equipped* | Igual. |

## 5. KO, revivir y pisotón

| Regla | Estado | Cristalia |
|---|---|---|
| A 0 PV la unidad queda KO (cadáver) en su casilla | [CONFIRMADO] Destructoid; Gamezebo | Igual. |
| El cadáver desaparece si alguien lo pisa, si un hechizo de área lo destruye o si su dueño termina un turno completo sin revivirlo | [CONFIRMADO] Hamlet; Justesen; Destructoid | Igual. |
| Revivir: sanador (2 × su poder) o poción | [CONFIRMADO] wiki (Clériga: cura 3 × poder, revive 2 × poder); Hamlet | Igual. |
| La poción cura 1000 PV o revive con **100 PV**, en cualquier lugar del tablero | [CONFIRMADO] Hamlet; Justesen; hero-aicademy (`POTION_REVIVE = 100`); GameFAQs («revive anywhere») | Igual, también en la casilla de despliegue rival: se queda en pie allí hasta que la echen. |
| El equipo se conserva al caer y al revivir | [CONFIRMADO] wiki («with its equipment intact»); *fan-academy* | Igual, pergamino incluido. |
| El hechizo de área destruye los cadáveres enemigos; los que mata quedan KO | [CONFIRMADO] wiki; Destructoid; *fan-academy* | Igual. |
| KO no cuenta como unidad viva para la derrota por eliminación | [CONFIRMADO] Hamlet («aunque quede un objeto para revivir») | Igual. |

## 6. Objetos (equivalentes del Council)

| Objeto | Estado |
|---|---|
| Arma: +50 % de poder | [CONFIRMADO] Destructoid; Hamlet; hero-aicademy |
| Armadura: +20 % física y +10 % de PV máximos | [CONFIRMADO] Hamlet; Justesen; hero-aicademy |
| Casco: +20 % mágica y +10 % de PV máximos | [CONFIRMADO] Destructoid; Hamlet |
| Pergamino: ×3 el siguiente ataque **o curación** | [CONFIRMADO] Hamlet; Justesen; wiki |
| Hechizo de área 3 × 3: 350 de daño mágico | [CONFIRMADO] wiki; Destructoid; hero-aicademy (`INFERNO_DAMAGE = 350`) |
| Poción: cura 1000 o revive con 100 | [CONFIRMADO] (ver arriba) |

En Cristalia cada facción tiene objetos propios con estos papeles; sus cifras están en `FACTIONS.md`.

## 7. Condiciones de victoria

| Regla | Estado |
|---|---|
| Destruir todos los cristales rivales | [CONFIRMADO] Wikipedia; Hamlet; Justesen |
| Dejar al rival sin unidades: cuentan las del tablero, la mano y la bolsa; las KO no cuentan | [CONFIRMADO] Hamlet; hero-aicademy cuenta bolsa, mano y tablero |

## 8. Equipos del original (solo como referencia de roles)

Cada equipo tenía 5 tipos de unidad con papeles fijos: **luchador (tanque), tirador, lanzador
(mago), apoyo (sanador) y súper unidad**, más objetos de equipo, pociones y hechizos.

### Council (humanos) [CONFIRMADO]

| Papel | Copias | Datos (Hamlet, hero-aicademy, wiki) |
|---|---|---|
| Luchador (Knight) | 3 | 1000 PV, poder 200 físico, alcance 1, mov. 2, 20 % física; empuja 1 casilla si puede. Destructoid da 1200 PV (discrepancia). |
| Tirador (Archer) | 3 | 800 PV, 300 físico, alcance 3, mov. 2; 50 % cuerpo a cuerpo. |
| Lanzador (Wizard) | 3 | 800 PV, 200 mágico, alcance 2, mov. 2, 10 % mágica; cadena de hasta 3 objetivos. |
| Apoyo (Cleric) | 3 | 800 PV, 200 mágico, alcance 2, mov. 2; cura 3 × poder, revive 2 × poder. |
| Súper unidad (Ninja) | 1 | 800 PV, 200 físico, alcance 2, mov. 3; doble daño cuerpo a cuerpo; intercambia su sitio con un aliado. |

Objetos: 3 armas, 3 armaduras, 3 cascos, 2 pergaminos, 2 hechizos de área y 2 pociones.
Total: 13 unidades + 15 objetos = **28 fichas**.

### Otros equipos [CONFIRMADO, descripciones]

- **Dark Elves**: luchador mágico con salpicadura; tiradora cuyo primer golpe **atrae** al objetivo;
  nigromante que crea fantasmas con los caídos; sacerdotisa que cura y **reduce a la mitad** el
  siguiente ataque del enemigo golpeado; súper unidad que **drena** cadáveres. Robo de vida.
- **Dwarves**: luchadora que cura y revive; tirador con área; granadero de fuego indirecto;
  ingeniero que escuda; súper unidad de área con retroceso. Sacan un 20 % más de las casillas
  especiales.
- **The Tribe**: tirador con +200 contra enemigos por encima del 50 % de vida (Hamlet;
  *fan-academy*); chamán con curación en cadena; jefe que atrae o carga.

## 9. Lo que es propio de Cristalia

- **Facciones, unidades, objetos, mapas, arte, sonido y textos**: todo original. Las cinco
  facciones (Orden del Alba, Marea Abisal, Forja de Bronce, Círculo de Espinas y Teatro de Máscaras) cubren los
  mismos papeles con habilidades propias.
- **Erosión** [PROPIO]: desde el turno global 80, los cristales del jugador que empieza turno
  pierden vida creciente (100, 100, 200, 200, 300…). El original no tenía límite de turnos (las
  partidas asíncronas podían abandonarse); aquí evita asedios mutuos infinitos.
- **Reparar cristales una vez por turno** [PROPIO]: la Mecánica de la Forja es una unidad nueva;
  el límite evita bucles de curación infinitos.
- **Rendirse** desde el menú de pausa [PROPIO].
- **Deshacer** acciones del turno en curso: el original tenía un deshacer de una acción
  [CONFIRMADO, TouchArcade]; Cristalia permite deshacer todo el turno.

### Valores [SUPUESTO] que quedan

- Cifras de las unidades y objetos de Cristalia: son de diseño propio, ajustadas con
  simulaciones (ver `BALANCE.md`), con las del Council como referencia de escala.
- Redondeo: todo daño y curación se redondea a la unidad (el original mostraba enteros).

## 10. Correcciones de la auditoría (respecto a la primera versión)

La primera versión de Cristalia se hizo solo con extractos del buscador. Al encontrar la guía
de Hamlet, el clon de Justesen y su tesis, se corrigió:

| Antes | Ahora |
|---|---|
| Los ataques no necesitaban línea de visión | Línea de visión del original (unidades y cristales enemigos tapan) |
| Mover sin atravesar enemigos | Saltar por encima de todo; solo la casilla final importa |
| 3 casillas de despliegue por bando | 2, en la columna del fondo, prohibidas al rival |
| Mano inicial con al menos 2 unidades | Al menos 3 |
| Poción revive con 500 PV | Revive con 100 PV en cualquier lugar |
| Asedio: +300 solo para la unidad que está encima | +300 por cada unidad propia en asedio, para todos los ataques contra cristales |
| Casilla de Fuerza sumada después de porcentajes | Antes de porcentajes |
| Pergamino solo para ataques | Ataques y curaciones |
| Armaduras sin bonificación de vida | +10 % de PV máximos |
| Las unidades KO contaban para no perder por eliminación | No cuentan |
| Resistencia mágica de casilla y cifras de objetos marcadas [SUPUESTO] | [CONFIRMADO] |

## Fuentes consultadas

Accesibles en GitHub:

- Guía de Hamlet (*Hero Academy guide*, iam.yellingontheinternet.com, 2012) reproducida en
  *fan-academy*: https://github.com/Dan-DH/fan-academy/blob/main/src/scenes/aboutSceneUtils/aboutText.ts
- *fan-academy* (proyecto de fans, 2025–2026), cliente y servidor: https://github.com/Dan-DH/fan-academy ·
  https://github.com/Dan-DH/fan-academy-be
- Niels Justesen, *hero-aicademy* (clon en Java para investigación): https://github.com/njustesen/hero-aicademy
- Niels Justesen, *Artificial Intelligence for Hero Academy* (tesis de máster, ITU, 2015):
  https://njustesen.github.io/njustesen/publications/justesen-masterthesis.pdf
- Justesen et al., *Online Evolution for Multi-Action Adversarial Games* (EvoApps 2016) y
  *Playing Multi-Action Adversarial Games* (IEEE ToG, 2018), en el mismo repositorio de publicaciones.

Vía extractos del buscador:

- Destructoid — *A starter's guide to Robot Entertainment's Hero Academy*: https://www.destructoid.com/a-starters-guide-to-robot-entertainments-hero-academy/
- Wiki de fans de Hero Academy (páginas *Council*, *Cleric*, *Knight*, *Wizard*, *Ninja*, *Revive Potion*, *Grenadier*, *Spy*, *Dark Elves*, *Dwarves*): https://heroacademy.fandom.com/
- Wyatt Cheng, *Making and Breaking Games*: http://wyattcheng.blogspot.com/2012/02/deck-contents.html · http://wyattcheng.blogspot.com/2012/03/hero-academy-first-turn-advantage.html
- Robot Entertainment Fans — *League Rules*: https://www.robotentertainmentfans.com/hero-academy/league-rules/
- GameFAQs — *General Tips*: https://gamefaqs.gamespot.com/boards/653714-hero-academy/61663483
- ZTGD — *Hero Academy Review*: https://ztgd.com/reviews/hero-academy/
- Scientific Gamer — *Review: Hero Academy PC*: https://scientificgamer.com/thoughts-hero-academy/
- Gamezebo — *Hero Academy Walkthrough*: https://www.gamezebo.com/walkthroughs/hero-academy-walkthrough/
- TouchArcade — *Hero Academy Is Now Universal* (abril de 2012)
- *Out of Eight* — reseña (agosto de 2012); *The Digital Fix* — reseña
- *heroacademystrategy.blogspot.com* — mapas y estrategia (2012)
- Wikipedia — *Hero Academy*: https://en.wikipedia.org/wiki/Hero_Academy
- Steam — logros de Hero Academy: https://steamcommunity.com/stats/209270/achievements
