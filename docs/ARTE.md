# Cristalia — Dirección de arte

**Norte:** un diorama de juguete sobre la mesa. Figuras de cabeza grande sobre peanas, un tablero de losas dentro de un paisaje
pequeño y una caja de madera que hace de interfaz. Nada debe parecer un panel de control.

**Vara de medir:** alguien que aún no lee juega su primer turno sin ayuda.

## Referencias: qué principio tomamos de cada una

De las referencias solo se toman principios. Ningún personaje, dibujo, nombre ni pantalla. Los enlaces salen de los resultados de
búsqueda (dic. 2026); esta sesión no pudo abrir varias de las páginas, así que cada principio se apoya en el extracto del buscador.

| Referencia | Principio | Dónde se nota en Cristalia |
|---|---|---|
| Team Fortress 2 ([Valve, GDC 2008](https://cdn.fastly.steamstatic.com/apps/valve/2008/GDC2008_StylizationWithAPurpose_TF2.pdf)) | Cada personaje se reconoce solo por su silueta. | Un rasgo exagerado por unidad; prueba en gris a 36 px. |
| Brawl Stars ([pocketgamer.biz](https://www.pocketgamer.biz/5-creative-pillars-for-designing-brawlers-in-supercells-brawl-stars)) | Rol, silueta y carácter se leen al instante; menos es más. | Tres o cuatro formas grandes por figura, sin detalle fino. |
| Wargroove ([gamedeveloper.com](https://gamedeveloper.com/design/an-inside-look-at-i-wargroove-s-i-wicked-design-choices)) | Toda unidad se comprueba en cada color de equipo. | El equipo va en la peana (forma y color), no en la figura. |
| Into the Breach ([gamedeveloper.com](https://gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-)) | Se ve lo que va a pasar antes de que pase; la claridad gana siempre. | Vista previa sobre la barra de vida; la IA enseña su jugada. |
| Hearthstone ([GDC Vault](https://www.gdcvault.com/play/1022036/)) | La interfaz es un objeto físico, no una ventana. | Bandeja de madera, fichas con grosor, botones que se hunden. |
| The Battle of Polytopia ([primagames.com](https://primagames.com/gaming/seven-years-war-how-the-battle-of-polytopia-conquered-the-mobile-strategy-world)) | Gráficos y reglas condensados a su esencia. | Iconos en vez de frases; una sola cosa importante por pantalla. |
| Plants vs. Zombies ([G. Fan, GDC 2012](https://gamedeveloper.com/design/gdc-2012-10-tutorial-tips-from-i-plants-vs-zombies-i-creator-george-fan)) | El tutorial se disuelve en la partida; como mucho 8 palabras a la vez. | Primera batalla guiada sin texto; tarjetas de 8 palabras. |
| Super Mario Bros. 1-1 ([gamedeveloper.com](https://gamedeveloper.com/design/how-miyamoto-built-i-super-mario-bros-i-legendary-world-1-1)) | Cada mecánica se aprende jugando, de una en una. | La guía enseña atacar, desplegar, mover y terminar, en ese orden. |
| Toca Boca ([kidscreen.com](https://kidscreen.com/?p=49360)) | Juguete digital: sin texto «en el envase». | El menú es un botón y cuatro personajes. |
| NN/g, niños ([nngroup.com](https://www.nngroup.com/articles/children-ux-physical-development/)) | Dianas de unos 2 × 2 cm y gestos simples: solo tocar. | Botón principal de 64 px o más; todo se juega con toques. |
| Sesame Workshop ([Cooney Center](https://joanganzcooneycenter.org/?p=19607)) | Respuesta inmediata; nada importante pegado al borde inferior. | Cada toque responde en menos de 100 ms; margen bajo la bandeja. |
| Google, Building for Kids ([developers.google.com](https://developers.google.com/building-for-kids/designing-engaging-apps)) | Ningún botón solo de texto; las pistas llegan por más de un canal. | Icono en cada botón; la pista es mano + latido + brillo. |

## Dirección única

**Paleta.** Tinta berenjena `#2b1a3d` (contornos y texto) · papel `#fff4d9` · madera miel `#d79a55` con canto `#8a5730` ·
sol `#ffc83d` (botón principal, canto `#d98a00`) · azul `#3aa8ff` (equipo redondo) · coral `#ff6258` (equipo hexagonal) ·
hoja `#47c96a` (curar) · mora `#b06cff` (magia). Cada mapa añade su cielo y su suelo; la interfaz no cambia.

**Formas.** Todo es redondeado y tiene grosor: un canto oscuro abajo hace de sombra. Cada facción tiene su familia:
Alba, círculos y escudos; Marea, gotas y aletas; Forja, cajas y cilindros; Espinas, púas, hojas y setas.

**Luz.** Sol de tarde desde arriba a la izquierda. Una sombra violeta de contacto bajo cada figura. Un tono de sombra y un brillo
por forma, sin degradados complejos.

**Contorno.** Línea de 3 unidades en tinta berenjena en figuras y objetos; el paisaje no lleva contorno, para quedar detrás.

**Equipos.** Azul = peana redonda. Rojo = peana hexagonal. Se distinguen sin color. Azul mira a la derecha y Rojo a la izquierda.

**Tipografía.** Grandstander 800 para títulos y botones (trazo de juguete recortado). Nunito para lo poco que queda de texto.

**Movimiento.**
- Tocar responde en 80–100 ms (el botón se hunde). Los cambios de pantalla duran 200–300 ms; las acciones del juego, 250–450 ms.
- Golpe = anticipación (encogerse hacia atrás), impacto con pausa de 70 ms y vuelta con rebote.
- Al desplegar, la figura cae estirada, se aplasta al tocar el suelo y rebota.
- En reposo cada figura respira, parpadea y hace su gesto propio, de una en una y nunca a la vez.
- Solo `transform` y `opacity`. Con la pestaña oculta, los bucles se paran. Con «reducir movimiento», solo fundidos.

## Decisiones

- **Sin librería de animación.** Se valoró `motion` (motion.dev). Lo que aportaría aquí son muelles y secuencias; ambas cosas
  caben en unas 40 líneas sobre Web Animations API, sin sumar peso a la descarga.
- **Arte dibujado por código (SVG).** Pesa poco, escala a cualquier pantalla y no depende de licencias de terceros.
- **Imagen de concepto.** Se generó una sola lámina de ambiente con Higgsfield (1 crédito) como referencia interna.
  No se usa dentro del juego.
- **El elenco** está en [PERSONAJES.md](PERSONAJES.md).
