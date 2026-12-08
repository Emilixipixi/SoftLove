# Privacidad, limitaciones y recomendaciones para producción

SoftLove está pensado para estudiantes universitarios mayores de edad (cambio del 2 de diciembre
de 2026; antes era para colegios). Este documento resume las medidas que
el prototipo implementa, lo que no resuelve y lo que haría falta para una versión de producción.

## Medidas de privacidad implementadas

| Medida | Dónde se aplica |
|---|---|
| Sin nombre, correo, teléfono, curso, IP ni user-agent | `participants` solo guarda el hash de un token aleatorio |
| Participación solo después de aceptar | Sin aceptación no se crea nada en la base de datos |
| Audio nunca guardado | Navegador: el audio no llega a SoftLove. Servidor: se procesa en memoria y se descarta |
| Transcripción descartada | Se usa en memoria para elegir la opción; no va a la base ni a los logs (hay un test) |
| Solo se guarda la opción elegida | `responses` guarda `option_id`, nunca texto |
| Guardarraíles | Riesgo, datos personales y contenido inapropiado reciben mensajes fijos y seguros |
| Estadísticas solo agregadas | Umbral mínimo por pregunta (por defecto 8, nunca menor a 5), aplicado en el servidor |
| Sin resultados individuales en Live ni en el panel | Ni respuestas, ni perfiles, ni dúos; el panel solo cuenta dúos |
| Modo Dúo con doble consentimiento | Código compartido en persona, 10 minutos, un uso; ambos aceptan; cualquiera cancela |
| El dúo no expone respuestas del otro | Solo lo que ambos eligieron igual y el tema de las diferencias |
| Sin rankings, listas de participantes ni mensajería | No existen en el producto |
| Modos Crush y Pareja controlados | Apagados por defecto; los activa el organizador por evento. Ambos confirman que son mayores de edad. Contenido sexual y temas del cuerpo bloqueados en código en todos los modos |
| Datos demo separados y marcados | `is_demo` en la base; insignia "DATOS DE DEMOSTRACIÓN" en pantalla |
| Borrado por evento | Botón en el panel, con confirmación escribiendo el código |
| Borrado automático | Eventos finalizados se borran a los `retention_days` (30 por defecto) |
| Pantalla Live protegida | Token en el fragmento de la URL (`#k=`): no llega a logs del servidor |
| Panel con autenticación | Contraseña con argon2, JWT corto (30 min), límite de intentos de login |
| Rate limiting | Ingreso, turnos de voz, unión a dúos, login y voz del servidor |
| Claves de API solo en el backend | IA, STT y TTS se configuran en `.env` del backend |
| Sin publicidad ni perfiles comerciales | No hay analítica de terceros ni fuentes externas (tipografías autoalojadas) |

## Terceros que pueden procesar datos

| Servicio | Cuándo | Qué recibe |
|---|---|---|
| Reconocimiento de voz del navegador (Google en Chrome, Apple en Safari) | `VITE_STT_MODE=browser` | El audio mientras el estudiante habla |
| OpenAI Whisper | `VITE_STT_MODE=server` y `STT_PROVIDER=openai` | El audio de cada turno |
| Anthropic (Claude) | `AI_PROVIDER=anthropic` | El texto ya limpiado (sin correos, enlaces ni números) |
| OpenAI TTS | `TTS_PROVIDER=openai` | Solo los textos de SoftBot |

Con la configuración por defecto (`AI_PROVIDER=mock`, voces de Windows) solo el reconocimiento de
voz del navegador sale del equipo. La universidad debe saberlo y decidir; las tarjetas táctiles
funcionan siempre sin micrófono.

## Limitaciones conocidas

- **Modo incógnito o borrar datos del navegador:** el teléfono entra como un dispositivo nuevo
  y puede superar el límite de intentos. Evitarlo exigiría pedir datos personales.
- **Un solo proceso:** el WebSocket de Live, el límite de peticiones y la caché de voz viven en
  memoria. Con varios procesos del backend no se comparten.
- **Responder hablando:** el botón funciona con un toque para empezar y otro para terminar
  (máximo 15 s), no manteniéndolo presionado. Las ondas son indicativas, no miden el volumen real.
- **Firefox** no tiene reconocimiento de voz: allí se usan las tarjetas o el modo `server`.
- **El micrófono necesita HTTPS** (el túnel) o `localhost`.
- **Voces de Windows:** suenan algo robóticas y dependen de que Windows tenga una voz en español.
- **Una sola actividad:** todos los eventos usan las 10 preguntas de demostración.
- **El enlace de Live se muestra una sola vez:** si se pierde, hay que generar otro.
- **Túnel rápido de Cloudflare:** su URL cambia cada vez; no sirve para producción.

## Recomendaciones para producción

1. Revisión legal con un profesional del aviso de privacidad y del consentimiento del participante.
2. Evaluación de impacto de protección de datos y registro de actividades de tratamiento.
3. Hosting propio con dominio y HTTPS fijo; PostgreSQL gestionado con respaldos cifrados.
4. Redis para el WebSocket de Live, el rate limiting y la caché de voz (varios procesos).
5. Secretos en un gestor de secretos; rotación de `JWT_SECRET`; contraseña de admin robusta.
6. Varios administradores por institución con roles; registro de auditoría de acciones del panel.
7. Contratos de encargo de tratamiento con los proveedores de IA, STT y TTS, o proveedores
   que procesen en la región y sin retención.
8. Voz pregenerada de alta calidad para los textos fijos de SoftBot.
9. Editor de preguntas por evento, revisado por Bienestar Estudiantil de la universidad.
10. Pruebas de carga (una facultad completa a la vez) y monitoreo de errores sin datos personales.
11. Accesibilidad revisada con lectores de pantalla en dispositivos reales.
