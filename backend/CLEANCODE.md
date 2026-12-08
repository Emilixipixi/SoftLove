# Clean Code — Reglas y guía de estilo del backend de SoftLove

Reglas obligatorias de calidad de código, arquitectura y seguridad para `backend/`.
Adaptado del CLEANCODE del backend de CMC a la estructura y las reglas de SoftLove. Ante una duda de alcance o privacidad, manda `SoftLove_Prompt_Maestro_v2.md`.

---

## 1. Stack y contexto

- **Lenguaje:** Python 3.12 con tipado completo (`mypy --strict` con el plugin de Pydantic).
- **Framework:** FastAPI con WebSockets para la pantalla Live.
- **Validación y esquemas:** Pydantic v2 y `pydantic-settings` para la configuración.
- **Persistencia:** SQLAlchemy 2 asíncrono (`asyncpg`) sobre PostgreSQL, con migraciones de Alembic.
- **Seguridad:** contraseñas con Argon2 (`argon2-cffi`), JWT corto para el panel admin y límite de peticiones (`slowapi`).
- **IA, STT y TTS:** detrás de interfaces intercambiables, siempre con implementación mock.
- **Calidad:** `ruff` (lint y formato, línea de 100), `mypy` y `pytest` con `pytest-asyncio`.
- **Documentación OpenAPI:** `/docs`. El frontend genera sus tipos desde `openapi.json` (`python -m app.openapi_export` y luego `npm run gen:api` en el frontend).
- **Consumidor:** frontend React 19 de SoftLove en `http://localhost:5173`.

---

## 2. Estructura de carpetas y capas

SoftLove usa una arquitectura por capas simple, no hexagonal: es un prototipo y no se agregan puertos ni adaptadores que no se necesiten (ver sección 9).

```text
app/
├── main.py            # Arranque: CORS, cabeceras, errores, logging, routers y tareas de fondo
├── core/              # Infraestructura transversal
│   ├── config.py      # Settings desde .env (pydantic-settings), con validación
│   ├── db.py          # Motor y sesiones asíncronas de SQLAlchemy
│   ├── auth.py        # Login del panel y JWT del administrador
│   ├── security.py    # Tokens aleatorios, hashes y contraseñas
│   ├── errors.py      # AppError y formato único de error
│   ├── logging.py     # Logging sin contenido sensible
│   └── ratelimit.py   # Límite de peticiones
├── api/               # Routers HTTP y WebSocket por área (public, participant, duo, screen_duo, live, voice, admin)
├── schemas/           # Modelos Pydantic de entrada y salida
├── models/            # Modelos SQLAlchemy y enums (models/enums.py)
├── services/          # Lógica de negocio por dominio
│   ├── ai/            # Proveedores de IA (OpenAI, Anthropic, mock), presupuesto y filtros de seguridad
│   ├── stt/ y tts/    # Reconocimiento y síntesis de voz (proveedores intercambiables)
│   ├── attempts/      # Cuestionario del participante
│   ├── profile/       # Perfil de afinidades
│   ├── duo/           # Modo Dúo en celulares
│   ├── screen_duo/    # Dúo en pantalla: preguntas, juez, zodiaco, modos
│   ├── compatibility/ # Cálculo de afinidad
│   ├── stats/ y live/ # Agregados y pantalla Live
│   ├── admin/         # Panel de la institución
│   └── qr/            # Códigos QR
└── seed/              # Datos de demostración (python -m app.seed)
alembic/               # Migraciones
tests/                 # Pruebas con pytest
```

**Responsabilidad de cada capa:**
- `api/`: solo recibe la petición validada, llama al servicio y devuelve el esquema de respuesta con su código HTTP. No contiene consultas SQL ni reglas de negocio.
- `services/`: contiene la lógica. Recibe la sesión de base de datos (`AsyncSession`) y datos ya validados; devuelve modelos o dataclasses.
- `schemas/`: define lo que entra y sale de la API. Los modelos SQLAlchemy nunca se devuelven directamente.
- `models/`: solo tablas, relaciones y enums, sin lógica de negocio.

**Regla de dependencia:** `api` -> `services` -> `models` / `core`. Los servicios no importan routers, `Request`, `Response` ni `WebSocket` de FastAPI. Los proveedores externos (IA, STT, TTS) se usan solo a través de su `Protocol` y de su función `get_*_provider()`.

---

## 3. Tamaño y modularización

