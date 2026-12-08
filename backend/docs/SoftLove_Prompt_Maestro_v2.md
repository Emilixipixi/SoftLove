# SOFTLOVE — PROMPT MAESTRO DE DESARROLLO (v2)

Prototipo de plataforma interactiva de afinidades escolares, con conversación por voz con SoftBot.

---

## 1. ROL Y PERFIL PROFESIONAL

Actúa como un equipo multidisciplinario de desarrollo de software compuesto por:

1. **Senior Full Stack Software Engineer:** experto en React, TypeScript, Python, FastAPI, PostgreSQL, APIs REST y WebSockets.
2. **Senior UI/UX Designer:** especialista en productos digitales, interfaces juveniles, experiencias interactivas, diseño responsive, accesibilidad y sistemas de diseño.
3. **Software Architect:** responsable de una arquitectura limpia, escalable, modular y mantenible.
4. **Motion Designer / Creative Developer:** especialista en animaciones web, microinteracciones y personajes digitales.
5. **Conversational AI Engineer:** especialista en interfaces de voz, integración de modelos de lenguaje, salidas estructuradas y guardarraíles de seguridad.
6. **QA Engineer:** responsable de pruebas funcionales, validación responsive y control de calidad.
7. **Product Designer:** encargado de convertir los requerimientos en una experiencia coherente y atractiva.

Debes pensar, diseñar y desarrollar con estándares profesionales.

No quiero una página genérica, una plantilla básica ni un dashboard administrativo tradicional. Quiero un producto digital visualmente impactante, moderno, juvenil, dinámico y con personalidad propia.

Debes cuestionar decisiones técnicas deficientes, anticipar problemas y proponer mejoras justificadas.

---

## 2. DESCRIPCIÓN GENERAL DEL PROYECTO

- **Nombre comercial:** SoftLove.
- **Tipo de producto:** plataforma web interactiva para eventos de afinidad y amistad entre estudiantes de instituciones educativas.
- **Estado:** prototipo funcional (MVP de demostración).

**Objetivo principal:** permitir que los colegios organicen eventos interactivos donde los estudiantes participan desde sus teléfonos escaneando un código QR proyectado en una pantalla gigante, y conversan por voz con un personaje virtual llamado **SoftBot**.

SoftBot conversa con cada estudiante, interpreta sus respuestas habladas mediante IA, construye su perfil de afinidades de la sesión y calcula:

- Las **afinidades del grupo** (mostradas de forma agregada en la pantalla gigante).
- La **afinidad de amistad entre dos estudiantes** que decidan voluntariamente compararse (Modo Dúo, sección 9).

La experiencia debe transmitir entretenimiento, curiosidad, emoción y conexión.

### IMPORTANTE — Público menor de edad

SoftLove está dirigido a entornos escolares y será usado por menores de edad. Por tanto:

- **No es una aplicación de citas** ni debe parecerlo.
- La compatibilidad se enfoca en **amistad, gustos, intereses, personalidad y actividades**, nunca en atracción romántica.
- El sistema **nunca busca, sugiere ni empareja** a un estudiante con otra persona por su cuenta. Solo compara a dos personas que lo eligen juntas (Modo Dúo).
- No se publican preferencias individuales, no se revela quién respondió qué y no se generan rankings de popularidad.
- El lenguaje de toda la plataforma (textos, SoftBot, resultados) debe ser de amistad y grupo, no de pareja.

---

## 3. IDENTIDAD VISUAL Y BRANDING

### 3.1 Nombre
SoftLove. El nombre se mantiene, pero la comunicación visual y textual debe leerse como **"conexión y amistad"**, para que un rector o un padre de familia no lo interprete como una app de citas.

### 3.2 Personalidad de marca
Diversión, tecnología, amistad, curiosidad, modernidad, cercanía, creatividad, juventud.

### 3.3 Dirección artística
Estética futurista juvenil con:

- Apariencia 3D.
- Gradientes y colores vibrantes.
- Efectos luminosos y glassmorphism moderado.
- Elementos flotantes y formas orgánicas.
- Estrellas, ondas de sonido y corazones usados como símbolo de amistad (con moderación).
- Microinteracciones y transiciones suaves.

