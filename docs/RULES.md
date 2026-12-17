# Reglas de referencia — investigación sobre *Hero Academy* (Robot Entertainment, 2012)

Este documento recoge lo que se pudo confirmar sobre las **mecánicas** del juego original
(cerrado el 8 de abril de 2019) y cómo se trasladan a **Cristalia**, la recreación de
uso personal. Cristalia replica las reglas y el ritmo; **no** usa nombres, personajes,
arte, sonidos, textos ni mapas del original. Las facciones, unidades, ítems y mapas de
Cristalia son originales (ver `docs/DESIGN.md`).

Etiquetas:

- **[CONFIRMADO]**: lo dice al menos una fuente (guía, wiki de fans, reseña o foro). Se cita la fuente.
- **[SUPUESTO]**: no se encontró la cifra o la regla exacta. Se eligió un valor razonable y se documenta.

> Nota de método: los dominios de la wiki de fans (heroacademy.fandom.com), Destructoid y
> otros blogs están bloqueados por la red del entorno de desarrollo, así que la información
> se obtuvo de los extractos que devuelve el buscador web. Cuando dos fuentes discrepan, se
> anota.

---

## 1. Tablero

| Regla | Estado | Detalle |
|---|---|---|
| Tablero de 9 × 5 casillas | [SUPUESTO] (base del encargo; coherente con capturas descritas) | 9 columnas, 5 filas. Cada jugador empieza en un extremo. |
| Número de cristales | [CONFIRMADO] varía por mapa: "de uno a tres cristales en cada extremo" (reseña, *Hero Academy Review*, PCWorld / Wikipedia). | Cristalia usa **2 cristales por bando** en todos sus mapas. |
| Vida del cristal | [SUPUESTO] | No se encontró la cifra. Se usa **4500 PV** (las fuentes coinciden en que son "muy, muy resistentes" y en que el daño es permanente). |
| Los cristales no se curan | [CONFIRMADO] "el daño a los cristales es permanente" (Destructoid). | En Cristalia hay una sola excepción original: la Mecánica de la Forja puede repararlos (ver DESIGN). |
| Casillas de despliegue | [SUPUESTO] | Cada bando tiene 3 casillas de despliegue propias en su borde. Solo su dueño despliega ahí, pero el rival puede ocuparlas para bloquear. |

### Casillas especiales ("premium squares")

| Casilla | Estado | Efecto |
|---|---|---|
| Espada roja (ofensiva) | [CONFIRMADO] "+100 de daño" (Destructoid, guía de inicio) | **+100 de poder** a la unidad que está encima. |
| Escudo azul (defensa) | [CONFIRMADO] "+20 % de defensa física" (Destructoid) | **+20 % de resistencia física**. |
| Cristal morado (asalto) | [CONFIRMADO] "+300 de daño a cualquier ataque contra un cristal enemigo" (Destructoid) | **+300 al daño contra cristales**. |
| Resistencia mágica | [SUPUESTO] (pedido en el encargo; no aparece en las fuentes del juego base) | **+20 % de resistencia mágica**. |

## 2. Turno y economía de acciones

| Regla | Estado | Detalle |
|---|---|---|
| 5 acciones por turno | [CONFIRMADO] (Destructoid; blog *Making and Breaking Games*) | Desplegar, mover, atacar, curar y usar ítem cuestan 1 acción cada una. |
| Una unidad puede actuar varias veces por turno | [CONFIRMADO] (consejo de foro: el ninja "se teletransporta al frente y vuelve en el mismo turno") | No hay límite por unidad; solo el de 5 acciones. |
| Devolver una ficha a la bolsa cuesta 1 acción | [CONFIRMADO] "puedes gastar una de tus cinco acciones para cambiar una pieza" (reseña ZTGD / Scientific Gamer) | La ficha vuelve a la bolsa; la mano se rellena al final del turno. |
| No hay "mulligan" | [CONFIRMADO] (misma reseña) | Cristalia añade una ayuda propia: la mano inicial garantiza al menos 2 unidades [SUPUESTO / decisión de diseño]. |
| Mano de 6 fichas | [CONFIRMADO] "cada jugador empieza con seis piezas" (reseña) | |
| La mano se rellena al terminar el turno desde una bolsa propia y limitada | [CONFIRMADO] "las fichas se roban de tu mazo después de terminar el turno; el mazo tiene un número limitado de unidades e ítems" (Destructoid) | |
| Ventaja del primer jugador | [CONFIRMADO] existía un ajuste para limitar las acciones del primer turno; las ligas oficiales lo fijaban en **3 acciones** (*League Rules*, robotentertainmentfans.com). El blog de Wyatt Cheng analiza esa ventaja. | Cristalia: el jugador inicial tiene **3 acciones** en su primer turno (configurable a 5 en Ajustes). |

