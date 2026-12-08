# SoftLove — Fase 0: Análisis, arquitectura y planificación

Estado: **aprobado por Emilio (2026-11-30), con las recomendaciones D1 a D7.**
Documento rector: `SoftLove_Prompt_Maestro_v2.md` (si algo aquí lo contradice, manda el rector).
Fecha: 2026-11-30.

---

## 0. Resumen ejecutivo

- Monorepositorio con **frontend SPA** (React + TS + Vite) y **backend** (FastAPI + PostgreSQL).
- En desarrollo todo se sirve desde **un solo origen**: Vite hace de proxy de `/api` y `/ws` hacia FastAPI, y un único túnel HTTPS (Cloudflare Tunnel) expone ese origen a los teléfonos. Así evitamos CORS, contenido mixto y dos túneles.
- **REST** para todo lo que hace el teléfono (incluido el Modo Dúo, con sondeo corto). **WebSocket** solo para la pantalla Live.
- IA, STT y TTS detrás de interfaces con implementación **mock** por defecto. El sistema completo se puede demostrar sin internet hacia proveedores y sin costo.
- Compatibilidad del dúo y perfil personal: **determinísticos** (reglas sobre `option_id`). La IA solo redacta frases de SoftBot.
- Privacidad por diseño: sin datos personales, token anónimo hasheado, sin audio ni transcripciones guardadas, umbral de estadísticas aplicado en el servidor, borrado por evento y purga automática.

---

## 1. Análisis de requerimientos

### 1.1 Actores
| Actor | Dispositivo | Autenticación |
|---|---|---|
| Estudiante | Teléfono (Android / iPhone) | Token anónimo por evento, tras aceptar el consentimiento |
| Administrador | Laptop | Usuario + contraseña (argon2), JWT corto |
| Pantalla Live | Proyector / TV | Token de visualización del evento (solo lectura) |

### 1.2 Lo que debe funcionar de verdad (rector, sección 16)
Navegación, QR escaneable, conversación por voz con respaldo táctil, guardado de respuestas, límite de intentos, Modo Dúo, Live en tiempo real y SoftBot hablando.

### 1.3 Requisitos no funcionales clave
- Mobile First, `prefers-reduced-motion`, contraste AA.
- Live sin scroll a 1366x768, 1920x1080 y 2560x1440.
- Escala objetivo del prototipo: un evento de hasta ~300 dispositivos simultáneos. Suficiente con un proceso de backend.
- Cero emojis en todo el sistema; iconos Lucide.

---

## 2. Arquitectura general

```mermaid
flowchart LR
  subgraph Telefonos
    P[SPA - experiencia estudiante]
  end
  subgraph Laptop
    A[SPA - panel admin]
    L[SPA - SoftLove Live]
  end
  T[Cloudflare Tunnel HTTPS] --> V
  P --> T
  V[Vite dev server :5173<br/>proxy /api y /ws] --> B[FastAPI :8000]
  A --> V
  L --> V
  B --> DB[(PostgreSQL)]
  B --> AI[ai_provider<br/>mock o real]
  B --> STT[stt_provider<br/>mock o servidor]
  P -. Web Speech API / speechSynthesis .-> P
```

### 2.1 Capas del backend
```
api/          -> routers FastAPI (validan entrada, llaman servicios, nunca SQL directo)
schemas/      -> modelos Pydantic de entrada/salida
services/     -> lógica de negocio (attempts, stats, compatibility, profile, ai, stt, live, events, qr)
models/       -> modelos SQLAlchemy
core/         -> config (pydantic-settings), seguridad, BD, rate limit, logging sin contenido
```

