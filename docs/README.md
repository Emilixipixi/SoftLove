# Documentación de SoftLove

| Documento | Contenido |
|---|---|
| `../SoftLove_Prompt_Maestro_v2.md` | Documento rector del proyecto. Ante cualquier duda, manda este. |
| `SoftLove_Fase0_Arquitectura.md` | Fase 0: arquitectura, modelo de datos, flujos, API, proveedores, riesgos y plan de fases. |
| `Guion_Presentacion.md` | Guion paso a paso para presentar SoftLove ante una universidad. |
| `Privacidad_y_Limitaciones.md` | Medidas de privacidad, terceros, limitaciones y recomendaciones para producción. |
| `Dependencias.md` | Inventario de dependencias y decisiones respecto al documento rector. |
| `legal/` | Borradores de aviso de privacidad y consentimiento (a revisar por un profesional legal). |

## Estado de las fases

| Fase | Estado | Entregable |
|---|---|---|
| 0. Análisis y arquitectura | Aprobada | `SoftLove_Fase0_Arquitectura.md` (decisiones D1 a D7 aprobadas con la recomendación) |
| 1. Identidad visual y UX/UI | Aprobada | Lienzo de diseño en Claude: https://claude.ai/artifact/BqVqAqhqDEhGCJEtdokjXZ |
| 2. Flujo mínimo completo | Aprobada | Probada desde un teléfono real por el túnel de Cloudflare. |
| 3. Frontend con diseño final | Aprobada | Landing completa, experiencia del estudiante y Live con el diseño aprobado. |
| 4. SoftBot visual y voz | Aprobada | 8 estados animados, voz con cola, controles de voz y preguntas frecuentes. |
| 5. Conversación por voz con IA | Aprobada | Responder hablando: escuchar, interpretar con IA (o mock), confirmar, repreguntar o pasar a tarjetas. |
| 6. Modo Dúo | En revisión | Código de 6 caracteres, doble consentimiento, afinidad determinística, resultado en ambos teléfonos. |
| 7. Live completo y panel admin | En revisión | Login, eventos, configuración, QR, controles de Live en tiempo real, modo demo y borrado. |
| 8. Pruebas y presentación | En revisión | Pruebas de punta a punta, revisión de privacidad, guion y documentación final. |

## Decisiones de la Fase 1

- Personaje SoftBot: SVG por capas + Framer Motion (opción B), componente único `<SoftBot state size />`.
- Tipografía: Outfit (títulos) y Nunito (cuerpo), autoalojadas.
- Contraste: `#A855F7` y `#8B5CF6` se usan solo en gradientes y detalles (no pasan AA como texto).
  Para texto: `#C084FC` y `#F472B6`. Botones con texto blanco: gradiente `#7C3AED` a `#DB2777`.
  Los tokens están en `frontend/src/styles/index.css`.

## Decisiones técnicas de la Fase 2

- TypeScript 5.9 (la 7 todavía no es compatible con typescript-eslint).
- Fuentes autoalojadas con Fontsource: los teléfonos no hacen peticiones a Google Fonts.
- El límite de peticiones usa la IP que envían cloudflared o Vite, solo en memoria.
- Modo demo temporal por consola (`python -m app.seed --demo-mode on|off`) hasta el panel admin de la Fase 7.
- Correcciones para Windows encontradas en la prueba real: driver `asyncpg` (psycopg asíncrono no funciona con
  el bucle de Windows), SSL desactivado hacia el PostgreSQL local, PostgreSQL de Docker en el puerto 5433 y
  proxy de Vite hacia `127.0.0.1`. Detalle en la sección "Problemas frecuentes en Windows" del README.

## Decisiones técnicas de la Fase 3

- SoftBot pasa del lienzo a un componente `<SoftBot size />` estático; la Fase 4 le agrega los 8 estados.
- Framer Motion con `MotionConfig reducedMotion="user"`: respeta `prefers-reduced-motion`.
- Sin botones sin acción: el micrófono llega en la Fase 5 y el botón de Modo Dúo en la Fase 6.
- Gráficos de Live con barras propias (más livianas y legibles a distancia) en lugar de Recharts.

## Decisiones técnicas de la Fase 4

- `<SoftBot state size />` con los 8 estados en `components/softbot/` (`states.ts` define cada pose). El propio
  componente respeta "reducir movimiento" aunque se use fuera de `App`.
- Voz detrás de la interfaz `TextToSpeech` (`services/voice/tts/`): navegador (`speechSynthesis`) o silenciosa.
  Cola de mensajes, voz preferida es-EC, luego es-MX/es-US, luego es-ES, y tiempo máximo por mensaje porque Chrome a
  veces no avisa cuando termina.
