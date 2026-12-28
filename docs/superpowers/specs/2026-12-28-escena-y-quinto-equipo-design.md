# Escena en perspectiva, personajes pintados y quinto equipo

Fecha: 2026-12-28. Estado: juzgado y decidido. Donde la propuesta y el veredicto del final no coincidan, manda el veredicto.

## Qué pidió el dueño

- «Agregar un equipo completo más» y «que generes con IA los personajes, ya que creo que puede ser muy preciso los resultados que saques».
- «Además de reformar los personajes, puedes reformar la arena y el ambiente. Si este diseño de arena no nos convence, crea una perspectiva diferente que sea lo más efectiva en este tipo de juegos de estrategia. Puede ser […] horizontal, y se ve en perspectiva».
- «Puedes modificar todo el juego si es necesario», gastando los créditos que hay y sin comprar más: «procura no equivocarte».

Quien juega: adultos y adolescentes en un móvil, partidas de 5 a 15 minutos. El dueño quiere venderlo.

## Lo que se ha comprobado

- Un escenario y tres pruebas de personajes generadas (0,15 créditos por imagen). Quedan 4,0 créditos: unas 26 imágenes.
- El generador respeta la cámara pedida (terraza de piedra vista a unos 35°) y dibuja dos personajes distintos en una imagen con calidad de sobra (unos 1000 px de alto cada uno). Cinco en una imagen salen iguales entre sí.
- Un recorte propio quita el fondo liso y la sombra sin halo visible.
- El tablero inclinado ya funciona sobre el juego real: el suelo es una capa con `perspective` y `rotateX`, así que el dedo sigue acertando la losa; figuras, barras y efectos se colocan de pie con la misma cuenta.
- No se ha podido ver capturas del juego que cita el dueño (la red de aquí no llega a esas páginas).

## Propuesta

### 1. La cámara
Suelo inclinado unos 30–36°. En apaisado, el tablero ocupa todo el ancho, 9 × 5, con el rival a la derecha; el panel de información sube al hueco entre los dos marcadores, y mano, gemas y «Terminar» comparten la fila de abajo. En vertical se mantiene 5 × 9 con el rival al fondo: es como se sostiene un móvil, y las figuras salen mayores que hoy.

### 2. El lugar
Cada mapa es una terraza de piedra pintada, con la misma cámara que el tablero: Vado (río y puente), Faro (mar de noche), Jardín (ruina con enredadera). El tablero se apoya en la terraza.

### 3. Los personajes
Los 25 se rehacen con el mismo generador y la misma receta de estilo, de dos en dos, conservando a los 20 actuales su identidad (arma, silueta, color). Se guardan como WebP con transparencia. Se mueven enteros: embestida, retroceso, fogonazo, caída, respiración. Se pierden el parpadeo y el gesto de brazo.

Alternativas: solo los cinco nuevos con IA (se mezclan dos acabados en el mismo tablero) o dejar los 20 y no gastar (no cumple el encargo).

### 4. El quinto equipo: Teatro de Máscaras
Una compañía de teatro siniestra con caretas de marfil. Magenta, marfil y negro. «La función termina contigo.» Estilo: engaño y venganza.

| Personaje | Papel | Idea | Aspecto |
|---|---|---|---|
| Forzudo | tanque | su golpe debilita | careta de toro, bola de hierro |
| Cuchillera | tirador | lanza por encima de los obstáculos | abanico de cuchillos, faldón de cintas |
| Titiritera | sanadora | revive con el triple | cruz de madera con hilos, vestido alto |
| Ilusionista | mago | cambia de sitio con su objetivo (nuevo) | chistera, naipes, capa |
| Arlequín | élite | más daño por cada aliado caído en el tablero (nuevo) | rombos, guadaña enorme |

Seis objetos: jubón, estilete, antifaz, tónico, humo de escena (daña y debilita en 3 × 3) y uno propio. Voz musical y firma propias.

### 5. Lo que no cambia
Reglas, mapas, formato de guardado, los cristales, peanas y objetos dibujados por código, la interfaz sin cifras innecesarias, y la prohibición de copiar arte, nombres o textos de otro juego.

## Riesgos conocidos