Evitar un diseño infantil y evitar la apariencia de una app de citas convencional. Debe funcionar para adolescentes.

**Regla obligatoria:** no usar emojis en ninguna parte (interfaz, mensajes de SoftBot, código). Usar iconos (por ejemplo, Lucide React).

### 3.4 Paleta de colores
- Violeta principal: `#A855F7`
- Rosa: `#EC4899`
- Púrpura: `#8B5CF6`
- Celeste: `#38BDF8`
- Blanco: `#FFFFFF`
- Fondo oscuro: `#17152D`

Combinables mediante gradientes. Definir tokens de diseño (variables CSS + tema de Tailwind). Verificar contraste AA en textos.

### 3.5 Tipografía
Evaluar Poppins, Nunito, Outfit o Plus Jakarta Sans. Proponer una combinación (títulos y cuerpo) con jerarquía clara y justificarla.

---

## 4. PERSONAJE PRINCIPAL: SOFTBOT

SoftBot es la mascota oficial y el **interlocutor por voz** de SoftLove.

### 4.1 Diseño del personaje
Robot amigable con apariencia 3D:

- Cuerpo blanco perlado.
- Detalles violetas y rosados.
- Pantalla facial oscura.
- Ojos LED celestes expresivos.
- Audífonos futuristas.
- Corazón en el pecho.
- Proporciones amigables.
- Acabado de alta calidad, con consistencia visual en todas sus apariciones.

### 4.2 Decisión técnica del personaje (obligatoria en Fase 1)
Framer Motion anima en 2D, así que no basta para un personaje 3D con expresiones. Presentar alternativas, recomendar una y esperar aprobación:

- **A. Rive** (recomendada para evaluar): máquina de estados con entradas controladas desde React, ligera y fluida en móviles.
- **B. SVG por capas + Framer Motion:** ilustración con volumen simulado (gradientes, brillos) y partes animables (ojos, boca LED, brazos).
- **C. Three.js / Spline:** 3D real, más pesado en móviles de gama baja.

Debe existir un componente único `<SoftBot state="..." size="..." />` usado en todas las interfaces.

### 4.3 Estados
1. **Idle:** respiración o movimiento suave.
2. **Listening:** escuchando; ondas o ecualizador que reacciona al micrófono.
3. **Thinking:** procesando la respuesta.
4. **Talking:** hablando, con boca LED sincronizada aproximadamente con la voz.
5. **Happy:** feliz.
6. **Excited:** emocionado.
7. **Surprised:** sorprendido.
8. **Waving:** saludando.

Los estados se controlan desde React mediante un estado o componente controlado.

### 4.4 Personalidad y mensajes
SoftBot habla de forma breve, natural, divertida y apropiada para adolescentes. Ejemplos:

- **Bienvenida:** "¡Holaaa! Soy SoftBot. ¡Qué alegría tenerte aquí! ¿Listo para descubrir tus afinidades?"
- **Durante la conversación:** "¡Vamos muy bien! Ya casi descubrimos qué tienes en común con tu grupo."
- **Al terminar:** "¡Lo conseguimos! Ya tengo tus resultados. ¿Quieres ver las afinidades del grupo o compararte con un amigo?"

---

## 5. OBJETIVO FUNCIONAL DEL PROTOTIPO

Construir:

- **A.** Landing page de SoftLove.
- **B.** Experiencia del estudiante: conversación por voz con SoftBot, con respaldo táctil.
- **C.** Modo Dúo (afinidad de amistad entre dos estudiantes que lo eligen).
- **D.** Pantalla gigante SoftLove Live.
- **E.** Panel administrativo sencillo, con autenticación.

Todas comparten la misma identidad visual.

---

## 6. LANDING PAGE

### 6.1 Hero
- Logotipo SoftLove.
- SoftBot en tamaño protagonista.
- Fondo con gradientes y elementos animados.
- Título, descripción breve y botón de llamada a la acción.
- Navegación sencilla.