- **Límite de archivo:** máximo de 150 líneas de código como regla general; hasta 250 si el módulo lo justifica (un servicio con varios pasos de un mismo flujo). Pasado ese límite, se divide en submódulos dentro del mismo paquete (por ejemplo `services/screen_duo/` ya está dividido en `generator.py`, `judge.py`, `zodiac.py`, `modes.py` y `service.py`).
- Quedan fuera del límite los datos de demostración (`app/seed/questions.py`), las migraciones y los tests.
- **Funciones:** máximo de 30 a 40 líneas. Si una función hace varias cosas, se divide en funciones privadas (`_nombre`) con nombres claros.
- **Una función = una intención:** `create_attempt`, `submit_answer`, `judge_pair`. Nada de funciones "utilitarias" que hacen de todo.
- **Routers delgados:** los endpoints solo reciben el esquema validado y las dependencias (`Depends`), llaman al servicio y devuelven la respuesta.
- Los archivos existentes que ya pasan el límite se dividen cuando se los modifique, no en una reestructuración masiva.

---

## 4. Tipado estricto y validación

- **Tipado completo:** toda función lleva anotaciones de tipos. Se evita `Any`; cuando es inevitable (JSON externo), se valida de inmediato con un modelo Pydantic.
- **Validación en el perímetro:** todo `POST`, `PUT` o `PATCH` recibe un modelo Pydantic con restricciones (`Field(min_length=..., max_length=...)`, `pattern`, `ge`, `le`, `Literal`). Los modelos de entrada nuevos usan `model_config = ConfigDict(extra="forbid")` para rechazar campos no esperados.
- **Respuestas tipadas:** cada endpoint declara su `response_model`, para que el OpenAPI y los tipos del frontend queden al día.
- **Salidas de la IA:** toda respuesta de un modelo de IA se valida con Pydantic y se filtra con `services/ai/safety.py` antes de usarse. Si falla, se usa el respaldo (banco de preguntas o juez por palabras), nunca se devuelve texto sin validar.
- **Enums centralizados:** los enums viven en `app/models/enums.py` (`EventStatus`, `LiveScreen`, `QuestionCategory`, `AttemptStatus`, `DuoStatus`, etc.) como `StrEnum`. Sus valores deben coincidir con los que usa el frontend, que los recibe desde el OpenAPI.

---

## 5. Seguridad, autenticación y privacidad

- **Rutas públicas y privadas:** las rutas del participante, el Dúo y la pantalla Live son públicas pero protegidas por token del evento o de la sesión. Las rutas del panel exigen la dependencia `current_admin`.
- **Contraseñas:** hash con Argon2 (`hash_password` y `verify_password` en `core/security.py`). Nunca se comparan en texto plano ni se registran en logs.
- **Tokens:**
  - JWT del administrador de corta duración.
  - Los tokens de participante, de la pantalla Live y del Dúo se generan con `secrets` y se guardan solo como hash (`hash_token`).
  - Los tokens nunca viajan en la query string de peticiones normales ni se escriben en logs.
- **Límite de peticiones:** los endpoints de login, voz e IA tienen límite (`slowapi`) para evitar abusos y costos.
- **Claves de API:** viven solo en el `.env` del backend y se documentan en `.env.example`. Nunca se envían al frontend.
- **Privacidad (reglas propias de SoftLove):**
  - No se guardan datos personales: nombre, correo, teléfono, curso, IP ni user-agent.
  - El audio nunca se guarda. La transcripción se procesa en memoria y se descarta después de interpretarla.
  - Los nombres o apodos del Dúo en pantalla nunca llegan al servidor del juego.
  - Las estadísticas solo se devuelven agregadas y con el umbral mínimo del evento (por defecto 8, nunca menor a 5).
  - Nada de rankings, mensajería entre estudiantes ni resultados individuales en Live.
  - El sistema nunca sugiere ni empareja personas: la comparación solo existe con el consentimiento de ambos.
  - Los datos de demostración se marcan como demo en la base de datos.
  - La purga automática (`services/retention.py`) borra los eventos terminados después de `retention_days`.

---

## 6. Trazabilidad sin datos personales

- SoftLove no tiene una bitácora de auditoría por usuario: guardar quién hizo qué iría contra la regla de no guardar datos personales de los estudiantes.
- Las acciones del panel admin que cambian un evento (crear, activar, pausar, terminar, cambiar la pantalla Live) se registran en el log del servidor con nivel `INFO`, indicando la acción y el id del evento, nunca respuestas ni tokens.
- Los costos de IA se registran por evento en el presupuesto (`services/ai/budget.py`), sin guardar los textos enviados.

---

