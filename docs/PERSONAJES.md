# Cristalia — Personajes

Veinticinco unidades, cinco por facción. Cada una tiene un epíteto, tres rasgos, una frase de cinco palabras o menos y una silueta
que se reconoce a 36 px y en gris. Las cifras están en
[FACTIONS.md](FACTIONS.md) y los textos del juego, en `src/ui/cast.ts`.

Cada figura es una sola imagen, la misma en la casilla, el panel, el álbum y el retrato ([cómo se hicieron](arte-ia.md)). El código
la mueve entera y le da sus estados: **reposo** (respira y se mece, cada una a su ritmo), **lista** (se yergue), **ataca**, **conjura**
o cura (se alza), **recibe**, **celebra** y **cae**. El castigo se ve en el cuerpo: por debajo del 60 % de vida lleva cortes, o abolladuras
si es de metal o de piedra; por debajo del 30 %, más, y además se encorva, pierde color y respira deprisa.

## Orden del Alba — acero, oro y granate

| Unidad | Epíteto | Carácter | Frase | Silueta |
|---|---|---|---|---|
| Guardián | Muro del Alba | terco, protector, veterano | «Por aquí no se pasa.» | Yelmo con penacho granate, escudo redondo con un sol y lanza. |
| Ballestera | Ojo de halcón | precisa, fría, impaciente | «Un disparo, una baja.» | Capucha granate y ballesta al hombro, en horizontal. |
| Clériga | Luz de guardia | sobria, valiente, tenaz | «Arriba. Queda batalla.» | Túnica blanca de una pieza, mitra y báculo con un sol. |
| Heraldo | Trompeta del trueno | altivo, estricto, leal | «El trueno me obedece.» | Ancho, con gorra de pluma y trompeta dorada en alto. |
| Paladina | Estandarte del Alba | noble, serena, incansable | «Juntos no caemos.» | Yelmo con alas, capa y estandarte rojo por encima de la cabeza. |

## Marea Abisal — roca, escama, nácar y abismo

| Unidad | Epíteto | Carácter | Frase | Silueta |
|---|---|---|---|---|
| Coloso de coral | Arrecife en marcha | lento, paciente, inamovible | «La marea espera. Yo también.» | Mole de piedra con astas de coral: la más ancha de todas. |
| Arponera | Arpón de altura | atrevida, certera, cabezota | «Lo que engancho, vuelve.» | Arpón de doble punta en diagonal y trenza azul al viento. |
| Sirena | Voz del oleaje | hipnótica, orgullosa, implacable | «Escucha y baja el arma.» | Corona de coral, cola enroscada y una caracola en la mano. |
| Hechicera abisal | Farol del fondo | misteriosa, calculadora, reservada | «Tu fuerza cambia de dueña.» | Capucha vacía con dientes y faroles flotando: un bloque triangular. |
| Leviatán | Hambre del abismo | voraz, brutal, incansable | «Los caídos me alimentan.» | Fauces hacia arriba y cresta roja en púas. |

## Forja de Bronce — cobre, hierro y pólvora

| Unidad | Epíteto | Carácter | Frase | Silueta |
|---|---|---|---|---|
| Autómata | Ariete de bronce | obediente, exacto, incansable | «Objetivo: cristal. Avanzo.» | Escafandra de bronce y llave de cuerda a la espalda. |
| Mosquetera | Pólvora y pulso | audaz, certera, disciplinada | «Dos blancos, un disparo.» | Sombrero de ala ancha con pluma, abrigo largo y mosquete. |
| Mecánica | Manos de tuerca | ingeniosa, práctica, metódica | «Lo roto vuelve a servir.» | Llave de tuercas más alta que ella y melena pelirroja. |
| Morterista | Fuego de mortero | gruñón, calculador, veterano | «Distancia medida. Fuego.» | Bajo y ancho: casco, barba, mortero a la espalda y una bomba. |
| Coloso de vapor | Caldera de asedio | enorme, implacable, ruidoso | «Apartaos o caed.» | Caldera encendida en el pecho, puños enormes y dos chimeneas. |

