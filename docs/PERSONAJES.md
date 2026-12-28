# Cristalia — Personajes

Veinte unidades, cinco por facción. Cada una tiene un epíteto, tres rasgos, una frase de cinco palabras o menos, una silueta que
se reconoce a 36 px y en gris, y un gesto propio cuando espera. Los nombres y las reglas no cambian: las cifras están en
[FACTIONS.md](FACTIONS.md) y los textos del juego, en `src/ui/cast.ts`.

Cada figura se dibuja en dos proporciones: **esbelta** (unas tres cabezas; menú, panel, álbum y retrato) y **compacta** (casilla),
con el cuerpo dibujado aparte. Las dos comparten cabeza, brazo y arma, y tienen seis estados: **reposo** (respira, parpadea y hace
su gesto), **listo** (elegida: se yergue), **ataca**, **recibe**, **KO** y **celebra**. Los ojos son rendijas o luces (los humanos, abiertos
y firmes) y cambian de forma con el estado. Miran hacia el rival y, al apuntar, hacia su objetivo.

## Orden del Alba — acero, oro y granate

| Unidad | Epíteto | Carácter | Frase | Silueta | Gesto en reposo |
|---|---|---|---|---|---|
| Guardián | Muro del Alba | terco, protector, veterano | «Por aquí no se pasa.» | Escudo alto con un sol, lanza y yelmo con penacho granate. | Asienta el escudo. |
| Ballestera | Ojo de halcón | precisa, fría, impaciente | «Un disparo, una baja.» | Capucha en punta y ballesta ancha, en forma de T. | Ajusta la puntería. |
| Clériga | Luz de guardia | sobria, valiente, tenaz | «Arriba. Queda batalla.» | Toca alta y báculo con un sol. | El sol del báculo late. |
| Heraldo | Trompeta del trueno | altivo, estricto, leal | «El trueno me obedece.» | Cuerno grande hacia el cielo y gorra con pluma. | Alza el cuerno. |
| Paladina | Estandarte del Alba | noble, serena, incansable | «Juntos no caemos.» | Yelmo con alas, capa y estandarte: la más alta del equipo. | Mece el estandarte. |

## Marea Abisal — roca, escama, nácar y abismo

| Unidad | Epíteto | Carácter | Frase | Silueta | Gesto en reposo |
|---|---|---|---|---|---|
| Coloso de coral | Arrecife en marcha | lento, paciente, inamovible | «La marea espera. Yo también.» | Mole de roca con astas de coral. | Cierra y mueve el puño. |
| Arponera | Arpón de altura | atrevida, certera, cabezota | «Lo que engancho, vuelve.» | Arpón largo en diagonal y coleta gruesa. | Balancea el arpón. |
| Sirena | Voz del oleaje | hipnótica, orgullosa, implacable | «Escucha y baja el arma.» | Cresta de nácar en abanico, cola en curva y un orbe de agua. | El orbe late. |
| Hechicera abisal | Farol del fondo | misteriosa, calculadora, reservada | «Tu fuerza cambia de dueña.» | Capucha vacía con un farol colgando delante. | El farol oscila. |
| Leviatán | Hambre del abismo | voraz, brutal, incansable | «Los caídos me alimentan.» | Fauces abiertas, aletas en púa y garras. | Alza la cabeza. |

## Forja de Bronce — cobre, hierro y pólvora

| Unidad | Epíteto | Carácter | Frase | Silueta | Gesto en reposo |
|---|---|---|---|---|---|
| Autómata | Ariete de bronce | obediente, exacto, incansable | «Objetivo: cristal. Avanzo.» | Cuerpo de placas, puño de pistón y llave de cuerda. | Gira la llave de cuerda. |
| Mosquetera | Pólvora y pulso | audaz, certera, disciplinada | «Dos blancos, un disparo.» | Sombrero de ala ancha con pluma y mosquete largo. | El cañón echa humo. |
| Mecánica | Manos de tuerca | ingeniosa, práctica, metódica | «Lo roto vuelve a servir.» | Llave de tuercas más alta que ella y gafas en la frente. | Gira la llave. |
| Morterista | Fuego de mortero | gruñón, calculador, veterano | «Distancia medida. Fuego.» | Mortero al hombro, barba y bomba en la mano. | La mecha chispea. |
| Coloso de vapor | Caldera de asedio | enorme, implacable, ruidoso | «Apartaos o caed.» | Caldera con puños hasta el suelo y dos chimeneas. | Las chimeneas echan vapor. |

## Círculo de Espinas — corteza, púas y hongo

| Unidad | Epíteto | Carácter | Frase | Silueta | Gesto en reposo |
|---|---|---|---|---|---|
| Bestia de zarzas | Coraza de zarzas | huraña, resistente, territorial | «Cada golpe te costará.» | Lomo de púas sobre brazos de tronco: ancha y encorvada. | Sacude el brazo. |
| Cazadora | Sombra con arco | sigilosa, competitiva, orgullosa | «Tu rastro termina aquí.» | Orejas de zorro, cola y arco largo. | Mueve la cabeza y rastrea. |
| Druida | Raíz del bosque | paciente, sabio, firme | «El roble crece sin prisa.» | Astas, barba larga y cayado curvo. | El ámbar del cayado late. |
| Micomante | Señor de esporas | callado, metódico, venenoso | «Respira hondo. Ya es tarde.» | Sombrero de seta roto y picudo, más ancho que el cuerpo. | Balancea el incensario y suelta esporas. |
| Fiera alfa | Colmillo veloz | salvaje, leal, inquieta | «Una presa lleva a otra.» | Lobo a cuatro patas con púas en el lomo: la única silueta horizontal. | Mueve la cola. |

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
