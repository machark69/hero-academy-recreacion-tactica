# Lanzamiento de Cristalia

Guía para publicar el juego en la web, en Google Play y en el App Store. Estado a 17 de
diciembre de 2026, versión 1.0.0.

## Veredicto

| Canal | Estado | Qué falta |
|---|---|---|
| **Web (PWA instalable)** | **Listo para publicar** | Poner tu correo de contacto en `public/privacidad.html` y elegir dominio |
| **Google Play** | Listo técnicamente | Cuenta de desarrollador (25 USD, pago único), empaquetar con Capacitor (Android Studio) y, con una cuenta personal nueva, una prueba cerrada de 12 personas durante 14 días |
| **App Store** | Listo técnicamente | Mac con Xcode 26 o posterior, Apple Developer Program (99 USD/año), empaquetar con Capacitor y declarar el estatus de comerciante para la UE |

**Orden recomendado:**
1. Publica la web primero. No cuesta nada y no tiene revisión.
2. Prueba el juego con gente real durante una o dos semanas.
3. Con lo aprendido, empaqueta Android e iOS.

La prueba cerrada de Google Play encaja en ese tiempo.

### Qué se ha comprobado antes de dar el visto bueno

| Comprobación | Resultado |
|---|---|
| Tests del motor y la IA | Todos pasan; el motor tiene 100 % de cobertura en líneas, ramas, funciones y sentencias |
| Equilibrio (3200 partidas IA contra IA) | 0 errores, 0 partidas atascadas, las cinco facciones entre 46,1 % y 53,0 % de victorias. Repetido tras los cambios de esta revisión: resultado idéntico partida a partida (el motor es determinista) |
| Pruebas de interfaz (Playwright, Chromium) | Partidas completas con toques reales en móvil y con clics en escritorio, pantallas, guardado, deshacer y modo sin conexión: todo correcto |
| Motor de Safari (WebKitGTK 2.52) | Partida completa contra el nivel Maestro sin errores. También: recarga a mitad de turno, sin conexión y actualización de versión. Con música y sonido, cinco turnos sin errores (28-12-2026) |
| Firefox 162 de escritorio | Partida completa con música y sonido, sin errores (28-12-2026) |
| Sonido | Medido, no escuchado: niveles, picos, 15 minutos seguidos por mapa y coste. Que guste lo tiene que decir una persona, con `node scripts/escucha.mjs` |
| Accesibilidad (axe-core, WCAG 2.2 AA) | 41 pantallas y diálogos, 0 fallos |
| Lighthouse (móvil y escritorio) | 100 en rendimiento, accesibilidad, buenas prácticas y SEO |
| Cabeceras de seguridad (CSP) | Partida completa con la política estricta de `public/_headers`: 0 bloqueos |
| Actualizaciones | Publicar una versión nueva no rompe partidas abiertas. El menú ofrece «Actualizar» y la partida guardada sigue después |
| Resiliencia | Si la IA no carga, aparece un aviso con «Reintentar». Una partida guardada ilegible se aparta con aviso y no se pierde en silencio |
| Dependencias | `npm audit`: 0 vulnerabilidades |