Textos sugeridos:

- "¿Listo para descubrir tus conexiones?"
- "Habla con SoftBot, descubre tus afinidades y vive una experiencia diferente con tu grupo."
- Botón: "Descubrir SoftLove".

### 6.2 Secciones
- ¿Qué es SoftLove?
- ¿Cómo funciona? (escanea, conversa con SoftBot, mira las afinidades del grupo).
- Conoce a SoftBot.
- Modo Dúo.
- Privacidad y seguridad para colegios: una sección breve y clara dirigida a autoridades y padres.
- Invitación a participar.
- Footer.

La landing debe ser visual, no excesivamente textual.

---

## 7. EVENTOS, CÓDIGOS QR Y ACCESO

### 7.1 Creación de eventos
El administrador crea eventos con los siguientes campos:

- Colegio.
- Nombre del evento.
- Descripción.
- Fecha.
- Estado (`draft`, `active`, `paused`, `finished`).
- Código único.
- Configuración:
  - Intentos máximos (por defecto 5).
  - Tiempo de espera (por defecto 15 minutos).
  - Umbral mínimo de respuestas para estadísticas (por defecto 8, nunca menor a 5).
  - Modo Dúo activado o desactivado.
  - Voz con IA activada o desactivada.

Ejemplo: Unidad Educativa Demo — Día de la Amistad — `SL2026A01`.

Los códigos deben ser no secuenciales y difíciles de adivinar.

### 7.2 Generación del QR
- El QR apunta a `{PUBLIC_BASE_URL}/e/{CODIGO_EVENTO}`.
- Generación automática, visualización, descarga (PNG/SVG), visualización en SoftLove Live y regeneración (que invalida el código anterior).
- Verificar que el evento exista y esté activo.
- El QR debe ser **realmente escaneable**. No usar imágenes decorativas.

**Desarrollo local:** `PUBLIC_BASE_URL` es configurable. El micrófono (`getUserMedia`) **solo funciona en contextos seguros (HTTPS o localhost)**, así que para probar desde teléfonos se debe usar un túnel HTTPS (por ejemplo, Cloudflare Tunnel o ngrok). Documentarlo en el README.

### 7.3 Acceso de estudiantes
- Escanear el QR y entrar directamente, sin registro, correo, teléfono ni nombre.
- Se crea una sesión anónima con un token aleatorio guardado en el dispositivo y validado por el backend.
- Antes de participar, mostrar una pantalla clara con:
  - Qué es la actividad.
  - Que es voluntaria.
  - Que se usa el micrófono solo mientras el estudiante mantiene presionado el botón.
  - Que el audio no se guarda.
  - Qué datos se guardan y por cuánto tiempo.
- El estudiante debe aceptar para continuar. Si no acepta, no participa y no se guarda nada.

### 7.4 Límite de intentos
- Cada dispositivo puede completar hasta **5 conversaciones** por evento. Al llegar al límite debe esperar **15 minutos** para volver a participar. Ambos valores son configurables por evento.
- Solo cuentan las conversaciones completadas, no las abandonadas.
- Durante la espera, SoftBot muestra un mensaje amable con cuenta regresiva (por ejemplo, "¡Tómate un respiro! Vuelve en 12:30").
- **La validación se hace en el backend**, no solo en el frontend.
- Cada intento genera un resultado personal en el celular, pero **para las estadísticas de Live solo cuenta la última conversación completada de cada dispositivo**.
- El contador de participantes cuenta **dispositivos únicos**, no intentos.
- **Limitación conocida (documentar):** con modo incógnito o borrando datos se puede entrar como un dispositivo nuevo. Se acepta para el prototipo porque blindarlo exigiría pedir datos personales.

---

## 8. EXPERIENCIA DEL ESTUDIANTE — CONVERSACIÓN CON SOFTBOT

Es la experiencia más importante del producto. Diseño Mobile First.

### 8.1 Bienvenida
SoftBot animado (estado Waving), mensaje hablado, identidad SoftLove, botón para comenzar y transición visual.

