# SoftLove — Backend

API de SoftLove: el juego Dúo (dos personas, un celular o una PC) con SoftBot, el panel del
administrador, el QR del evento y la pantalla QR para el proyector.

El frontend vive en su propio repositorio:
[SoftLove-Frotend](https://github.com/Krakedev-Development/SoftLove-Frotend).

## Tecnologías

Python 3.12, FastAPI, Pydantic v2, SQLAlchemy (async) + asyncpg, Alembic, PostgreSQL 16 y
WebSockets. La IA, la voz a texto y la voz de SoftBot están detrás de interfaces intercambiables
y todas tienen un modo mock gratuito.

## Estructura

```
app/
  api/          rutas (screen_duo, admin, admin_data, live, voice, public, ...)
  core/         configuración, BD, seguridad, errores, límite de peticiones, logs
  models/       tablas
  schemas/      modelos Pydantic de entrada y salida
  services/     lógica (screen_duo, ai, tts, stt, qr, live, admin, public_url, retention, ...)
  seed/         datos de demostración
alembic/        migraciones
db/             respaldo de demostración para pruebas (softlove_demo.sql)
docker/         script que crea la base de pruebas
docs/           documento rector, arquitectura, privacidad, guion y borradores legales
tests/          pytest
docker-compose.yml   PostgreSQL 16 (puerto 5433)
```

## Instalación (Windows, PowerShell)

Requisitos: Python 3.12 o superior y Docker Desktop abierto.

```powershell
# 1. Variables de entorno: edita JWT_SECRET y SEED_ADMIN_PASSWORD
Copy-Item .env.example .env

# 2. Base de datos (PostgreSQL en Docker, puerto 5433)
docker compose up -d

# 3. Entorno de Python
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt

# 4. Tablas y datos
alembic upgrade head
python -m app.seed          # crea la universidad demo, el evento y el admin

# 5. Servidor
uvicorn app.main:app --reload --port 8000
```

Comprobación: http://127.0.0.1:8000/api/health debe responder `{"status":"ok"}`.

Si `Activate.ps1` no carga, ejecuta una vez:
`Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

## Base de datos de demostración

En lugar del paso 4 puedes cargar el respaldo `db/softlove_demo.sql`. Trae la universidad demo,
el evento **Día de la Amistad** (activo, código `SL4XTW0QS`, Modo Dúo encendido), las preguntas
y 40 participantes **simulados** (marcados `is_demo = true`). No tiene datos personales.

```powershell
docker cp db/softlove_demo.sql softlove-db:/tmp/softlove_demo.sql
docker exec softlove-db psql -U softlove -d softlove -f /tmp/softlove_demo.sql
```

Atención: el respaldo **borra las tablas de la base destino** antes de cargarse.

| Usuario de prueba | Contraseña |
|---|---|
| `admin` | `SoftLove-Demo-2026` |

Es solo para pruebas: cámbiala antes de un evento real (pon otra en `SEED_ADMIN_PASSWORD` y
ejecuta `python -m app.seed`). El enlace de la pantalla QR se genera desde el panel.

Para sacar un respaldo de tu propia base:

```powershell
docker exec softlove-db pg_dump -U softlove -d softlove --no-owner --no-privileges --clean --if-exists -f /tmp/respaldo.sql
docker cp softlove-db:/tmp/respaldo.sql respaldo.sql
```

No subas a git un respaldo con datos de un evento real.

## Variables de entorno

Todas están explicadas en `.env.example`. Las más importantes:

| Variable | Para qué |
|---|---|
| `DATABASE_URL` | Conexión a PostgreSQL (`localhost:5433` con el docker-compose) |
| `JWT_SECRET` | Firma de la sesión del admin (32 caracteres o más) |
| `SEED_ADMIN_USERNAME` / `SEED_ADMIN_PASSWORD` | Admin que crea el seed |
| `PUBLIC_BASE_URL` | Dirección del QR. `auto` detecta el túnel de cloudflared |
| `AI_PROVIDER` | `mock` (gratis), `anthropic` u `openai` |
| `TTS_PROVIDER` | Voz de SoftBot: `auto`, `windows`, `azure`, `elevenlabs`, `openai` o `none` |

Las claves de API viven solo aquí, nunca en el frontend.

El `.env` se busca dentro de esta carpeta y también en la carpeta de arriba, por si backend y
frontend comparten uno solo.

## Probar desde celulares

El QR necesita una dirección HTTPS pública. Con el frontend corriendo en el puerto 5173:

```powershell
cloudflared tunnel --url http://localhost:5173 --metrics 127.0.0.1:20241
```

Con `PUBLIC_BASE_URL=auto`, el backend detecta la dirección del túnel en unos 10 segundos y el QR
se actualiza solo. Deja esa terminal abierta: cada vez que lo vuelves a ejecutar se crea un túnel
nuevo, y si lo haces muchas veces seguidas Cloudflare responde `429` durante un rato.

## Verificaciones

```powershell
ruff check .; ruff format --check .
mypy app
pytest
```

Las pruebas usan la base `softlove_test` (la crea el docker-compose) en `TEST_DATABASE_URL`.

Si cambias un endpoint, regenera el contrato para el frontend:

```powershell
python -m app.openapi_export ../SoftLove-Frotend/openapi.json
```

## Privacidad

- No se guardan nombres, correos, teléfonos, IP ni user-agent.
- El audio nunca se guarda; la transcripción se descarta tras interpretarla.
- En el Dúo, los nombres, las respuestas y el resultado se quedan en el dispositivo de los
  jugadores.
- Solo estadísticas agregadas con umbral mínimo; nada de rankings ni mensajes entre personas.
- Detalle completo en `docs/Privacidad_y_Limitaciones.md`.

Las reglas de código del proyecto están en `CLEANCODE.md`.