### 2.2 Ajustes a la estructura de carpetas del rector
| Cambio | Motivo |
|---|---|
| `backend/app/main.py` en lugar de `backend/main.py` | Todo el código importable dentro del paquete `app`; `uvicorn app.main:app` |
| `backend/app/services/stats/`, `live/`, `profile/`, `qr/`, `events.py` | Responsabilidades que el rector exige pero no tenían lugar |
| `backend/app/seed/` | Datos demo versionados (colegio ficticio, evento, preguntas, participantes simulados con `is_demo`) |
| `frontend/src/lib/` (cliente API y tipos generados) | Separar infraestructura de las `features/` |
| `frontend/src/lib/api/schema.d.ts` generado con `openapi-typescript` | Un solo origen de verdad para los tipos; evita duplicar modelos a mano |
| `frontend/src/services/voice/` con `tts/` y `stt/` (Fases 4 y 5) | Las interfaces intercambiables del lado cliente |
| `docs/legal/` (Fase 8) | Borradores de aviso de privacidad y consentimiento |

---

## 3. Modelo de datos

Convenciones: PK `UUID`, timestamps `timestamptz` en UTC, `ON DELETE CASCADE` desde `events` hacia todo lo que cuelga del evento (borrado por evento en una sola operación). Ninguna tabla guarda nombre, correo, teléfono, curso, IP, user-agent, audio ni transcripción.

### 3.1 Entidades

**schools**: id, name, city, is_demo, created_at.

**administrators**: id, username (unique), password_hash (argon2id), is_active, created_at, last_login_at.

**activities** (el cuestionario reutilizable): id, name, is_demo.

**questions**: id, activity_id, position (unique por actividad), category (music, movies_series, activities, hobbies, personality, entertainment, general), softbot_prompt, live_label, weight (peso para el dúo).

**options**: id, question_id, position, label, icon (nombre Lucide), keywords (para el modo mock de IA), affinity_tags (crédito parcial en el dúo), trait_tags (rasgos del perfil personal).

**events**: id, school_id, activity_id, name, description, event_date, status (draft, active, paused, finished), code (`SL` + 7 caracteres Crockford base32 aleatorios), live_token_hash, max_attempts (5), cooldown_minutes (15), stats_threshold (8, CHECK >= 5), duo_enabled, max_duos_per_device (3), voice_ai_enabled, demo_mode, active_question_id, live_screen, retention_days (30), created_at, started_at, finished_at.

**participants** (un dispositivo dentro de un evento): id, event_id, token_hash (sha256; el token en claro solo vive en el teléfono), consent_accepted_at (se crea solo al aceptar), attempts_in_cycle, cooldown_until, expires_at, is_demo.

**participation_attempts**: id, participant_id, event_id, status (in_progress, completed, abandoned), is_latest_completed (índice único parcial: uno por participante), profile_key, started_at, completed_at, is_demo.

**responses**: id, attempt_id, question_id, option_id, is_demo. Unique (attempt_id, question_id). Sin audio ni transcripción. Se agrega `question_id` a lo que pide el rector: no es dato personal y permite corregir una respuesta.

**duo_sessions**: id, event_id, code (6 caracteres sin 0/O/1/I/L, único entre dúos vigentes), host y guest (participante e intento), status (waiting, pending_confirmation, completed, cancelled, expired), confirmaciones, expires_at (10 min), result (jsonb).

**event_results** (agregados que lee Live): event_id, question_id, option_id, is_demo (PK compuesta), count, updated_at.

### 3.2 Reglas de datos
- **Demo y real nunca se mezclan**: con `demo_mode` activo, Live muestra solo `is_demo = true` y la insignia "DATOS DE DEMOSTRACIÓN"; con modo real, solo `is_demo = false`.
- **Agregados**: al completar un intento se marca `is_latest_completed` (y se desmarca el anterior) en la misma transacción; luego se recalculan los conteos con antirrebote de ~1 s.
- **Borrado**: eliminar un evento borra en cascada todos sus datos. Purga automática cada hora de eventos con `finished_at + retention_days < now()`.

---

## 4. Reglas de negocio