1. Con las filas más juntas, la barra de vida de detrás tapa la cara del de delante, y un cristal tapa a quien tiene detrás.
2. Peso: hoy la descarga completa es de 903 kB y el tope, 1536 kB.
3. Coherencia entre 25 figuras de 13 imágenes; errores de dibujo (manos, objetos sueltos).
4. Una figura plana animada entera puede parecer un recorte de cartón.
5. Azul contra rojo se distingue solo por la peana y la orientación.
6. Las tiendas piden declarar el arte generado con IA. Hay público que lo rechaza.

## Veredicto del jurado

Cinco asesores (contrario, primeros principios, expansionista, de fuera, ejecutor) y cinco revisiones cruzadas sin nombre. Tres de cada cinco revisores dieron por más fuerte al contrario: «la muestra es más bonita y se juega peor».

**En qué coinciden los cinco**
- Sí a la perspectiva, 9 × 5 en apaisado y 5 × 9 en vertical, pero no a la de la muestra: barras de vida sobre figuras y cristales ajenos, filas amontonadas.
- Los 25 personajes se repintan; mezclar acabados «parecen dos juegos». Retratos y mano salen de la misma imagen.
- La receta de las pruebas no vale: figuras altas de cara diminuta. Unas tres cabezas, cuerpo ancho, arma exagerada. El ilusionista era «un palillo negro».
- El Teatro de Máscaras, sí. Magenta solo de acento: se confunde con el rojo del rival.

**En qué chocan**
- El expansionista gastaría en poses de ataque y portada; los otros cuatro guardan la reserva para repetir. Gana la reserva: nadie ha probado que el generador repita un personaje.
- Tablero a más del 80 % del ancho contra menos inclinación: con la misma altura, inclinar menos estrecha el tablero. Se resuelve con losas más anchas que altas.

**Lo que solo salió en la revisión cruzada**
- Arlequín cobra por caídos y Titiritera los levanta: se estorban. Pasa a contar los cuerpos de **cualquier** bando, con tope de tres; así tumbar rivales también le sirve y no premia ir perdiendo.
- Ninguna muestra enseñaba a un caído.
- Hay que declarar el arte con IA y revisar la licencia del generador (hecho: uso comercial permitido en todos los planes).
- Faltaba un criterio de abandono: si con la cámara corregida se lee peor que hoy, vuelve la cámara anterior con el arte nuevo.

**Decisión sobre la barra de vida.** Pegada a la peana cae justo donde empieza la cabeza de la fila de delante. Va de pie, al borde de su losa y a la espalda de la figura: ahí no hay cara, cristal ni figura ajena.

**Alcanzables**

| # | Alcanzable | Cómo se comprueba |
|---|---|---|
| 1 | Con el tablero lleno, ninguna barra de vida sobre otra figura o cristal ni cara tapada, a 390 × 844 y 844 × 390 | medida nueva en las auditorías y capturas |
| 2 | Tocar el centro de las 45 losas acierta en las dos orientaciones; losa del fondo de 44 px o más de lado en esos dos tamaños, o el máximo que permita la altura | medida nueva |
| 3 | Tablero a 80 % o más del ancho en 844 × 390 | medida nueva |
| 4 | 25 figuras y 25 retratos nuevos, cero figuras antiguas en pantalla y en el código | revisión una a una |
| 5 | Siluetas: 23 de 25 o más reconocidas; azul y rojo se distinguen en gris | prueba a ciegas |
| 6 | Descarga ≤ 1536 kB, JS inicial ≤ 80 kB, juego completo sin conexión | auditorías de peso y sin conexión |
| 7 | Teatro completo: 5 personajes, 6 objetos, pruebas de las dos mecánicas, partidas guardadas antiguas cargan | pruebas |
| 8 | Equilibrio: cada equipo entre 45 y 55 %; ningún cruce fuera de 40–60 %; sin errores ni partidas atascadas | 1600 partidas simuladas |
| 9 | Un caído no invade la losa vecina y se entiende | capturas |
| 10 | Arte con IA declarado en licencias y en la guía de tiendas; cada imagen, con su encargo guardado | revisión |
| 11 | Edad aparente: mediana ≥ 12; se lee igual o mejor que la versión anterior | prueba a ciegas contra la anterior |
| 12 | Sin comprar créditos; saldo final ≥ 0 | saldo |

Fuera de alcance desde aquí, y dicho así: probar con personas reales en sus teléfonos.