**No se ha probado en móviles físicos.** Las pruebas usan los motores de Chrome y de Safari
emulando pantallas de móvil. Antes de enviar a las tiendas, juega al menos una partida en un
iPhone y en un Android reales; la lista está en [Antes de publicar](#antes-de-publicar).

### Propiedad intelectual

Cristalia reproduce las **mecánicas** de *Hero Academy*: tablero, economía de 5 acciones, mano y
bolsa, KO, revivir y pisotear. Todo lo demás es original: nombres, facciones, arte, música, sonido,
textos y mapas. Las mecánicas de juego no suelen estar protegidas por derechos de autor. Los
nombres comerciales, el arte y los textos sí lo están, y las tiendas rechazan las apps que
imitan a otras (directriz 4.1 del App Store) o que usan marcas ajenas. Por eso:

- **Nunca** uses «Hero Academy» ni «Robot Entertainment»: ni en el nombre, ni en las palabras
  clave, ni en la descripción, ni en las capturas. Tampoco escribas «clon de» o «como Hero
  Academy». Ni el juego ni el README los mencionan; solo esta guía y `docs/RULES.md`, que son
  notas internas. Si el repositorio sigue siendo público, esas notas también se ven.
- El original se retiró del App Store a principios de 2018, y sus servidores se cerraron el 8
  de abril de 2019. Eso reduce el riesgo de conflicto comercial, pero la marca puede seguir
  registrada.
- **Nombre «Cristalia»:** no hay ningún juego con ese nombre exacto, pero sí nombres parecidos:
  un juego web «Crystalia Idle Clicker» y un juego de mesa de duelos «Crystallia». Antes de
  invertir en la marca, busca «Cristalia» en las clases 9 y 41 de
  [EUIPO](https://euipo.europa.eu/eSearch/), [OEPM](https://consultas2.oepm.es/LocalizadorWeb/)
  y [USPTO](https://tmsearch.uspto.gov/). Usar en la tienda el nombre completo «Cristalia: Duelo
  Táctico» ayuda a distinguirlo.
- **Arte y música hechos con IA.** Las 25 figuras y los 3 escenarios son imágenes generadas con IA
  (encargos y condiciones, en [`arte-ia.md`](arte-ia.md)); la partitura, los instrumentos y el resto de
  dibujos son código de este repositorio, sin muestras ni melodías ajenas. En muchos países no está claro
  quién tiene los derechos de lo que se crea con IA: pregúntalo en la misma consulta. **Decláralo:**
  Steam obliga a decir en la ficha qué contenido visible está hecho con IA
  ([resumen](https://www.gamingonlinux.com/2026/01/valve-tweak-steam-ai-disclosure-form-for-developers-to-clarify-its-for-content-consumed-by-players/)).
  En Google Play no se ha confirmado una obligación para este caso
  ([política](https://support.google.com/googleplay/android-developer/answer/14094294)); revisa el
  formulario el día que publiques. Texto listo para pegar: «Los personajes y los escenarios se crearon con
  inteligencia artificial generativa a partir de encargos propios y se retocaron después. El juego no
  genera contenido mientras se juega.» Hay público que rechaza este arte: cuenta con ello.
- **No hay archivo de licencia.** Con el repositorio público, eso significa «todos los derechos
  reservados», pero cualquiera puede leer el código. Decide si lo haces privado antes de vender.
- Si vas a cobrar o el juego crece, conviene que un abogado de propiedad intelectual lo revise.
  Esta guía no es asesoramiento legal.

---

## 1. Web (PWA)

### Publicar

```bash
npm ci
npm run build        # genera dist/
```

Sube el **contenido** de `dist/` a un alojamiento estático con HTTPS.

| Alojamiento | Cómo | Cabeceras de seguridad (`_headers`) |
|---|---|---|
| **Cloudflare Pages** (recomendado) | Conecta el repositorio. Comando de build: `npm test && npm run build` (con una prueba en rojo no se publica); carpeta de salida: `dist` | Sí, se aplican solas |
| **Netlify** | Igual que Cloudflare Pages, o arrastra `dist/` a <https://app.netlify.com/drop> | Sí, se aplican solas |
| GitHub Pages / otros | Sube `dist/` | No, ignora `_headers`. El juego funciona igual, pero sin la CSP |

`dist/` funciona en la raíz del dominio o en una subcarpeta.

**Dominio:** usa uno propio, por ejemplo `cristalia.app` o `cristalia.tudominio.com`. Las
tiendas te van a pedir una URL de política de privacidad (`https://…/privacidad.html`) y una
web de soporte. Con un dominio propio, esas URLs no cambian si algún día cambias de alojamiento.

### Comprobar después de publicar

1. Abre la URL en un Android con Chrome y en un iPhone con Safari.
2. Instálala:
   - Android: menú ⋮ → *Instalar aplicación*.
   - iPhone: *Compartir* → *Añadir a pantalla de inicio*.
3. Abre el juego una vez, activa el modo avión y comprueba que sigue funcionando.
4. Publica un cambio pequeño. Al volver al juego, el menú debe mostrar «Hay una versión nueva.»
   con el botón «Actualizar».

### Cómo funcionan las actualizaciones en la web

1. Cada vez que publicas, el service worker descarga la versión nueva en segundo plano y la
   deja **esperando**.
2. La versión abierta sigue funcionando con sus propios archivos, también la IA.
3. El menú ofrece «Actualizar». Al pulsarlo, el juego se recarga con la versión nueva y la
   partida guardada sigue donde estaba.
4. Si el jugador no lo pulsa, la versión nueva se activa la próxima vez que abra el juego con
   todas las ventanas cerradas.

Si cambias el formato de la partida guardada, sube `SAVE_VERSION` y añade una migración en
`src/ui/storage.ts` (ver [Publicar actualizaciones](#publicar-actualizaciones)).

---

## 2. Empaquetar para las tiendas (Capacitor)

Para Android e iOS se recomienda [Capacitor](https://capacitorjs.com/). Mete el juego dentro de
una app nativa, funciona sin conexión desde el primer arranque y usa el mismo proceso para las
dos tiendas. La versión activa es la 8; la 7 deja de tener soporte el 8 de diciembre de 2026.

El proyecto ya tiene un build específico:

```bash
npm run build:native   # genera dist-native/
```

`dist-native/` es igual que `dist/`, salvo en dos cosas:

- **No lleva service worker.** En una app de tienda los archivos ya van dentro, y las
  actualizaciones llegan por la tienda. Un service worker ahí seguiría sirviendo la versión
  anterior desde su caché después de cada actualización.
- **La política de privacidad se abre dentro de la app**, con un enlace para volver al juego.

### Preparación (una vez)

```bash
npm i @capacitor/core @capacitor/android @capacitor/ios
npm i -D @capacitor/cli @capacitor/assets
npx cap init "Cristalia" com.tudominio.cristalia --web-dir dist-native
npm run build:native
npx cap add android
npx cap add ios          # solo en un Mac
```

- **El identificador (`com.tudominio.cristalia`) no se puede cambiar** una vez publicado. Usa
  un dominio que controles.
- **Iconos y pantalla de carga:** genéralos con `@capacitor/assets` a partir de
  `store/icon-1024.png`, con fondo `#27364a`. Sigue la guía oficial
  [*Splash Screens and Icons*](https://capacitorjs.com/docs/guides/splash-screens-and-icons).
- **Orientación:** deja vertical y horizontal. El juego se adapta a las dos y respeta la muesca
  en los cuatro lados.
- **Botón Atrás de Android:**
  - Capacitor retrocede en el historial de la página cuando puede.
  - El juego usa ese historial para cerrar paneles, la pausa y los diálogos; sin nada abierto, Atrás
    hace lo mismo que «Volver».
  - En el menú principal no queda historial del juego: Atrás cierra la app a la primera.
  - Compruébalo en un móvil real.

### Cada versión

```bash
npm run build:native
npx cap sync
npx cap open android    # Android Studio → Build → Generate Signed App Bundle (.aab)
npx cap open ios        # Xcode → Product → Archive → Distribute App
```

### Mejoras nativas recomendadas antes de enviar a Apple

No son obligatorias, pero ayudan a que la revisión no lo trate como «una web metida en una app»
(directriz 4.2). Ver la sección 4.

- **Vibración háptica** (`@capacitor/haptics`) al atacar, al derribar una unidad y al romper un
  cristal. Media jornada de trabajo.
- **Partida guardada también en `@capacitor/preferences`.** iOS puede vaciar el almacenamiento
  web de una app cuando el teléfono se queda sin espacio. Ahora mismo, eso borraría la partida
  en curso y los ajustes. Un día de trabajo.
- **Game Center** (iOS) y **Play Juegos** (Android), con logros y clasificaciones. Está en la
  hoja de ruta.

---

## 3. Google Play

### Requisitos

- **Cuenta de desarrollador:**
  - 25 USD, pago único, con verificación de identidad.
  - Con una **cuenta personal creada después del 13 de noviembre de 2023**, antes de poder
    publicar hay que hacer una **prueba cerrada con al menos 12 personas apuntadas durante 14
    días seguidos**.
  - Pide a amigos y familia que se apunten desde el primer día y que no se den de baja. Hay
    desarrolladores que cuentan que, si alguien se va, el plazo vuelve a empezar.
  - Las cuentas de organización, que piden número D-U-N-S, no tienen este requisito.
- **API objetivo:** desde el 31 de agosto de 2026, las apps nuevas deben apuntar a **Android 16
  (API 36)**. Comprueba que `targetSdkVersion` en `android/variables.gradle` sea 36 o mayor.
- **Formato:** Android App Bundle (`.aab`) con la firma de apps de Play (*Play App Signing*).

### Ficha

| Campo | Contenido | Archivo |
|---|---|---|
| Icono | 512 × 512 | `store/icon-512.png` |
| Gráfico destacado | 1024 × 500 | `store/feature-graphic.png` |
| Capturas de teléfono | 5 de 1080 × 1920 | `store/android/` |
| Capturas de tableta (opcional) | Valen las de iPad, 2064 × 2752 | `store/ipad-13/` |
| Nombre, descripción corta, descripción completa | Ver [Textos de la ficha](#textos-de-la-ficha) | |
| Categoría | Juegos → Estrategia | |

### Contenido de la app (Play Console → Política)

| Apartado | Respuesta |
|---|---|
| Política de privacidad | `https://TU-DOMINIO/privacidad.html` |
| Anuncios | No contiene anuncios |
| Acceso a la app | Toda la funcionalidad está disponible sin restricciones |
| Seguridad de los datos | No recoge datos y no comparte datos |
| Clasificación de contenido (cuestionario IARC) | Violencia fantástica: golpes, unidades derribadas y arañazos rojos en las figuras heridas, sin sangre que corra ni quede en el suelo. Contesta que hay heridas visibles. Sin interacción entre usuarios, sin compras, sin ubicación. La clasificación final la asigna el cuestionario |
| Público objetivo | Si incluyes menores de 13 años, se aplica la política de Familias, que exige una revisión adicional. El juego la cumple: no tiene datos, ni anuncios, ni enlaces de pago. Para el primer lanzamiento es más sencillo elegir 13+ y ampliarlo después |

### Pasos

1. Prueba interna: tú y quien quieras, sin espera.
2. Prueba cerrada: 12 personas durante 14 días, solo si la cuenta es personal y nueva.
3. Solicita el acceso a producción.
4. Lanzamiento escalonado: empieza por el 20 % y súbelo si no hay fallos.

**Alternativa sin Android Studio:**
- [Bubblewrap / PWABuilder](https://www.pwabuilder.com/) empaqueta la web publicada como
  *Trusted Web Activity*.
- Las actualizaciones llegan desde la web, sin pasar por la tienda.
- Necesita publicar `/.well-known/assetlinks.json` con la huella de la firma de Play.
- Es más ligera, pero depende de tu alojamiento y del Chrome del móvil. Con Capacitor el
  proceso es el mismo que para iOS.

---

## 4. App Store

### Requisitos

- **Apple Developer Program:** 99 USD al año.
- **Un Mac con Xcode 26 o posterior.** Desde el 28 de abril de 2026, todo lo que se sube a App
  Store Connect tiene que compilarse con el SDK de iOS 26 o posterior.
- **Estatus de comerciante (DSA, Unión Europea):**
  - En App Store Connect hay que declarar si eres comerciante o no. Sin esa declaración, la app
    no se distribuye en la UE.
  - Si eres comerciante, tu dirección, tu teléfono y tu correo aparecen en la ficha. Para un
    juego gratis y sin compras, lo habitual es declarar que no.

### App Store Connect

| Apartado | Respuesta |
|---|---|
| Idioma principal | Español (el juego aún no está traducido) |
| Categoría | Juegos → Estrategia (secundaria: Juegos de mesa) |
| Edad | Cuestionario nuevo (4+, 9+, 13+, 16+, 18+), obligatorio desde el 31 de enero de 2026, con descriptores de contenido nuevos desde el 16 de noviembre de 2026. Contesta: violencia de fantasía o de dibujos, infrecuente o leve. Sin contenido de usuarios, sin compras, sin navegador web. La edad la asigna el cuestionario; previsiblemente, 9+ |
| Privacidad de la app | **Datos no recopilados** |
| URL de la política de privacidad | `https://TU-DOMINIO/privacidad.html` |
| Cifrado (cumplimiento de exportación) | Añade `ITSAppUsesNonExemptEncryption = NO` en `ios/App/App/Info.plist`. La app no hace conexiones de red propias |
| Capturas iPhone 6,9" | `store/ios-6.9/` (1320 × 2868) |
| Capturas iPad 13" | `store/ipad-13/` (2064 × 2752) |
| Icono | `store/icon-1024.png` (sin transparencia, como pide Apple) |

### Riesgos de la revisión y cómo reducirlos

- **4.2 Funcionalidad mínima.** Apple rechaza las apps que son solo una web metida en una app.
  Cristalia no lo es:
  - es un juego completo que funciona sin conexión desde la app;
  - no muestra barra de navegador;
  - no tiene enlaces a la web, salvo la política de privacidad, que también va dentro de la app.

  Para reforzarlo, añade la vibración háptica y, si puedes, Game Center (sección 2).
- **4.1 Imitaciones y 5.2 Propiedad intelectual.** Ver [Propiedad intelectual](#propiedad-intelectual).
- **Notas para el revisor** (pégalas en «Información de revisión»):

  > Cristalia is a fully offline, turn-based tactics game. No login, no network, no data
  > collection. To test: tap «Jugar» → «Jugar». Tap one of your units
  > (blue) to see moves and attacks, tap a target to preview the exact result and confirm. Each
  > turn has 5 actions; «Terminar» passes to the AI. The game is in Spanish.

Sube primero a **TestFlight** y juega una partida completa en un iPhone y en un iPad.

---

## Textos de la ficha

El juego solo está en español. Publica la ficha en español y deja la versión inglesa para
cuando el juego esté traducido (primer punto de la [hoja de ruta](ROADMAP.md)). Una ficha en
inglés de una app solo en español genera valoraciones negativas.

### Español

- **Nombre** (24/30): Cristalia: Duelo Táctico
- **Subtítulo** del App Store (29/30): Estrategia por turnos sin red
- **Palabras clave** del App Store (≤100):
  `táctica,estrategia,turnos,tablero,offline,fantasía,cristal,facciones,ia,dos jugadores,local,héroes`
- **Descripción corta** de Google Play (65/80): Duelo táctico por turnos: 5 acciones, 5
  facciones y sin conexión.
- **Texto promocional** del App Store (159/170): Cinco acciones por turno, dos cristales que
  defender y una IA que no regala nada. Juega contra la máquina o con un amigo en el mismo
  dispositivo, sin conexión.
- **Descripción:**

```
Cristalia es un duelo táctico por turnos en un tablero de 9 × 5. Cada turno tienes 5 acciones para desplegar, mover, atacar, curar o usar objetos. Ganas si rompes los dos cristales del rival o lo dejas sin unidades.

• Cinco facciones con estilos muy distintos: la Orden del Alba (resistente y curativa), la Marea Abisal (control y drenaje), la Forja de Bronce (asedio y daño en área), el Círculo de Espinas (movilidad y desgaste) y el Teatro de Máscaras (trueques y golpes que crecen con cada caído).
• Tres campos de batalla con casillas especiales que cambian cada partida: Fuerza, Bastión, Égida y Asedio.
• Vista previa exacta antes de cada acción y deshacer dentro del turno: aquí gana la estrategia, no un toque mal dado.
• Unidades derribadas: revívelas a tiempo o el rival las pisoteará para siempre.
• Inteligencia artificial con tres niveles, de Aprendiz a Maestro.
• Dos jugadores en el mismo dispositivo, con cortina entre turnos para no ver la mano del rival.
• Guardado automático: deja la partida a medias y sigue cuando quieras.
• Funciona sin conexión. Sin anuncios, sin compras, sin cuentas y sin recoger datos.
• Se juega con el dedo, con ratón o con teclado, e incluye etiquetas para lector de pantalla y modo de movimiento reducido.
```

### English (para cuando el juego esté traducido)

- **Name** (23/30): Cristalia: Tactics Duel
- **Subtitle** (28/30): Turn-based strategy, offline
- **Keywords:**
  `tactics,strategy,turn based,board,offline,fantasy,crystal,factions,ai,two player,local,pass and play`
- **Short description** (69/80): Turn-based tactics duel: 5 actions a turn, 4 factions, plays
  offline.
- **Promotional text** (143/170): Five actions a turn, two crystals to defend and an AI that
  gives nothing away. Play the computer or a friend on the same device, fully offline.
- **Description:**

```
Cristalia is a turn-based tactics duel on a 9 × 5 board. Every turn you get 5 actions to deploy, move, attack, heal or use items. Break both enemy crystals, or wipe out their army, to win.

• Four factions with very different styles: the Order of Dawn (sturdy healers), the Abyssal Tide (control and drain), the Bronze Forge (siege and area damage) and the Circle of Thorns (mobility and attrition).
• Three battlefields with special tiles: Power, Bulwark, Aegis and Siege.
• Exact preview before every action and undo within your turn: strategy wins, not a mistap.
• Knocked-out units can be revived in time — or stomped for good by your opponent.
• Computer opponent with three difficulty levels.
• Pass-and-play for two on one device, with a curtain between turns to keep hands hidden.
• Autosave: leave a game mid-turn and pick it up later.
• Works offline. No ads, no purchases, no accounts, no data collection.
• Touch, mouse or keyboard, with screen reader labels and a reduced-motion mode.
```

---

## Antes de publicar

- [ ] **Correo de contacto** en `public/privacidad.html`: sustituye el párrafo que sigue a cada
      marca `CONTACTO`, en español y en inglés. Usa un buzón nuevo, no el tuyo personal.
- [ ] **Escucha** de la música y los sonidos en un móvil, con su altavoz: `node scripts/escucha.mjs`
      genera la página y anota lo que molesta.
- [ ] **Versión** en `package.json`. Se muestra en *Ajustes → Acerca de*. Para las tiendas,
      súbela también en Android (`versionCode`/`versionName`) y en iOS (*Version*/*Build*).
- [ ] **Búsqueda de marca** de «Cristalia» (ver [Propiedad intelectual](#propiedad-intelectual)).
- [ ] **Partida completa en móviles reales:**
  - [ ] Un iPhone con Safari, instalado en la pantalla de inicio.
  - [ ] Un Android con Chrome.
  - [ ] Cambia de app a mitad de turno y vuelve.
  - [ ] Bloquea la pantalla con el sonido activo.
  - [ ] Gira el móvil.
  - [ ] Usa el botón Atrás de Android.
- [ ] **Recursos de tienda** regenerados si cambió la interfaz. Con `npm run build` hecho y
      `npx vite preview --port 4173` en marcha, ejecuta `npm run store`. Necesita Playwright con
      Chromium; las imágenes salen en `store/`.
- [ ] **Tests:** `npm test`, `npm run build` y `npm run e2e` en verde.

## Publicar actualizaciones

1. Si cambia la forma de la partida guardada (por ejemplo, una facción o un campo nuevos en el
   estado):
   - sube `SAVE_VERSION` en `src/ui/storage.ts`;
   - añade la migración en `MIGRATIONS`;
   - prueba con una partida guardada de la versión anterior.

   Si una partida no se puede migrar, el juego la aparta con un aviso y guarda una copia en
   `cristalia.save.rescue`.
2. Si cambian reglas o cifras, ejecuta `npm run simulate -- --games 1600 --diff medium` y
   comprueba que todas las facciones siguen entre el 40 % y el 60 %.
3. Para la web, publica `dist/`. Los jugadores verán «Actualizar» en el menú.
4. Para las tiendas:
   1. Sube la versión.
   2. Ejecuta `npm run build:native` y `npx cap sync`.
   3. Compila y envíalo a revisión.

## Fuentes

- Cierre de Hero Academy:
  [GamesBeat](https://gamesbeat.com/?p=168342),
  [PocketGamer.biz](https://www.pocketgamer.biz/news/69751/robot-entertainment-pulls-the-plug-on-orcs-must-die-unchained-hero-academy-1-and-2/),
  [Delisted Games](https://delistedgames.com/hero-academy)
- Prueba cerrada de Google Play (12 testers, 14 días):
  [Ayuda de Play Console](https://support.google.com/googleplay/android-developer/answer/14151465)
- API objetivo de Google Play:
  [Ayuda de Play Console](https://support.google.com/googleplay/android-developer/answer/11926878),
  [Android Developers](https://developer.android.com/google/play/requirements/target-sdk)
- SDK mínimo del App Store (Xcode 26 / iOS 26):
  [Apple Developer, próximos requisitos](https://developer.apple.com/news/upcoming-requirements/?id=04282026a)
- Edades del App Store:
  [Apple Developer](https://developer.apple.com/news/?id=ks775ehf),
  [descriptores nuevos](https://developer.apple.com/news/?id=yxkh08us)
- Estatus de comerciante (DSA): [Apple Developer](https://developer.apple.com/news/?id=einwn76m)
- Directrices de revisión del App Store (4.1, 4.2, 5.2):
  [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- Capacitor: [versión 8](https://ionic.io/blog/announcing-capacitor-8),
  [política de soporte](https://capacitorjs.com/docs/v8/main/reference/support-policy)
- Trusted Web Activity:
  [web.dev](https://web.dev/articles/using-a-pwa-in-your-android-app),
  [codelab de Google](https://developers.google.com/codelabs/pwa-in-play)
