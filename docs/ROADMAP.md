# Hoja de ruta de Cristalia

Qué hacer después del lanzamiento para que la gente vuelva a jugar. Estado a 17 de diciembre de
2026. Las estimaciones son para una persona a tiempo completo y son orientativas.

## La idea central

En un juego táctico por turnos, la gente vuelve por tres motivos:

- **un rival** con quien tiene una partida pendiente;
- **algo nuevo cada día**;
- **una meta**: progreso, colección, clasificación.

Hoy Cristalia tiene una buena base de juego, pero ninguno de esos tres ganchos. El original vivía
de las partidas asíncronas entre amigos, con notificaciones de «te toca». Ese es el objetivo
grande, la versión 2.0. Antes hay mejoras que no necesitan servidor y que se pueden lanzar
enseguida.

La arquitectura ya ayuda en casi todo:

- **El motor es puro y determinista.** Con la semilla y la lista de acciones se reproduce
  cualquier partida exactamente. De ahí salen las repeticiones, los enlaces para compartir, la
  validación en un servidor y los retos diarios verificables.
- **Las partidas guardadas tienen versión y migraciones.** Se pueden añadir facciones, mapas y
  reglas sin romper las partidas de nadie.
- **El simulador de equilibrio** comprueba cada facción nueva en minutos (1600 partidas en
  unos 100 segundos).

## Resumen por versiones

| Versión | Tema | Duración | Necesita servidor |
|---|---|---|---|
| 1.1 | Pulido de lanzamiento: inglés, tutorial guiado, estadísticas, app nativa | 3–4 semanas | No |
| 1.2 | Razones para volver cada día: reto diario, campaña, logros, repeticiones | 5–7 semanas | No |
| 1.3 | Game Center / Play Juegos: logros y clasificaciones del reto diario | 1–2 semanas | No (lo pone Apple/Google) |
| 2.0 | Multijugador asíncrono con amigos | 2–3 meses | Sí |
| 2.x | Temporadas: facciones, mapas, eventos y clasificatoria | Continuo, cada 6–8 semanas | Sí |

---

## 1.1 · Pulido de lanzamiento