- La boca se anima mientras suena la voz (no se sincroniza por sílaba: esos eventos no son fiables).
- Al pasar de pregunta se descartan los mensajes pendientes, sin cortar el que está sonando.
- Preguntas frecuentes con respuestas fijas (sin IA) que usan la configuración real del evento.
- En Live, SoftBot se alegra con cada conversación terminada y se emociona cada 10 participantes.


## Decisiones técnicas de la Fase 5

- Toca para hablar (no escucha continua), máximo 15 s por turno. SoftBot se calla al empezar a escuchar.
- Voz a texto detrás de `SpeechToText` (`services/voice/stt/`), según `VITE_STT_MODE`:
  `browser` (reconocimiento del navegador, entrega texto), `server` (graba y el backend transcribe con
  `STT_PROVIDER`) y `mock` (campo de texto marcado como demo, para equipos sin micrófono). Si el navegador
  no tiene reconocimiento, intenta `server`; si tampoco puede grabar, solo se muestran las tarjetas.
- IA detrás de `AIProvider` (`backend/app/services/ai/`): `mock` (palabras clave, ordinales, sin costo) y
  `anthropic` (Claude con salida estructurada por herramienta: solo puede elegir una opción de la pregunta).
  Si la IA real falla o tarda más de `AI_TIMEOUT_SECONDS`, ese turno usa el mock.
- El backend decide la acción: `confirm` (confianza 0,7 o más), `reprompt` (una sola vez) o `fallback` (tarjetas).
  Al confirmar se resalta la tarjeta y se guarda sola a los 2 s, con un botón "Cambiar".
- El turno no guarda nada: la respuesta se guarda con el endpoint normal (`option_id`). El texto se limpia
  (correos, enlaces y números) y se descarta; el audio solo vive en memoria. Un test verifica que el texto
  no llega a los logs.
- Guardarraíles antes de la IA: señales de riesgo, datos personales y contenido inapropiado reciben
  mensajes fijos (riesgo: hablar con un adulto de confianza). El prompt de Claude repite las reglas.
- Límites: 30 turnos por minuto por dispositivo y `AI_MAX_TURNS_PER_ATTEMPT` por conversación; luego, tarjetas.
- Si el evento tiene `voice_ai_enabled = false`, no aparece el botón de hablar.
- Las ondas mientras escucha son indicativas: no miden el volumen real.
- Voz de SoftBot generada en el backend (`TTS_PROVIDER`): en iPhone, `speechSynthesis` no es
  confiable (voces que cargan tarde, interruptor de silencio, versiones antiguas). El teléfono
  reproduce `GET /api/v1/voice/speech?text=...` con un solo `<audio>` que se habilita con el primer
  toque. Proveedores: voces de Windows (por defecto en Windows, gratis), OpenAI o ninguno. Si el
  servidor no tiene voz o falla, cada mensaje usa la voz del navegador. Solo textos de SoftBot;
  audio en caché de memoria, nunca en disco.

## Decisiones técnicas de la Fase 6

- Cálculo en `backend/app/services/compatibility/affinity.py`: misma opción 1, etiqueta de afinidad
  compartida 0,5, distinta 0, ponderado por el peso de cada pregunta. Simétrico y determinístico.
- Al otro estudiante solo se le muestra lo que ambos eligieron igual (máximo 6), hasta 2 diferencias
  contadas solo por tema y en positivo, y una actividad sugerida según lo que más comparten.
- Los mensajes de SoftBot del dúo son plantillas fijas por rango de afinidad (no usan IA): consistentes,
  sin costo y revisados para que sean 100 % de amistad (un test lo verifica).
- Código de 6 caracteres sin 0/O/1/I/L, 10 minutos, un solo uso; mismo error para código inexistente,
  vencido o usado; 10 intentos por minuto por dispositivo para evitar adivinar códigos.
- Un dispositivo tiene un solo dúo abierto a la vez; el límite cuenta dúos completados.
- Los teléfonos consultan el estado cada 2 s (sin WebSocket para estudiantes, como se aprobó en la Fase 0).

## Decisiones técnicas de la Fase 7

- Panel en `/admin` con JWT HS256 de 30 minutos en `sessionStorage`; si vence, vuelve al login.
- Cada control del panel se difunde a Live con un tipo (`event.status`, `screen.change`,
  `question.active`, `demo.mode`) y siempre con el estado completo: la pantalla nunca queda a medias.