### 4.1 Límite de intentos (validado en backend)
1. Al iniciar un intento se bloquea la fila del participante (`SELECT ... FOR UPDATE`).
2. Si `cooldown_until > now()`: `409 COOLDOWN_ACTIVE` con `retry_after_seconds`.
3. Si `cooldown_until` ya pasó: `attempts_in_cycle = 0`, `cooldown_until = null`.
4. Un solo intento `in_progress`; iniciar otro abandona el anterior. Intentos de más de 30 min pasan a `abandoned`. Los abandonados no cuentan.
5. Al completar: `attempts_in_cycle += 1`; si llega a `max_attempts`, `cooldown_until = now() + cooldown_minutes`.

### 4.2 Estados del evento
| Estado | Ingreso | Iniciar intento | Terminar intento en curso |
|---|---|---|---|
| draft | "Este evento aún no empieza" | no | no |
| active | sí | sí | sí |
| paused | sí (con aviso) | no | sí |
| finished | "Este evento terminó" | no | no |

### 4.3 Umbral de estadísticas
Se aplica en el servidor. Bajo el umbral, el payload solo dice cuántas respuestas faltan; nunca conteos parciales. Vale para Live, el panel admin y la vista del grupo en el teléfono.

### 4.4 Perfil personal (determinístico)
Cada opción aporta `trait_tags`; los dos rasgos más fuertes forman el título (desempate por orden fijo). La IA solo redacta la frase de SoftBot.

### 4.5 Afinidad del dúo (determinística, Fase 6)
```
por cada pregunta respondida por ambos:
  match = 1.0 si misma opción
        = 0.5 si comparten algún affinity_tag
        = 0.0 en otro caso
afinidad = round(100 * sum(weight * match) / sum(weight))
```
No se exponen las respuestas del otro: solo coincidencias y el tema de las diferencias.

---

## 5. Flujos

### 5.1 Rutas del frontend
| Ruta | Pantalla |
|---|---|
| `/` | Landing |
| `/e/:code` | Validación del evento, consentimiento, bienvenida |
| `/e/:code/chat` | Conversación con SoftBot |
| `/e/:code/resultado` | Perfil personal y acciones |
| `/e/:code/grupo` | Afinidades del grupo (con umbral) |
| `/e/:code/duo` | Modo Dúo (Fase 6) |
| `/live/:eventId#k=TOKEN` | Pantalla gigante (token en el fragmento: no llega al servidor ni a logs) |
| `/admin/*` | Panel admin (Fase 7) |

### 5.2 Turno de voz (Fase 5)
SoftBot pregunta (voz + subtítulos), el estudiante mantiene presionado el micrófono (máx. 15 s), STT, el backend sanitiza el texto y llama a `ai_provider.interpret`. Si la confianza es alta, se resalta la tarjeta elegida; si no, repregunta una vez y luego muestra las tarjetas. Cualquier error o timeout (4 s) cae al respaldo táctil. El transcript se descarta y no va a logs.

### 5.3 Modo Dúo (Fase 6)
A genera un código (10 min, un uso), B lo ingresa, ambos confirman, el backend calcula y ambos teléfonos consultan el resultado cada 2 s. Cualquiera puede cancelar. Máximo 3 dúos por dispositivo y evento.

### 5.4 WebSocket de Live
Canal `/ws/live/{event_id}`. El cliente envía `{type:"auth", token}`; sin token válido en 5 s se cierra. Mensajes: `snapshot`, `participants.count`, `activity.notice`, `stats.update` (Fase 2) y `event.status`, `screen.change`, `question.active`, `demo.mode` (Fase 7). Los controles del admin van por REST y el backend difunde el cambio.

---

## 6. Proveedores STT, IA y TTS

- **STT:** Web Speech API primero (gratis; en Chrome el audio lo procesa Google y en Safari Apple, se declara en el consentimiento) y una implementación en servidor detrás de configuración para el evento real. Siempre con respaldo táctil.
- **IA:** interfaz `AIProvider` con `interpret`, `compose_profile_message` y `compose_duo_message`. Mock por defecto (palabras clave); real con un modelo pequeño (Claude Haiku) configurable por variables de entorno. Guardarraíles en el system prompt y en código.
- **TTS:** `speechSynthesis` del navegador con cola de mensajes, desbloqueo en "Comenzar" (iOS) y preferencia de voz es-EC, es-MX/es-US, es-ES. Sin voz en español: solo subtítulos.