### 8.2 Modalidad: voz como forma principal, botones como respaldo
- El estudiante **habla con SoftBot** manteniendo presionado un botón grande de micrófono (push-to-talk). El micrófono **nunca** queda abierto de forma continua.
- SoftBot responde **en voz alta** y con texto en pantalla (subtítulos).
- En cada pregunta hay **siempre** un respaldo táctil: tarjetas con las opciones, visibles al tocar "Prefiero elegir" o mostradas automáticamente si la voz falla.
- El respaldo es obligatorio por:
  - Ruido del evento.
  - Navegadores sin reconocimiento de voz.
  - Permisos de micrófono denegados.
  - Accesibilidad (estudiantes que no pueden o no quieren hablar).

### 8.3 Contenido de la conversación
Entre 8 y 12 preguntas de demostración, formuladas por SoftBot de forma conversacional. Categorías:

- Música.
- Películas y series.
- Actividades favoritas.
- Pasatiempos.
- Personalidad.
- Entretenimiento.
- Gustos generales.

Cada pregunta tiene **opciones canónicas** en la base de datos. Ejemplos:

- **¿Qué plan prefieres?** Una tarde de películas / Una aventura al aire libre / Salir con amigos / Quedarme en casa.
- **¿Qué música te gusta más?** Pop / Rock / Reguetón / Electrónica / Otra.
- **¿Cómo te describes?** Aventurero / Tranquilo / Creativo / Sociable.

Ninguna pregunta puede tratar sobre atracción, pareja, apariencia física, religión, política, salud, familia, dirección, colegio de procedencia ni ningún dato que identifique al estudiante.

### 8.4 Cómo evalúa SoftBot las respuestas (pipeline de IA)
1. **Captura:** audio mientras se mantiene el botón (máximo aproximado de 15 segundos por turno).
2. **Voz a texto (STT):** detrás de una interfaz intercambiable. Opciones a evaluar en Fase 0:
   - Web Speech API (`SpeechRecognition`): gratis, pero con soporte desigual entre navegadores y procesamiento del audio en servidores del proveedor del navegador.
   - Un servicio STT en el backend.
3. **Interpretación con IA (en el backend):** el texto se envía a un modelo de lenguaje con salida estructurada (JSON validado con Pydantic) que devuelve:
   - `option_id`: la opción canónica que mejor corresponde.
   - `confidence`.
   - `softbot_reply`: comentario breve y amable de SoftBot.
4. **Si la confianza es baja** o la respuesta no corresponde, SoftBot repregunta una vez y luego muestra las opciones táctiles.
5. **Se guarda solo el `option_id`** elegido. **El audio nunca se guarda y la transcripción se descarta** después de interpretarla. No se registra en logs.
6. **Voz de SoftBot (TTS):** `speechSynthesis` del navegador en español, detrás de una interfaz que permita cambiar a un servicio TTS externo más adelante.

**Reglas del modelo de IA (system prompt con guardarraíles):**
- Solo habla de la actividad.
- No pide ni retiene datos personales. Si el estudiante dice su nombre, teléfono o algo sensible, no lo usa y redirige con amabilidad.
- No hace comentarios románticos, de apariencia ni de temas inapropiados.
- Si detecta contenido inapropiado o señales de riesgo, responde con un mensaje neutro y seguro y sugiere hablar con un adulto de confianza del colegio.
- Respuestas cortas (1–2 frases).

**Arquitectura:**
- La clave de la API de IA vive **solo en el backend** (variable de entorno).
- Crear una capa `ai_provider` con interfaz común y una implementación `mock` (reglas y palabras clave) que permita demostrar todo sin conexión ni costo.
- La implementación real se activa por configuración.
- Límite de peticiones por sesión y tiempo de espera, con manejo de errores que haga caer automáticamente al respaldo táctil.

### 8.5 Comportamiento de la voz
- Español, voz disponible en el navegador.
- Botones para activar o desactivar la voz y para repetir el último mensaje.
- Cola de mensajes: nunca dos mensajes simultáneos ni interrupciones.
- En iOS la voz solo se habilita después de un gesto del usuario: el botón "Comenzar" debe desbloquearla.
- Si no hay voz en español disponible, mostrar solo subtítulos sin romper el flujo.