- Pantallas de Live: bienvenida (QR grande), participación (contador y resultados que rotan),
  pregunta activa y resumen; además "Muy pronto empezamos" (borrador), banner de pausa y cierre.
- Modo demo desde el panel: crea los 40 participantes simulados si no existen; "Reiniciar
  demostración" los vuelve a crear y lleva Live a la bienvenida.
- Regenerar el código invalida el QR anterior; el enlace de Live se muestra una sola vez.
- El panel solo muestra agregados con el umbral aplicado y el número de dúos, nunca sus resultados.

## Fase 8: verificación

- Backend: ruff, mypy estricto y pytest (incluye dúo, admin, Live en tiempo real y privacidad).
- Frontend: tsc, eslint, Vitest y build.
- Recorridos en navegador: conversación por voz en modo demo, dúo entre dos teléfonos simulados,
  panel controlando Live (pantallas, pregunta activa, pausa) sin errores de consola.
- Pendiente con dispositivos reales: voz en iPhone y Android, escaneo del QR en el proyector y el
  dúo entre dos teléfonos físicos.

## Dúo en pantalla (pedido después de la Fase 8)

- Dos estudiantes en la misma PC escriben un apodo, aceptan jugar juntos y SoftBot les hace 5
  preguntas por voz, primero a uno y luego al otro, diciendo sus nombres. Al final anuncia su
  porcentaje de afinidad de amistad.
- Decisión de Emilio: la IA inventa las preguntas en el momento (con `AI_PROVIDER=openai` o `anthropic`).
  Límites que no se saltan: cada pregunta trae 3 o 4 opciones (el porcentaje es un cálculo exacto),
  solo categorías permitidas, y el servidor descarta preguntas con temas prohibidos para menores
  (pareja, cuerpo, religión, política, familia, salud, dinero, datos personales) y usa una del banco
  aprobado. Sin clave de Claude, o si la IA falla, se usan preguntas del banco.
- Los apodos nunca llegan al backend ni a la IA: el navegador los inserta en las frases de SoftBot.
  Solo viajan dentro del texto que se convierte en voz (en memoria, sin logs). La partida vive en
  memoria del backend 30 minutos y no se guarda en la base de datos ni cuenta para Live.
- Todo es hablado; las opciones aparecen solo si la voz falla o con "Prefiero tocar las opciones"
  (respaldo obligatorio del documento rector).
- Afinidad: misma opción 1, opciones del mismo grupo 0,5, distinta 0, sobre 5 preguntas.

- Proveedor ChatGPT (`AI_PROVIDER=openai`): Chat Completions con llamada a función obligatoria, mismas
  reglas y guardarraíles que Claude. Si `AI_MODEL` es un modelo de Claude, usa `gpt-4.1-mini`.

## Costos de la IA

- Respuestas obvias sin IA: si el estudiante dice claramente una opción ("rock", "la segunda"), la
  entiende el modo gratuito; solo se paga cuando la respuesta es ambigua o tiene una negación.
- Dúo en pantalla: las 5 preguntas se piden en una sola llamada por partida.
- Respuestas cortas (máximo 150 tokens) y modelo económico por defecto con OpenAI (`gpt-4.1-nano`).
- Tope de llamadas por hora (`AI_MAX_CALLS_PER_HOUR`, 300 por defecto): al llegar, SoftBot sigue
  funcionando con el modo gratuito y el banco de preguntas. La factura tiene techo.
- La voz de SoftBot (voces de Windows) y el reconocimiento de voz del navegador no tienen costo.

## Dúo en pantalla con respuestas libres

- Sin opciones: cada estudiante responde lo que quiera, hablando (o escribiendo si la voz falla).
- La IA compara las dos respuestas de cada pregunta: qué tan parecidas son (0 a 1), qué tienen en
  común y un comentario de SoftBot. La afinidad final es el promedio: un **estimado de SoftBot**,
  no un cálculo exacto. Sin IA se compara por palabras en común.
- La respuesta del primero se guarda en memoria solo hasta que responde el segundo; después de
  compararlas se descartan. No van a la base de datos ni a los logs.
- Costo: 1 llamada para las 5 preguntas + 1 por pregunta para comparar (6 por partida), con el tope
  por hora de `AI_MAX_CALLS_PER_HOUR`.
- Diagnóstico: `GET /api/v1/screen-duo/ai-status` prueba la IA y dice qué respondió el proveedor
  (clave incorrecta, modelo inexistente, sin saldo). El log del backend también lo dice.

## Dúo en pantalla: detalle final y aviso de "no detecté"

