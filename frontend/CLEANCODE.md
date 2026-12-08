# Clean Code — Reglas del frontend de SoftLove

Reglas obligatorias para el codigo de `frontend/` (React 19 + TypeScript estricto + Vite + Tailwind CSS v4 + Framer Motion + Three.js).
Adaptado del CLEANCODE de CMC a la estructura y las reglas de SoftLove. Ante una duda de alcance o privacidad, manda `SoftLove_Prompt_Maestro_v2.md`.

## Tamano de archivos y funciones

- Un archivo no debe superar las 150 lineas de codigo como regla general. Si una pantalla, hook o escena 3D lo justifica, el limite maximo es 250 lineas antes de dividirlo.
- Quedan fuera del limite los archivos generados (`src/lib/api/schema.d.ts`) y los tests.
- Si una pantalla en `src/features/<funcion>/` crece demasiado, se divide en subcomponentes dentro de la misma carpeta (por ejemplo `ScreenDuoPage.tsx` -> `SetupView.tsx`, `TurnView.tsx`, `ResultView.tsx`) y la logica de estado se lleva a un hook `use<Algo>.ts`.
- Un componente o funcion hace una sola cosa. Si necesita comentarios para explicarse por partes, se debe dividir.
- Los archivos existentes que ya pasan el limite se dividen cuando se los modifique, no en una reestructuracion masiva.

## Comentarios

- No se usan comentarios para explicar que hace el codigo; los nombres de componentes, hooks, variables, tipos y funciones deben ser suficientemente descriptivos.
- Se permite un comentario corto (una linea) unicamente cuando explica un porque no obvio: una restriccion del navegador (iOS, WebGL, Web Speech), una regla de privacidad, un workaround puntual o una decision que sorprenderia a quien lea el codigo despues.
- Se permite un comentario JSDoc corto encima de un componente, hook o funcion exportada cuando su proposito no se deduce del nombre.
- Los comentarios que Emilio ya escribio se conservan; esta regla aplica al codigo nuevo.
- No se dejan bloques de comentarios, `TODO`s sin referencia, ni codigo comentado.
- Nunca se usan emojis en codigo, interfaz, commits ni documentacion; se usan iconos de Lucide React.

## Datos, tipos y estado

- Con `strict: true`, `exactOptionalPropertyTypes` y `verbatimModuleSyntax: true` en `tsconfig.app.json`, se evita `any` y se usa `import type` al importar tipos o interfaces.
- Los tipos de la API no se escriben a mano: se generan desde el backend con `npm run gen:api` en `src/lib/api/schema.d.ts` y se exponen con nombres legibles en `src/lib/api/types.ts`. No se duplican definiciones de tipos en pantallas o componentes.
- Los tipos que solo usa una funcion (por ejemplo `DuoMode` o `Names` del Duo en pantalla) viven junto a esa funcion y se exportan desde ahi.
- El estado global se limita a `src/context/` (hoy solo la voz: `VoiceProvider` y `useVoice`). No se agregan contextos nuevos si el estado puede vivir en la pantalla o en un hook.
- El estado de UI y la logica no se mezclan: el estado puramente visual (modales, pestanas, paso del formulario) vive en el componente con `useState`; los flujos (preguntas, turnos de voz, sesion de Duo) viven en hooks `use<Algo>.ts`; las funciones puras (formatos, limpieza de nombres, calculos) viven en `src/lib/` o junto a su funcion, sin React.
- Los componentes visuales no hacen llamadas HTTP directas: todo el acceso al backend vive en `src/lib/api/` (`client.ts` para las peticiones y errores, y un archivo por dominio: `participant.ts`, `admin.ts`, `screenDuo.ts`).
- La voz (reconocimiento y sintesis) se usa solo a traves de las interfaces de `src/services/voice/`, que siempre tienen implementacion mock. Las claves de API viven solo en el backend; el frontend solo lee variables `VITE_*` documentadas en `.env.example`.
- Almacenamiento del navegador: `sessionStorage` solo para la sesion del panel admin, el token de la pantalla Live y el id del Modo Duo; `localStorage` solo para identificadores anonimos o preferencias visuales. Nunca se guardan datos de negocio ni datos personales.

## Privacidad (reglas propias de SoftLove)