## 7. Manejo de errores y logging

- **Errores de dominio:** se lanza `AppError(status_code, code, message)` de `core/errors.py`. El manejador global los convierte al formato único `{"error": {"code", "message", "details"}}`. Los `code` son estables y en `UPPER_SNAKE_CASE` (`EVENT_NOT_FOUND`, `DUO_DISABLED`) porque el frontend los usa.
- **Mensajes:** los `message` van en español, claros para el usuario y sin detalles internos (sin trazas, SQL ni nombres de proveedores).
- **Proveedores externos:** un fallo de la IA, STT o TTS nunca rompe el flujo: se registra el motivo (código HTTP o estado del proveedor, nunca el texto) y se usa el respaldo.
- **Logging limpio:**
  - Se usa `logging.getLogger(__name__)`.
  - Prohibido `print()` de depuración. Solo se permite en los scripts de consola (`app/seed`, `app/openapi_export.py`), donde es la salida esperada.
  - Nunca se registran transcripciones, respuestas de los estudiantes, nombres, tokens, claves ni contraseñas.

---

## 8. Nombres y convenciones

- **Código en inglés, textos en español:** módulos, clases, funciones, variables y carpetas en inglés técnico (`screen_duo`, `judge_pair`, `AttemptStatus`). Los mensajes para el usuario, los textos de SoftBot y los comentarios van en español.
- **Nomenclatura estándar (PEP 8):**
  - Clases: `PascalCase` (`ScreenDuoResult`, `ElevenLabsTTSProvider`).
  - Funciones, métodos y variables: `snake_case` (`prepare_set`, `zodiac_match`).
  - Constantes: `UPPER_SNAKE_CASE` (`AFFINITY_MIN`, `ZODIAC_PROMPT`).
  - Archivos y paquetes: `snake_case` (`screen_duo/service.py`, `tts/provider.py`).
  - Funciones y constantes internas de un módulo empiezan con `_`.
- **Comentarios y docstrings:** un docstring corto en cada módulo y en las funciones públicas cuyo propósito no se deduce del nombre. Comentarios de una línea solo para explicar un "por qué" no obvio (una regla de privacidad, una limitación de un proveedor, una decisión de producto). No se deja código comentado ni `TODO`s sin referencia. Los comentarios que Emilio ya escribió se conservan.
- **Prohibición de emojis:** sin emojis en código, textos de SoftBot, logs, commits ni documentación.

---

## 9. Diseño y alcance

- No se agregan capas, puertos, repositorios ni configuraciones para casos hipotéticos (YAGNI). La abstracción con `Protocol` se usa solo donde hay proveedores intercambiables reales (IA, STT y TTS).
- No se agregan funcionalidades fuera de la fase aprobada.
- No se agregan dependencias en `requirements.txt` sin una necesidad concreta.
- No se agrega manejo de errores para escenarios que no pueden ocurrir dado el flujo actual.

---

## 10. Base de datos y migraciones

- No se altera la base de datos a mano. Todo cambio de esquema pasa por Alembic:
  ```bash
  alembic revision --autogenerate -m "descripcion_del_cambio"
  alembic upgrade head
  ```
  Antes de aplicar una migración autogenerada, se revisa su contenido.
- Los datos de demostración se mantienen al día en `app/seed/` (`python -m app.seed`) y siempre van marcados como demo.
- La conexión se configura solo con variables de entorno (`DATABASE_URL` en `.env`), nunca con URLs escritas en el código.

---

## 11. Verificación y entrega

- **Verificación obligatoria antes de entregar cambios** (con el entorno virtual activado, desde `backend/`):
  ```bash
  ruff check app tests
  ruff format --check app tests
  mypy app
  pytest
  ```
  Las pruebas usan una base aparte definida en `TEST_DATABASE_URL`.
- Todo cambio de lógica viene con su prueba en `tests/`. Los proveedores externos se prueban con su mock o con respuestas simuladas, nunca llamando a servicios reales.
- Los cambios se entregan archivo por archivo, indicando el lugar exacto. No se reescribe ni se reempaqueta el proyecto completo, y no se editan los `.env` del usuario.
- Si el proyecto pasa a git, se usan commits semánticos y concisos que explican el porqué, sin emojis:
  - `feat:` nuevos endpoints o funcionalidades.
  - `fix:` corrección de errores en la API o la persistencia.
  - `refactor:` mejoras internas sin cambiar la API pública.
  - `docs:` documentación u OpenAPI.
  - `chore:` dependencias, scripts, Docker o Alembic.