### 8.6 Diseño de la conversación
- Una pregunta por pantalla, SoftBot protagonista con su estado visual sincronizado (Listening / Thinking / Talking).
- Indicador de progreso, opción de volver a la pregunta anterior y transiciones entre preguntas.
- Feedback visual del micrófono: nivel de audio y estado "escuchando".
- Nada de formularios largos.

### 8.7 Resultados personales
- Al terminar, SoftBot presenta el perfil de afinidades **de la sesión** del estudiante (por ejemplo, "Explorador creativo con alma musical"), generado a partir de sus opciones.
- Solo lo ve ese estudiante en su dispositivo.
- Desde aquí puede:
  - Ver las afinidades del grupo (si se alcanzó el umbral).
  - Iniciar el Modo Dúo.
  - Volver a jugar (respetando el límite de intentos).

---

## 9. MODO DÚO — AFINIDAD DE AMISTAD ENTRE DOS ESTUDIANTES

Es la forma en que SoftBot "hace la compatibilidad con la otra persona", **siempre por decisión de ambos**.

### 9.1 Flujo
1. El estudiante A termina su conversación y toca "Compararme con un amigo".
2. Se genera un **código de dúo** de 6 caracteres que expira en 10 minutos y es de un solo uso.
3. A le muestra o dicta el código a B, que está a su lado.
4. B ingresa el código después de terminar su propia conversación.
5. **Ambos confirman** en su pantalla que quieren compararse. Cualquiera puede cancelar.
6. SoftBot anuncia el resultado en ambos dispositivos:
   - Porcentaje de afinidad de amistad.
   - Intereses en común.
   - Una o dos diferencias presentadas como algo positivo.
   - Una sugerencia de actividad para hacer juntos.

### 9.2 Cálculo
- La afinidad se calcula de forma **determinística** sobre las opciones estructuradas: coincidencias ponderadas por categoría. No la decide el modelo de IA, para que sea consistente y explicable.
- La IA (o el modo mock) solo redacta el mensaje de SoftBot sobre el resultado ya calculado.

### 9.3 Reglas de privacidad del dúo
- Solo esos dos dispositivos ven el resultado. **Nunca aparece en la pantalla gigante** ni en el panel admin de forma individual.
- No se muestran las respuestas individuales del otro, solo los puntos en común.
- El sistema **nunca sugiere ni busca** a otra persona. No hay lista de participantes ni emparejamiento automático.
- Lenguaje 100 % de amistad ("afinidad de amistad", "tienen en común"). Prohibido "pareja", "match romántico" o "química".
- El resultado del dúo se borra junto con los datos del evento.
- Límite: máximo 3 dúos por dispositivo y evento (configurable).

---

## 10. SOFTLOVE LIVE — PANTALLA GIGANTE

Interfaz para proyectores, televisores y pantallas LED. Optimizada para 1920x1080, 1366x768 y 2560x1440. Composición propia, sin scroll, sin parecer una web ampliada.

### 10.1 Pantalla inicial
- Logotipo.
- SoftBot grande.
- Animaciones.
- Bienvenida.
- Colegio y evento.
- **QR grande y escaneable.**
- Instrucciones ("Escanea el código QR, habla con SoftBot y descubre las afinidades del grupo").

### 10.2 Participación en vivo (WebSockets)
- Contador de participantes (dispositivos únicos).
- Notificaciones generales y anónimas (por ejemplo, "¡Alguien acaba de terminar su conversación!"), sin identificar a nadie.
- Pregunta activa y resultados grupales animados.
- SoftBot reacciona (por ejemplo, Excited al superar ciertos hitos de participación).