| Mejora | Por qué | Esfuerzo |
|---|---|---|
| **Inglés** (y la base para más idiomas) | Multiplica el público. Sin traducir, la ficha en inglés trae valoraciones negativas. Los textos están repartidos por `src/ui/screens.ts`, `src/ui/game.ts` y los datos de `src/engine/data`: hay que sacarlos a `src/i18n/es.ts` y `en.ts`, con claves por identificador de unidad | 4–6 días |
| **Tutorial guiado** | Una primera partida con pasos marcados: despliega aquí, ataca allí, revive. Hoy hay una introducción de texto. Es el factor que más pesa en que alguien juegue una segunda partida | 4–5 días |
| **Estadísticas locales** | Partidas, victorias por facción y por dificultad, rachas. Es el primer «metajuego» y se hace en el dispositivo | 2 días |
| **App nativa (Capacitor)** con vibración háptica y guardado en `@capacitor/preferences` | Ver [LANZAMIENTO.md](LANZAMIENTO.md#2-empaquetar-para-las-tiendas-capacitor). iOS puede borrar el almacenamiento web si falta espacio | 3–4 días |
| **Informe de errores opcional** | Saber qué falla en móviles reales. Solo con consentimiento y sin datos personales (por ejemplo, Sentry en su región de la UE, o GlitchTip alojado por ti). Obliga a actualizar la política de privacidad y las fichas de privacidad de las tiendas | 2 días |
| **Revisión de daltonismo** | Los equipos se distinguen por azul y rojo y por el lado del tablero. Simula protanopia y deuteranopia y añade un patrón o forma si hace falta | 1 día |
| **Música** | Hoy solo hay efectos generados por código. Un bucle tranquilo de menú y otro de partida, con licencia libre o encargados | 1–2 días + encargo |

## 1.2 · Razones para volver cada día (sin servidor)

| Mejora | Cómo | Esfuerzo |
|---|---|---|
| **Reto diario** («Gana en este turno») | 1. Se generan posiciones con partidas IA contra IA. 2. Se buscan las que tienen victoria en 5 acciones o menos. 3. La búsqueda de la IA comprueba que tienen solución. 4. Se precalculan 365 retos en el build, en un JSON pequeño. Todo el mundo juega el mismo reto cada día, también sin conexión. Además: racha de días seguidos, y estrellas por resolverlo con menos acciones o sin deshacer | 1–2 semanas |
| **Campaña** | 15–20 misiones con tablero inicial preparado y una condición de victoria: aguanta 5 turnos, gana sin perder unidades, rompe un cristal en 3 turnos… Usa el formato de mapas que ya existe. Cada facción tiene 4–5 misiones con una línea de historia | 2–3 semanas |
| **Logros locales** | 30–40 logros: «Revive 3 unidades en una partida», «Gana con cada facción», «Pisotea a 10 enemigos»… Se calculan a partir de los eventos del motor, que ya existen | 3–4 días |
| **Repeticiones y enlaces para compartir** | La semilla, la configuración y las acciones caben en la URL, comprimidas (`#replay=…`). Se abren en un visor con avance y retroceso. En la app nativa se comparten con la hoja de compartir del sistema. Sirve también para revisar tus partidas y para reportar fallos | 1 semana |
| **Dificultad que se adapta** | Propone subir o bajar de nivel según las últimas partidas | 1–2 días |

## 1.3 · Game Center y Play Juegos

- Llevar los logros locales a Game Center (iOS) y a Play Juegos (Android).
- Clasificación del reto diario por acciones usadas.
- Otras dos clasificaciones: rachas y victorias contra Maestro.
- Cuesta 1–2 semanas con un plugin de Capacitor.
- No necesita servidor propio. Además, en iOS refuerza que la app es «nativa» de cara a la
  revisión.

## 2.0 · Multijugador asíncrono

Este es el gancho que hizo funcionar al original: partidas largas con amigos, a tu ritmo, con
aviso cuando te toca.

### Qué incluye

- Crear una partida e invitar con un enlace o un código de amigo.
- Varias partidas a la vez. Lista de partidas con «te toca» / «le toca».
- Notificaciones push. Plazo por turno, por ejemplo 72 horas, con victoria por abandono.
- Emoticonos predefinidos en vez de chat: evitan tener que moderar mensajes.
- Más adelante, emparejamiento con desconocidos y clasificación Elo.

### Cómo se construye

- **Servidor autoritativo.** El servidor ejecuta el mismo motor (`src/engine`, TypeScript sin
  dependencias), valida cada acción con `applyAction` y guarda la semilla y el registro de
  acciones de cada partida.
- **Hoy el estado lo contiene todo:** la semilla del azar, las dos manos y las dos bolsas. Un
  cliente modificado podría ver la mano del rival y las fichas que va a robar. En línea, cada
  jugador debe recibir **solo su vista** (su mano, el tamaño de la bolsa rival, ni semilla ni
  bolsas). El robo de fichas tiene que hacerse en el servidor. El motor ya separa la lógica del
  estado, así que hace falta una función `viewFor(state, player)` y que el robo se resuelva
  fuera del cliente.
- **Infraestructura.** Una opción sencilla es Cloudflare Workers con un Durable Object por
  partida (barata, con estado y cerca del jugador). Otra es Supabase (Postgres con funciones).
  Las notificaciones van por APNs y FCM, a través de `@capacitor/push-notifications`.
- **Cuentas.**
  - Inicio de sesión con Apple y con Google.
  - Si en iOS ofreces Google, Apple exige ofrecer también una opción equivalente que respete la
    privacidad, como «Iniciar sesión con Apple».
  - Apple exige poder **borrar la cuenta desde la propia app**.
- **Papeleo.**
  - Nueva política de privacidad (identificador de usuario, contenido de partida, token de
    notificaciones).
  - Fichas de privacidad de las dos tiendas.
  - Clasificación por edades (interacción entre usuarios).
  - Revisar la DSA si hay nombres de usuario visibles: hace falta un filtro de nombres y una
    forma de denunciar.

### Esfuerzo

| Parte | Tiempo |
|---|---|
| Servidor y vistas por jugador | 3–4 semanas |
| Interfaz de partidas múltiples, invitaciones y notificaciones | 3 semanas |
| Cuentas y borrado de cuenta | 1 semana |
| Pruebas | 1–2 semanas |
| **Total** | **2–3 meses** |

## 2.x · Temporadas: contenido vivo

| Mejora | Notas |
|---|---|
| **Sexta facción** y siguientes (la quinta, el Teatro de Máscaras, ya está) | Diseño, datos, cinco figuras hechas con IA (`arte-ia.md`), simulación (40–60 % contra cada facción), `npm run docs`. Unas 2–3 semanas cada una. Una por temporada |
| **Mapas nuevos** | Con el formato actual es casi solo diseño y simulación: 2–3 días por mapa |
| **Eventos con reglas especiales** | Fines de semana con variantes: cristales con el doble de vida, bolsa compartida, 6 acciones, mapa espejo… El motor necesita un conjunto de opciones de regla en el estado, versionado con `SAVE_VERSION` |
| **Clasificatoria por temporadas** | Elo con divisiones y recompensas cosméticas al final de cada temporada |
| **Torneo semanal** | Eliminatoria asíncrona de 8 o 16 jugadores |
| **Editor de mapas** | Compartir mapas por enlace. Más adelante, una selección comunitaria |

## Cómo ganar dinero sin estropear el juego (opcional)

Decide antes de 2.0, porque condiciona el diseño:

| Modelo | Ventajas | Inconvenientes |
|---|---|---|
| **De pago, una vez** (por ejemplo, 3,99 €) | Lo más simple y honesto; encaja con un juego sin anuncios | Menos descargas; pocas personas pagan antes de probar |
| **Gratis + edición completa** (2 facciones gratis y el resto con un pago único) | Se prueba gratis. Es el modelo del original, con equipos de pago. Las facciones están equilibradas, así que pagar no da ventaja | Hay que gestionar compras |
| **Gratis + cosméticos** (temas de tablero, aspectos de unidad, efectos de cristal) | Sostiene un juego en línea a largo plazo | Necesita producir arte con regularidad |

Evita las cajas de botín: tienen problemas legales en Bélgica y Países Bajos, y Apple obliga a
publicar las probabilidades. Evita también los anuncios: cambian toda la parte de privacidad y
empeoran la experiencia.

**Si cobras, cambian tres cosas:**

- **DSA.** En la UE pasas a ser comerciante: tu dirección, tu teléfono y tu correo aparecen en
  la ficha.
- **Comisión.** Necesitas los sistemas de compra de Apple y Google, que cobran un 15 % con sus
  programas para pequeños desarrolladores.
- **Privacidad.** Tienes que declarar el historial de compras.

## Otros canales

- **Portales web** (CrazyGames, Poki, itch.io). Mucho público y el build web ya sirve. Algunos
  piden su SDK, a veces con anuncios: revisa sus condiciones.
- **Steam** (escritorio). Hay que empaquetarlo con Tauri o Electron, además de logros de
  Steam. El juego ya funciona con ratón y teclado.

## Calidad y técnica (continuo)

- **Integración continua (GitHub Actions).** En cada cambio, ejecutar tests, build, E2E en
  móvil y escritorio, y una simulación corta de equilibrio. Unas horas de trabajo; evita
  regresiones en todo lo anterior.
- **Pruebas en móviles reales.** Varias veces por versión, con BrowserStack o similar. Las
  pruebas actuales usan los motores de Chrome y de Safari, no teléfonos físicos.
- **Rendimiento en Android de gama baja.** Medir con un móvil de unos 150 € y, si hace falta,
  bajar las partículas.
- **Actualizar Vite (8) y TypeScript (7).** Hoy usan las versiones 6.4 y 5.9, que tienen
  soporte y no tienen vulnerabilidades. Mejor hacerlo antes de 2.0.
- **Métricas, solo con consentimiento:** retención D1, D7 y D30; partidas por día; abandonos a
  mitad de partida; porcentaje de victorias por dificultad (para ajustar la IA); facciones más
  elegidas.

## Prioridad recomendada

1. **Lanzar la web** y escuchar a los primeros jugadores.
2. **1.1:** inglés y tutorial guiado. Son lo que más pesa en que alguien juegue una segunda
   partida.
3. **1.2:** reto diario. Es el mejor gancho diario sin servidor y aprovecha la IA y el motor
   determinista.
4. **1.3:** Game Center y Play Juegos, a la vez que salen las apps de tienda.
5. **2.0:** multijugador asíncrono, cuando haya una base de jugadores que lo pida.
6. **Temporadas**, a un ritmo sostenible.