- No se piden ni se guardan datos personales (correo, telefono, curso, IP, user-agent). Los nombres o apodos del Duo en pantalla viven solo en memoria del navegador y nunca se envian al servidor del juego.
- El audio nunca se guarda ni se sube fuera del flujo de reconocimiento; la transcripcion se descarta despues de interpretarla.
- La pantalla Live y el panel admin solo muestran estadisticas agregadas con umbral minimo. Nada de rankings, resultados individuales ni mensajeria entre estudiantes.
- El sistema nunca sugiere ni empareja personas: la comparacion entre dos estudiantes solo existe con consentimiento de ambos (Modo Duo y Duo en pantalla).
- Los datos simulados siempre se marcan como demo en la interfaz.

## Logging

- Solo se registran errores reales de ejecucion o mensajes necesarios en desarrollo.
- No se dejan `console.log` de depuracion en el codigo entregado.
- Ningun log incluye transcripciones, nombres, respuestas, tokens ni credenciales.

## Componentes reutilizables

- Antes de crear un componente nuevo, se revisa si ya existe uno equivalente en `src/components/`: `ui/` (botones, logo, estados), `kawaii/` (decoraciones, cielo y mundo 3D de fondo), `softbot/` (`SoftBotStage`, `SoftBotBubble`, temas) y `voice/` (controles de voz).
- SoftBot se muestra siempre con `SoftBotStage` (3D con respaldo SVG), no con `SoftBot` directamente.
- Cualquier pieza de UI sin logica de dominio y reutilizable en mas de una pantalla va en `src/components/`, recibiendo datos y callbacks por `props`.
- Si una pantalla repite markup o patrones visuales que ya aparecen en otra, ese fragmento se extrae a `src/components/` en lugar de copiarlo.
- Los colores, tipografias y sombras salen de los tokens de `src/styles/index.css` (`@theme`, `toy`, `clay`, `game-title`). Los valores sueltos (`bg-[#...]`) solo se usan para paletas propias de una funcion, como la de rojo, negro y blanco del Duo en pantalla o la landing.

## Nombres y estructura

- Se mantiene la estructura existente:
  - `src/features/<funcion>/`: pantallas y hooks de cada funcion (`landing`, `participant`, `live`, `duo`, `screen-duo`, `admin`).
  - `src/components/`: UI reutilizable.
  - `src/layouts/`: marcos de pagina.
  - `src/context/`: estado global.
  - `src/hooks/`: hooks genericos.
  - `src/services/`: voz.
  - `src/lib/`: API, sesiones y funciones puras.
  - `src/styles/`: tokens y utilidades.
- Carpetas, archivos y componentes siguen la convencion existente en ingles (`ScreenDuoPage.tsx`, `useNameCapture.ts`); los textos de la interfaz, los comentarios y los mensajes de error van en espanol.
- Nombres descriptivos y sin abreviaturas ambiguas; se prefiere un nombre largo y claro sobre uno corto y confuso.
- Se respeta la direccion de dependencias: `features` -> `components` / `context` / `hooks` -> `services` / `lib`. Los modulos en `src/lib/` y `src/services/` no importan componentes ni contextos de React, y una funcion de `features/` no importa archivos de otra funcion; lo compartido se mueve a `components/` o `lib/`.
- No se agregan abstracciones, capas ni configuraciones para casos hipoteticos que no existen todavia (YAGNI). No se agregan funcionalidades fuera del alcance de la fase aprobada.

## Dependencias, validacion y errores

- No se agregan dependencias nuevas en `package.json` sin que resuelvan una necesidad concreta del proyecto. Las pesadas (Three.js) se cargan con `lazy` para no frenar la primera carga.
- La validacion ocurre en el limite de entrada del usuario (formularios, nombres dichos por voz, codigos del Modo Duo) antes de llamar a la API.
- Toda pantalla que depende de la red tiene estado de carga, estado vacio y mensaje de error con una salida clara.
- No se agrega manejo de errores para escenarios que no pueden ocurrir dado el flujo actual.

## Entrega y control de version

- Antes de entregar cambios se verifica que pasen `npm run typecheck`, `npm run lint`, `npm run test` y `npm run build` (`tsc -b && vite build`), y que no haya archivos temporales ni credenciales.
- Los cambios se entregan archivo por archivo, indicando el lugar exacto; no se reescribe ni se reempaqueta el proyecto completo.
- Si el proyecto pasa a git, los mensajes de commit describen el porque del cambio, no solo el que, y no llevan emojis.