## Círculo de Espinas — corteza, púas y hongo

| Unidad | Epíteto | Carácter | Frase | Silueta |
|---|---|---|---|---|
| Bestia de zarzas | Coraza de zarzas | huraña, resistente, territorial | «Cada golpe te costará.» | Jabalí con el lomo de zarzas: la única a cuatro patas. |
| Cazadora | Sombra con arco | sigilosa, competitiva, orgullosa | «Tu rastro termina aquí.» | Orejas y cola de zorro, capa verde y arco largo. |
| Druida | Raíz del bosque | paciente, sabio, firme | «El roble crece sin prisa.» | Astas, barba larga y cayado con una gema verde. |
| Micomante | Señor de esporas | callado, metódico, venenoso | «Respira hondo. Ya es tarde.» | Sombrero de seta más ancho que el cuerpo y farol verde. |
| Fiera alfa | Colmillo veloz | salvaje, leal, inquieta | «Una presa lleva a otra.» | Lobo erguido, de hombros enormes. |

## Teatro de Máscaras — hueso, negro y ciruela

| Unidad | Epíteto | Carácter | Frase | Silueta |
|---|---|---|---|---|
| Forzudo | Peso del telón | imponente, callado, leal | «Conmigo se cierra el telón.» | Máscara de toro, torso desnudo y una bola de hierro con cadena. |
| Cuchillera | Filo sin red | precisa, temeraria, sarcástica | «No te muevas. Nunca fallo.» | Máscara de gato y un abanico de cuchillos en alto. |
| Titiritera | Hilos de ultratumba | paciente, inquietante, meticulosa | «Arriba. Aún hay función.» | Los dos brazos en alto con la cruceta y una marioneta colgando. |
| Ilusionista | Truco sin salida | elegante, astuto, vanidoso | «Mira bien. Ya no estoy.» | Chistera, capa clara y naipes en abanico. |
| Arlequín | Último acto | burlón, cruel, imprevisible | «La función termina contigo.» | Gorro de dos cuernos, rombos y una guadaña que asoma por encima. |

Comparten una regla de vestuario: todas llevan máscara de hueso y nadie más la lleva.

## Lo que hace cada una, en una línea

Es el texto corto que el juego enseña al tocar una figura. Los números completos están detrás de un toque más.

| Unidad | En el juego |
|---|---|
| Guardián | Empuja al enemigo una casilla. |
| Ballestera | De lejos pega fuerte; de cerca, la mitad. |
| Clériga | Cura mucho y levanta a los caídos. |
| Heraldo | Su rayo salta a dos enemigos más. |
| Paladina | Cada turno cura a los aliados de al lado. |
| Coloso de coral | Se cura un poco cada turno. |
| Arponera | Su arpón arrastra al enemigo hacia ella. |
| Sirena | Cura a los suyos; su canto debilita al rival. |
| Hechicera abisal | Roba vida: se cura al hacer daño. |
| Leviatán | Devora a los caídos y crece. |
| Autómata | Golpea más fuerte a los cristales. |
| Mosquetera | Su bala atraviesa y da al de detrás. |
| Mecánica | Repara aliados y también tu cristal. |
| Morterista | Dispara por encima de todos y salpica. |
| Coloso de vapor | Golpea el suelo: daña y empuja alrededor. |
| Bestia de zarzas | Quien la golpea de cerca recibe daño. |
| Cazadora | Remata a los heridos y corre mucho. |
| Druida | Cura a un aliado y a quienes lo rodean. |
| Micomante | Sus esporas envenenan dos turnos. |
| Fiera alfa | Si derriba a alguien, ganas una acción. |
| Forzudo | Su mazazo debilita el próximo golpe rival. |
| Cuchillera | Lanza por encima de todos. |
| Titiritera | Cura y levanta a los caídos con mucha vida. |
| Ilusionista | Hiere al rival y cambia de sitio con él. |
| Arlequín | Pega más fuerte por cada caído. |