- El resultado muestra, por pregunta, lo que dijo cada uno, su compatibilidad (0 a 100) y el
  comentario de SoftBot. Lo que dijeron vive solo en el navegador de esa PC (como los apodos) y se
  borra con "Nueva pareja de amigos"; el servidor solo devuelve porcentajes y comentarios.
- Si no se capta ninguna respuesta (se toca el micrófono y se para sin hablar, o falla el
  micrófono), SoftBot lo dice en voz alta sin llamar a la IA. A la segunda vez ofrece escribir.

## Cambio de público: universitarios y modos Amistad, Crush y Pareja (2 de diciembre de 2026)

- Decisión de Emilio: SoftLove pasa de colegios a **estudiantes universitarios mayores de edad**.
  Se mantienen todas las reglas de privacidad (sin datos personales, audio no guardado,
  estadísticas agregadas con umbral, nada individual en Live, sin rankings ni mensajería).
- El Dúo en pantalla empieza con tres botones: **AMISTAD**, **CRUSH** y **PAREJA**. Cada modo
  tiene sus propias preguntas de la IA (y su banco de respaldo), su forma de comparar y sus
  frases finales: "afinidad de amistad", "química" y "compatibilidad de pareja".
- Colores: el inicio es rojo, negro y blanco; al elegir un modo cambian la pantalla y SoftBot
  (Amistad: verde, amarillo y celeste; Crush: rosa y lila; Pareja: carmesí, rosa coral y vino).
  Las paletas están en `components/softbot/themes.ts` y `features/screen-duo/modes.ts`.
- Crush y Pareja vienen **apagados** en cada evento (`romantic_modes_enabled`, migración `0002`)
  y se activan en el panel. Si un evento llegara a tener menores, se dejan apagados.
- Emilio pidió quitar la casilla aparte de "tengo 18 años o más". Se reemplazó por el texto de la
  casilla que ya existía: en Crush y Pareja dice "Los dos queremos jugar juntos y somos mayores
  de edad". No agrega elementos a la pantalla.
- En todos los modos el código bloquea contenido sexual, temas del cuerpo, religión, política,
  familia, salud, dinero y datos personales. El romance solo se permite en Crush y Pareja.

## SoftBot 3D y estilo anime (2 de diciembre de 2026)

- Decisión de Emilio (opción A de las vistas previas): SoftBot en **3D con Three.js** en las pantallas
  grandes (Dúo en pantalla y Live) y SoftBot **anime en SVG** en el resto (celulares, landing, panel).
- `components/softbot/SoftBotStage.tsx` elige solo: 3D si la pantalla mide 1024 px o más, el navegador
  tiene WebGL y no está activado "reducir movimiento". Si el 3D no carga o WebGL falla, muestra el SVG.
  `VITE_SOFTBOT_3D=off` fuerza el SVG en todas partes.
- El 3D (`components/softbot/three/`) se carga aparte (unos 140 KB comprimidos): un celular nunca lo
  descarga. Tiene los 8 estados, los 5 temas de color con transición y la cabeza sigue al puntero.
- El SVG mantiene la misma forma de uso (`<SoftBot state size theme />`) y suma ojos anime con brillos,
  cejas LED, rubor y antena con corazón.

## Rediseño "SoftBot en escena" (2 de diciembre de 2026)

- Decisión de Emilio: fondos claros y de colores en lugar de negro, con muchas cosas en el fondo.
- Paleta: lila `#F1ECFF`, cielo `#D7EEFF`, uva `#4B1FB8`, chicle `#FF5CAD`, limón `#FFE45C` y tinta uva
  `#1F1147` para los textos. Títulos en Unbounded (autoalojada) y texto en Nunito.
- Estilo "juguete": botones, tarjetas y fichas con borde de tinta y sombra sólida que se hunde al tocar.
- `components/ui/StickerField.tsx`: fondo de stickers (corazones, estrellas, ondas de voz, QR...) con piso
  de puntos. En celular solo se asoman los de los bordes; con "reducir movimiento" se quedan quietos.
- Escenarios en `styles/index.css`: los mismos tokens cambian según el fondo (`scene-light`, `scene-cielo`,
  `scene-stage` para el Live en uva y `scene-dark` para el Dúo en pantalla). En los escenarios claros
  `white` es la tinta; para un blanco real se usa `paper`.
- La landing en PC muestra SoftBot 3D sobre una tarima con reflector. SoftBot usa por defecto el tema
  `softlove` (uva y chicle); el Dúo en pantalla conserva sus colores por modo.