## 3. Combate

| Regla | Estado | Detalle |
|---|---|---|
| Daño físico y mágico, cada unidad con resistencias propias | [CONFIRMADO] Caballero: "20 % reducción física, 0 % mágica" (wiki de fans) | `daño = poder × (1 − resistencia)` [SUPUESTO en la fórmula exacta]. |
| Alcance y movimiento por casillas ortogonales | [SUPUESTO] (en la secuela, "las diagonales cuentan como dos casillas"; Gamezebo, HA2) | Distancia Manhattan. Los ataques no necesitan línea de visión. |
| Atravesar unidades | [SUPUESTO] | Se puede atravesar aliados (vivos o noqueados); no enemigos ni cristales. |
| No se puede dar a una unidad dos ítems del mismo tipo | [CONFIRMADO] (Destructoid) | |
| Los equipos se acumulan (armadura + arma + casco en la misma unidad) | [CONFIRMADO] logro *Well Equipped* (Steam) | |

## 4. KO, revivir y pisotón

| Regla | Estado | Detalle |
|---|---|---|
| Una unidad a 0 PV queda noqueada ("cadáver") en su casilla | [CONFIRMADO] (Destructoid, Gamezebo) | |
| Si cae en el turno rival, el cadáver dura hasta el final del siguiente turno de su dueño | [CONFIRMADO] (Destructoid; ZTGD: "tienes un turno para curarla") | Si no se revive, desaparece para siempre. |
| Pisotón: mover una unidad enemiga encima del cadáver lo elimina para siempre | [CONFIRMADO] (varias reseñas) | |
| Hechizos de área de 3 × 3 destruyen cadáveres | [CONFIRMADO] (Destructoid) | |
| Revivir con sanador o poción | [CONFIRMADO] (Destructoid, reseñas) | |
| El clérigo cura 3 × su poder y revive con 2 × su poder | [CONFIRMADO] (wiki de fans, página *Cleric*) | |
| La poción cura 1000 PV | [CONFIRMADO] (Destructoid) | Revivir con poción: **500 PV** [SUPUESTO]. |
| Los ítems equipados se conservan al revivir | [SUPUESTO] | |

## 5. Condiciones de victoria

| Regla | Estado |
|---|---|
| Destruir todos los cristales rivales | [CONFIRMADO] (Wikipedia; reseñas) |
| Eliminar todas las unidades rivales (tablero, mano y bolsa) | [CONFIRMADO] (Wikipedia: "eliminar todas las unidades del otro jugador") — que cuenten también mano y bolsa es [SUPUESTO] |

## 6. Equipos del original (solo como referencia de roles)

Cada equipo tenía 5 tipos de unidad con roles fijos: **luchador (tanque), tirador, lanzador
(mago), apoyo (sanador) y súper unidad**, más ítems de equipo, pociones y hechizos.

### Council (humanos) — composición de bolsa [CONFIRMADO]
Wiki de fans y blog *Making and Breaking Games* (feb. 2012):

| Rol | Copias | Datos encontrados |
|---|---|---|
| Luchador (Knight) | 3 | Empuja al objetivo 1 casilla si puede [CONFIRMADO]; 20 % res. física, 0 % mágica [CONFIRMADO]. PV/poder [SUPUESTO 1000/200]. |
| Tirador (Archer) | 3 | 800 PV, mov. 2, alcance 3, 300 daño físico [CONFIRMADO, Destructoid]; "ataque cuerpo a cuerpo débil" [CONFIRMADO]; la cifra de ×0,5 es [SUPUESTO]. |
| Lanzador (Wizard) | 3 | 800 PV, mov. 2, alcance 2, 200 daño mágico [CONFIRMADO]; cadena 100 % → 80 % → 60 % a enemigos adyacentes [CONFIRMADO, wiki]. |
| Apoyo (Cleric) | 3 | Cura 3 × poder, revive 2 × poder [CONFIRMADO]. |
| Súper unidad (Ninja) | 1 | Doble daño cuerpo a cuerpo; intercambia posición con un aliado [CONFIRMADO]. |

| Ítem | Copias | Efecto |
|---|---|---|
| Armadura (Dragonscale) | 3 | +20 % res. física [CONFIRMADO] |
| Arma (Runemetal) | 3 | +50 % de poder [CONFIRMADO] |
| Casco (Shining Helm) | 3 | +20 % res. mágica y +10 % PV máx. [CONFIRMADO] |
| Poción | 2 | Cura 1000 o revive [CONFIRMADO] |
| Pergamino (Scroll) | 2 | Potencia el siguiente ataque; ×3 es [SUPUESTO] |
| Infierno (Inferno) | 2 | Área 3 × 3 que destruye cadáveres [CONFIRMADO]; 350 de daño es [SUPUESTO] |