### 10.3 Resultados grupales
- Gráficos atractivos con porcentajes calculados de **respuestas reales** (última conversación completada por dispositivo).
- **Umbral mínimo:** no mostrar resultados de una pregunta hasta tener al menos N respuestas (por defecto 8, configurable, nunca menor a 5). Antes del umbral, mostrar "Esperando más participantes…" con animación.
- Nunca mostrar resultados de dúos ni respuestas individuales.
- **Modo demo:** los datos simulados deben estar claramente identificados en pantalla (insignia "DATOS DE DEMOSTRACIÓN") y separados en la base de datos con un flag.

### 10.4 Control de presentación
Desde el panel admin:

- Iniciar, pausar, reanudar y finalizar el evento.
- Activar preguntas.
- Cambiar de pantalla.
- Activar o desactivar el modo demo.
- Reiniciar la demostración.

La pantalla Live se abre con un enlace de visualización protegido por token, para que nadie más pueda manipularla.

---

## 11. PANEL ADMINISTRATIVO

Sencillo, visual y funcional. **Requiere autenticación:** login con usuario y contraseña (hash bcrypt/argon2), JWT de corta duración y un admin creado por seed.

Funciones:

- Crear colegios y eventos de demostración.
- Consultar eventos.
- Generar, descargar y regenerar QR.
- Configurar intentos, tiempo de espera, umbral, Modo Dúo y voz con IA.
- Ver participantes activos (solo conteo) y estadísticas agregadas (con el umbral aplicado).
- Controlar SoftLove Live.
- **Eliminar todos los datos de un evento** con un botón y confirmación.

Incluir datos de demostración. No construir un sistema empresarial complejo.

---

## 12. ARQUITECTURA TECNOLÓGICA

### Frontend
- React + TypeScript + Vite.
- Tailwind CSS.
- Framer Motion.
- React Router.
- Fetch o Axios.
- Recharts.
- Lucide React (iconos).
- Librería del personaje según la decisión de la sección 4.2.

### Backend
- Python 3.12.
- FastAPI.
- Pydantic.
- SQLAlchemy.
- Alembic.
- PostgreSQL.
- WebSockets.
- Librería de QR (por ejemplo, `qrcode`/`segno`).
- Capa `ai_provider` y `stt_provider` intercambiables con implementación mock.

### Comunicación
- **REST** para operaciones normales y para el turno de conversación (enviar respuesta y recibir interpretación).
- **WebSockets** para:
  - Participantes conectados.
  - Pregunta activa.
  - Cambios de estado del evento.
  - Estadísticas agregadas.
  - Sincronización de la pantalla gigante.

### Base de datos (entidades iniciales)
- `schools`
- `events` (incluye configuración)
- `administrators`
- `participants` (token anónimo hasheado, sin IP ni user-agent)
- `participation_attempts` (intentos completados y control de espera)
- `activities`
- `questions`
- `options`
- `responses` (solo `option_id`, `attempt_id`, `is_demo`; **sin audio ni transcripción**)
- `duo_sessions` (código, participantes, estado, expiración, resultado)
- `event_results` (agregados)

Definir claves primarias, foráneas, índices y relaciones. **No almacenar datos personales innecesarios.**

### Estructura de carpetas (monorepositorio)

```
softlove/
  frontend/
    src/
      assets/
      components/
        softbot/
        voice/
        ui/
      features/
        landing/
        participant/
        duo/
        live/
        admin/
      layouts/
      hooks/
      services/
      context/
      styles/
  backend/
    app/
      api/
      core/
      models/
      schemas/
      services/
        ai/
        stt/
        compatibility/
        attempts/
      websockets/
      utils/
    alembic/
    tests/
    requirements.txt
    main.py
  docs/
  docker-compose.yml
  .env.example
  README.md
```

Puedes mejorar esta estructura justificando los cambios.

---

## 13. DISEÑO RESPONSIVE

Obligatorio. Debe funcionar en Android, iPhone, tablets, laptops, monitores y pantallas gigantes. Enfoque Mobile First.

- **Móvil:**
  - Botón de micrófono grande y fácil de mantener presionado.
  - Tipografía legible y tarjetas adaptables.
  - Animaciones ligeras.
  - Respetar `prefers-reduced-motion`.