---

## 7. Entorno de desarrollo y HTTPS

- PostgreSQL 16 en Docker; backend y frontend en local con recarga en caliente.
- Vite con proxy para `/api` y `/ws`; `allowedHosts` incluye `.trycloudflare.com`.
- Túnel: Cloudflare Quick Tunnel (`cloudflared tunnel --url http://localhost:5173`). La URL cambia en cada ejecución: se actualiza `PUBLIC_BASE_URL` y el QR se genera al vuelo.
- Para la presentación ante un colegio se evaluará un despliegue de staging en la Fase 8.

---

## 8. Decisiones aprobadas

| # | Decisión | Aprobado |
|---|---|---|
| D1 | STT | Web Speech primero + implementación en servidor lista detrás de configuración |
| D2 | IA real | Modelo pequeño (Claude Haiku), configurable; mock por defecto |
| D3 | Túnel | Cloudflare Quick Tunnel |
| D4 | Origen único | Proxy de Vite para `/api` y `/ws` (un solo túnel) |
| D5 | Sincronización del dúo | Sondeo cada 2 s por REST |
| D6 | Porcentaje del dúo | Valor real con crédito parcial y redacción siempre positiva |
| D7 | Evento en pausa | Bloquea nuevos intentos; los que están en curso pueden terminar |

---

## 9. Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Soporte desigual de Web Speech (Firefox, iOS, navegadores internos de lectores de QR) | Alto | Detección de soporte, respaldo táctil siempre visible, STT en servidor |
| Ruido del evento | Alto | Push-to-talk corto, repregunta única, caída a tarjetas |
| Audio de menores procesado por terceros | Alto | Declararlo en el consentimiento; STT en servidor con proveedor contratado; nada se guarda |
| Percepción de "app de citas" | Alto | Lenguaje de amistad, sección de privacidad, sin rankings ni emparejamiento |
| iOS: TTS requiere gesto; conflicto entre medidor de nivel y reconocimiento de voz | Medio | Desbloqueo en "Comenzar"; pruebas en iPhone real en Fase 5 |
| Latencia o caída del proveedor de IA | Medio | Timeout 4 s, mock como respaldo, tarjetas |
| Señales de riesgo sin canal de seguimiento (somos anónimos) | Medio | Mensaje seguro fijo que sugiere un adulto de confianza; documentarlo para el colegio |
| Reidentificación en grupos pequeños | Medio | Umbral en servidor (mín. 5), sin conteos parciales |
| Incógnito o borrar datos reinicia el límite | Bajo | Limitación conocida y documentada |
| WebSocket en memoria de un solo proceso | Bajo | Un worker de uvicorn; para producción, Redis pub/sub |
| Red del colegio o túnel inestable | Medio | Datos móviles, staging en Fase 8, modo demo como plan B |

---

## 10. Plan de fases

| Fase | Entregable | Verificación |
|---|---|---|
| 0 | Este documento | Aprobado |
| 1 | Sistema de diseño, tipografía, decisión de SoftBot, propuesta visual | Aprobado |
| 2 | Flujo mínimo completo (táctil) de punta a punta | build, lint, tests; prueba desde un teléfono real por túnel |
| 3 | Frontend con diseño final y responsive | build, lint, tests; revisión en 360, 768, 1366 y 1920 px |
| 4 | SoftBot animado y hablando | Estados, cola de TTS, `prefers-reduced-motion` |
| 5 | Conversación por voz con IA | Android e iPhone reales; caída a táctil |
| 6 | Modo Dúo | Dos teléfonos reales |
| 7 | Live completo y panel admin | Demo sincronizada y controlable |
| 8 | Pruebas, privacidad y documentación final | Checklist del rector, sección 19 |