Total: 13 unidades + 15 ítems = **28 fichas** [CONFIRMADO por suma de las listas].

### Dark Elves — roles [CONFIRMADO, descripciones de Destructoid y wiki]
Luchador con ataque mágico que salpica; tiradora cuyo primer golpe a distancia **atrae** al
objetivo; nigromante que crea fantasmas con los caídos; sacerdotisa que cura y **reduce a la
mitad** el siguiente ataque enemigo; súper unidad que **drena** cadáveres para ganar vida.
Bonificación de equipo: robo de vida al atacar. Hechizo de área que daña enemigos y revive
aliados. Cifras exactas: no encontradas.

### Dwarves — roles [CONFIRMADO, descripciones]
Luchadora que cura y revive; tirador con mucho daño cercano y área a distancia; granadero de
área con cuerpo a cuerpo débil; ingeniero que **escuda** a un aliado o al cristal; súper unidad
de área con retroceso. Aprovechan mejor las casillas especiales.

### The Tribe — roles [CONFIRMADO, descripciones]
Tirador con +100 de daño contra enemigos por encima del 50 % de vida; chamán con curación en
cadena; jefe que atrae a enemigos cercanos o carga contra lejanos.

## 7. Resumen de lo que Cristalia toma del original

- Tablero 9 × 5, 2 cristales por bando, casillas de despliegue y 4 casillas especiales.
- 5 acciones por turno, libres entre unidades; mano de 6, bolsa propia de 28 fichas; devolver ficha = 1 acción.
- KO con un turno de gracia, pisotón, revivir, hechizos de área que limpian cadáveres.
- Victoria por cristales o por eliminación total.
- Primer turno del jugador inicial con 3 acciones (regla de liga).
- Arquetipos de rol (tanque, tirador, sanador, mago, élite) y tipos de ítem (armadura, arma,
  casco, poción, área, potenciador).

Todo lo demás (nombres, personajes, habilidades concretas de cada facción, mapas, cifras
marcadas [SUPUESTO] y arte) es diseño propio de Cristalia.

### Reglas añadidas por Cristalia (no existen en el original)

- **Erosión** [PROPIO]: desde el turno global 80 los cristales del jugador que empieza turno
  pierden vida creciente (100, 100, 200, 200, 300…). El original no tenía límite de turnos
  (las partidas asíncronas podían abandonarse); aquí evita asedios mutuos infinitos.
- **Reparar cristales una vez por turno** [PROPIO]: la Mecánica de la Forja de Bronce es una
  unidad nueva; el límite evita bucles de curación infinita.
- **Rendirse** desde el menú de pausa.

## Fuentes consultadas (vía buscador)

- Destructoid — *A starter's guide to Robot Entertainment's Hero Academy*: https://www.destructoid.com/a-starters-guide-to-robot-entertainments-hero-academy/
- Wiki de fans de Hero Academy (páginas *Council*, *Cleric*, *Knight*, *Wizard*, *Ninja*, *DarkElves*, *Impaler*, *Dwarves*): https://heroacademy.fandom.com/
- Wyatt Cheng, *Making and Breaking Games: Hero Academy Deck Contents*: http://wyattcheng.blogspot.com/2012/02/deck-contents.html
- Wyatt Cheng, *Hero Academy First Turn Advantage*: http://wyattcheng.blogspot.com/2012/03/hero-academy-first-turn-advantage.html
- Robot Entertainment Fans — *League Rules*: https://www.robotentertainmentfans.com/hero-academy/league-rules/
- GameFAQs — *General Tips*: https://gamefaqs.gamespot.com/boards/653714-hero-academy/61663483
- ZTGD — *Hero Academy Review*: https://ztgd.com/reviews/hero-academy/
- Scientific Gamer — *Review: Hero Academy PC*: https://scientificgamer.com/thoughts-hero-academy/
- Gamezebo — *Hero Academy Walkthrough*: https://www.gamezebo.com/walkthroughs/hero-academy-walkthrough/
- Wikipedia — *Hero Academy*: https://en.wikipedia.org/wiki/Hero_Academy
- Steam — logros de Hero Academy: https://steamcommunity.com/stats/209270/achievements
- Giant Bomb — *Hero Academy*: https://www.giantbomb.com/hero-academy/3030-37291/