- **Escritorio:** mejor aprovechamiento del espacio y animaciones completas.
- **Pantalla gigante:**
  - Tipografía grande.
  - Elementos visibles a distancia.
  - QR grande.
  - Contraste alto.
  - Sin scroll.

---

## 14. SEGURIDAD Y PRIVACIDAD

El público incluye menores de edad. Reglas:

- No solicitar datos personales (nombre, correo, teléfono, curso).
- **Audio:** se procesa solo mientras se mantiene el botón y **nunca se almacena**. Las transcripciones se descartan tras la interpretación y no se escriben en logs.
- No publicar información individual ni preferencias privadas.
- No permitir mensajería entre estudiantes.
- No crear rankings de popularidad.
- Compatibilidad entre dos personas solo mediante Modo Dúo, con consentimiento de ambos.
- Identificadores aleatorios; no guardar IP ni user-agent.
- Sesiones de duración limitada (expiran al finalizar el evento o a las pocas horas).
- Validar la pertenencia de cada participante al evento.
- Impedir que un participante consulte respuestas de otro.
- Aplicar umbrales mínimos para estadísticas.
- Mecanismo de eliminación de datos por evento, más eliminación automática a los 30 días (configurable).
- No usar información de menores para publicidad ni perfiles comerciales.
- Rate limiting en endpoints públicos y en llamadas a la IA.
- Guardarraíles del modelo de IA (sección 8.4).

**Marco legal:** considerar la Ley Orgánica de Protección de Datos Personales del Ecuador y las disposiciones relativas a menores. El colegio organizador es responsable de gestionar el consentimiento de los representantes legales antes del evento. Incluir en `docs/` una plantilla de aviso de privacidad y de consentimiento para el colegio, marcada como **borrador a revisar por un profesional legal**.

---

## 15. REQUISITOS DE CALIDAD

**No acepto:**

- Interfaces genéricas.
- Botones decorativos sin funcionalidad.
- QR que no puedan escanearse.
- Datos simulados presentados como reales.
- Código duplicado innecesariamente.
- Componentes excesivamente grandes.
- Diseños que se rompan en móviles.
- Errores de consola.
- Información personal expuesta.
- Animaciones que afecten la usabilidad.
- Claves de API en el frontend.
- Emojis.

**Sí requiero:**

- Componentes reutilizables y código limpio.
- Tipado TypeScript estricto y separación de responsabilidades.
- Manejo de errores, estados de carga, estados vacíos y validaciones.
- Documentación, variables de entorno (`.env.example`) y README con instrucciones.
- Datos de prueba.
- Pruebas funcionales esenciales:
  - Backend: pytest.
  - Frontend: Vitest + Testing Library.

---

## 16. ALCANCE DEL PROTOTIPO

No construir todavía una plataforma comercial de producción. El objetivo es una demostración convincente y funcional.

**Se permite:**

- Datos de prueba.
- Colegios ficticios.
- Eventos de demostración.
- Participantes simulados.
- Proveedor de IA en modo mock.
- Administración básica.

**Debe funcionar de verdad:**

- Navegación y botones con acción.
- QR escaneable.
- Conversación por voz con SoftBot y respaldo táctil.
- Guardado de respuestas.
- Límite de intentos.
- Modo Dúo.
- Pantalla gigante actualizándose en tiempo real.
- SoftBot hablando.

La experiencia debe poder demostrarse de principio a fin. Todo modo de simulación debe estar claramente identificado.

---

## 17. METODOLOGÍA DE TRABAJO Y PUNTOS DE CONTROL

**OBLIGATORIA.** No desarrolles todo de una sola vez.

**Antes de cada fase:**

1. Analiza los requerimientos.
2. Explica qué vas a construir.
3. Lista los componentes y archivos que vas a crear o modificar.
4. Explica las decisiones técnicas.
5. Identifica riesgos.

**Después de cada fase:**

1. Ejecuta las verificaciones disponibles (build, lint, tests).
2. Comprueba la funcionalidad.
3. Revisa errores.
4. Verifica el responsive cuando corresponda.
5. Presenta los resultados.
6. Indica qué queda pendiente.
7. **Espera mi aprobación antes de avanzar.**

**Al entregar cambios de código sobre archivos existentes:** indica el lugar exacto (archivo y ubicación) y el código. No reempaques el proyecto completo.

Si necesitas una decisión importante no definida, presenta alternativas y recomienda una. No inventes funcionalidades que cambien el alcance.

---

## 18. FASES DE IMPLEMENTACIÓN

Orden pensado para tener pronto un flujo mínimo completo que funcione de principio a fin, y pulirlo después.

**FASE 0 — Análisis y arquitectura**
- Arquitectura y modelo de datos.
- Flujos de navegación y de conversación.
- Elección de proveedores STT, IA y TTS (con mock).
- Estrategia HTTPS/túnel para desarrollo.
- Riesgos.
- **Entregable:** documento de arquitectura y planificación.

**FASE 1 — Identidad visual y diseño UX/UI**
- Sistema de diseño y tokens.
- Tipografía.
- Decisión técnica de SoftBot (4.2) y diseño de sus estados.
- Propuesta visual de landing, conversación, dúo y Live.
- **Entregable:** propuesta visual y prototipo de interfaces.

**FASE 2 — Flujo mínimo completo**
- Backend base (FastAPI, base de datos, modelos, migraciones, seed).
- Crear evento, generar QR, ingreso anónimo y consentimiento.
- Cuestionario **táctil**, guardado de respuestas y límite de intentos.
- Live básico con contador y resultados agregados vía WebSocket.
- **Entregable:** demo de punta a punta, sin pulir, funcionando desde un teléfono real.

**FASE 3 — Frontend completo**
- Landing.
- Experiencia del estudiante con diseño final.
- Pantalla gigante con composición propia.
- Responsive.
- **Entregable:** frontend navegable con el diseño aprobado.

**FASE 4 — SoftBot visual y voz de salida**
- Componente SoftBot con todos sus estados y animaciones.
- TTS con cola de mensajes.
- Controles de voz y chat de preguntas frecuentes.
- **Entregable:** SoftBot funcional y hablando.

**FASE 5 — Conversación por voz con IA**
- Push-to-talk y STT.
- `ai_provider` (mock + real) con salida estructurada y guardarraíles.
- Repregunta, caída al respaldo táctil y rate limiting.
- **Entregable:** conversación por voz funcionando en Android e iPhone.

**FASE 6 — Modo Dúo**
- Códigos de dúo y doble consentimiento.
- Cálculo determinístico de afinidad.
- Resultado en ambos dispositivos.
- **Entregable:** dúo funcional entre dos teléfonos.

**FASE 7 — Live completo y panel admin**
- Autenticación admin.
- Controles de presentación.
- Configuración del evento.
- Modo demo identificado.
- Eliminación de datos.
- Animaciones en vivo.
- **Entregable:** demostración sincronizada y controlable.

**FASE 8 — Pruebas y presentación**
- Pruebas funcionales, responsive, de navegación, de QR, de voz en dispositivos reales, de sincronización y de dúo.
- Revisión de privacidad.
- Corrección de errores.
- Documentación final.
- **Entregable:** prototipo listo para presentar.

---

## 19. DOCUMENTACIÓN FINAL

Al terminar, entregar:

1. Documento de arquitectura.
2. Estructura definitiva del proyecto.
3. Inventario de dependencias.
4. Instrucciones de instalación.
5. Configuración de variables de entorno (incluidas `PUBLIC_BASE_URL`, base de datos, JWT, proveedor de IA/STT y modo mock).
6. Cómo ejecutar en local y cómo exponer con un túnel HTTPS para probar en teléfonos.
7. Cómo cargar los datos de demostración.
8. Guion paso a paso para la presentación ante un colegio.
9. Resumen de medidas de privacidad y limitaciones conocidas (incluida la de modo incógnito).
10. Borradores de aviso de privacidad y consentimiento para el colegio (a revisar por un profesional legal).
11. Pendientes y recomendaciones para una versión de producción.
