# SoftLove

Prototipo de plataforma de afinidades y amistad para eventos escolares. Los estudiantes escanean
un QR proyectado en una pantalla gigante, conversan con SoftBot desde su teléfono y la pantalla
SoftLove Live muestra en tiempo real lo que el grupo tiene en común.

> Estado: **prototipo completo (fases 0 a 8).** Landing, conversación por voz con SoftBot (con
> respaldo táctil), Modo Dúo, pantalla SoftLove Live y panel admin. Documentos rectores:
> `SoftLove_Prompt_Maestro_v2.md` y `docs/SoftLove_Fase0_Arquitectura.md`.

| Documento | Para qué |
|---|---|
| `docs/README.md` | Estado de las fases y decisiones técnicas de cada una |
| `docs/SoftLove_Fase0_Arquitectura.md` | Arquitectura, modelo de datos, flujos y riesgos |
| `docs/Guion_Presentacion.md` | Guion paso a paso para presentar ante una universidad |
| `docs/Privacidad_y_Limitaciones.md` | Medidas de privacidad, limitaciones y pendientes para producción |
| `docs/Dependencias.md` | Inventario de dependencias |
| `docs/legal/` | Borradores de aviso de privacidad y consentimiento (a revisar por un profesional legal) |

## Estructura

```
softlove/
  backend/            FastAPI + SQLAlchemy (async) + Alembic + PostgreSQL
    app/
      api/            rutas (public, participant, turns, voice, duo, admin, live + WebSocket)
      core/           configuración, BD, seguridad, errores, rate limit, logging
      models/         tablas (11 entidades)
      schemas/        modelos Pydantic de entrada y salida
      services/       lógica: attempts, stats, profile, live, qr, events, retention,
                      ai, stt, tts (voz), compatibility y duo (Modo Dúo), admin, demo
      seed/           datos de demostración (institución, evento, 10 preguntas)
    alembic/          migraciones
    tests/            pytest
  frontend/           React + TypeScript + Vite + Tailwind
    src/
      components/     ui/, softbot/ (8 estados animados) y voice/ (controles de voz)
      features/       landing/, participant/, duo/, live/, admin/
      services/voice/ voz de SoftBot (tts/) y voz a texto (stt/) intercambiables
      context/        proveedor de voz
      layouts/, hooks/, lib/ (cliente API y tipos generados), styles/
  docker/             script de la base de pruebas
  docker-compose.yml  PostgreSQL 16
  .env.example
```

## Requisitos

- Python 3.12 o superior
- Node.js 20 o superior
- Docker Desktop (o PostgreSQL 16 instalado)
- `cloudflared`, solo para probar desde teléfonos

## Instalación (Windows, PowerShell)

```powershell
# 1. Variables de entorno
Copy-Item .env.example .env        # y edita JWT_SECRET y SEED_ADMIN_PASSWORD

# 2. Base de datos
docker compose up -d

# 3. Backend
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
alembic upgrade head
python -m app.seed                 # imprime el código del evento y el enlace de Live
uvicorn app.main:app --reload --port 8000

# 4. Frontend (otra terminal)
cd frontend
npm install
npm run dev                        # http://localhost:5173
```

En macOS o Linux, cambia `Copy-Item` por `cp` y activa el entorno con `source .venv/bin/activate`.

**Guarda el enlace de Live que imprime el seed:** el token solo se muestra una vez (en la base de
datos se guarda su hash). Si lo pierdes: `python -m app.seed --live-link`.

## Rutas principales

| URL | Quién la usa |
|---|---|
| `/` | Landing |
| `/e/{CÓDIGO}` | Estudiantes (lo abre el QR) |
| `/e/{CÓDIGO}/duo` | Modo Dúo, desde el resultado personal |
| `/pantalla-duo/{CÓDIGO}` | Dúo en pantalla: dos amigos en la misma PC, 5 preguntas habladas (también desde el panel) |
| `/live/{id}#k=...` | Pantalla gigante (enlace protegido) |
| `/admin` | Panel de la institución (usuario y contraseña de `SEED_ADMIN_*` en `.env`) |

## Panel admin

Entra a `/admin` con `SEED_ADMIN_USERNAME` y `SEED_ADMIN_PASSWORD` (el seed crea ese usuario).
Desde el panel se crean instituciones y eventos, se descargan o regeneran los QR, se genera el enlace
de Live, se configura el evento (intentos, espera, umbral, Modo Dúo, voz) y se controla la
pantalla gigante en vivo: iniciar, pausar, reanudar y finalizar; elegir pantalla (bienvenida,
participación, pregunta o resumen); activar una pregunta; activar el modo demo o reiniciar la
demostración; y eliminar todos los datos del evento (pide escribir el código).

Cambia `JWT_SECRET` (32 caracteres o más) y `SEED_ADMIN_PASSWORD` antes de una demo real. El
backend avisa en la consola si siguen con los valores de ejemplo y no arranca así en producción.

## Datos de demostración

| Comando (desde `backend/`) | Qué hace |
|---|---|
| `python -m app.seed` | Crea la institución demo, el evento, las 10 preguntas, el admin y 40 participantes simulados |
| `python -m app.seed --reset` | Borra los datos demo y los crea de nuevo |
| `python -m app.seed --live-link` | Genera un enlace nuevo de Live (el anterior deja de funcionar) |
| `python -m app.seed --demo-mode on` | Live muestra los datos simulados con la insignia "DATOS DE DEMOSTRACIÓN" (también desde el panel) |
| `python -m app.seed --demo-mode off` | Live muestra solo respuestas reales (también desde el panel) |

Los datos simulados están marcados con `is_demo = true` y nunca se mezclan con los reales.

## Probar desde un teléfono (túnel HTTPS)

El micrófono del navegador solo funciona con HTTPS o en `localhost`, así que los teléfonos entran
por un túnel. Todo pasa por Vite (que reenvía `/api` y `/ws` al backend), así que basta **un túnel**.

```powershell
winget install --id Cloudflare.cloudflared      # una sola vez
cloudflared tunnel --url http://localhost:5173
```

1. Copia la URL `https://xxxx.trycloudflare.com` que imprime.
2. Ponla en `.env` como `PUBLIC_BASE_URL` y **reinicia el backend** (el QR se genera desde esa variable).
3. Abre el enlace de Live en la laptop (puede ser con `localhost`) y escanea el QR con el teléfono.

La URL del túnel rápido cambia cada vez que lo ejecutas: repite el paso 2. El QR se genera al vuelo,
no hay que regenerarlo a mano. No se usa ngrok porque su plan gratuito muestra una página de
advertencia al abrir el enlace desde el teléfono.

## Voz de SoftBot (iPhone y Android)

La voz la genera el backend y el teléfono la reproduce como un audio normal, así suena en
cualquier iPhone, también con el interruptor de silencio. Con `TTS_PROVIDER=auto` y el backend
en Windows se usan las voces en español de Windows, sin costo.

Para comprobarlo, con el backend encendido abre http://localhost:8000/api/v1/voice/status.
Debe decir `"available": true` y el nombre de la voz. Si dice `false`, Windows no tiene una voz
en español para aplicaciones de escritorio: instala el idioma Español (México o España) con la
opción de voz en Configuración > Hora e idioma > Idioma y región, y reinicia el backend.
Mientras tanto, cada teléfono usa la voz de su navegador (en iPhone puede no sonar).

## Verificaciones

```powershell
# Backend (desde backend/)
ruff check .; ruff format --check .
mypy app
pytest

# Frontend (desde frontend/)
npm run typecheck
npm run lint
npm test
npm run build
```

Si cambias un endpoint, regenera los tipos del frontend:

```powershell
cd backend;  python -m app.openapi_export ../frontend/openapi.json
cd ../frontend; npm run gen:api
```

## Problemas frecuentes en Windows

| Síntoma | Causa | Solución |
|---|---|---|
| `Activate.ps1` no se puede cargar porque la ejecución de scripts está deshabilitada | Política de ejecución de PowerShell | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` (una sola vez) |
| `Psycopg cannot use the 'ProactorEventLoop'` | La app usaba psycopg en modo asíncrono | Ya corregido: la app usa `asyncpg`. Ejecuta `pip install -r requirements-dev.txt` |
| `WinError 64` o `connection was closed in the middle of operation` | Otro PostgreSQL instalado en Windows ocupa el puerto 5432 | El de SoftLove usa el **5433** (`docker-compose.yml`). En tu `.env`, `DATABASE_URL` y `TEST_DATABASE_URL` deben decir `localhost:5433` |
| Live se queda en "Conectando…" o la página muestra un error 500 en `/api` | El backend no está corriendo, o Vite lo busca en `localhost` (IPv6) | Levanta `uvicorn`. En tu `.env`: `BACKEND_URL=http://127.0.0.1:8000` y reinicia `npm run dev` |
| `cloudflared` no se reconoce después de instalarlo | La terminal tiene la ruta vieja | Cierra VS Code por completo y vuelve a abrirlo |
| El QR no abre en el teléfono | `PUBLIC_BASE_URL` sigue en `localhost` | Pon la URL del túnel en `.env` y reinicia el backend |

Para verificar que el backend responde: `http://127.0.0.1:8000/api/health` debe mostrar `{"status":"ok"}`.

Si tu `.env` lo copiaste antes de estas correcciones, compáralo con `.env.example`.

## Privacidad (resumen)

- Sin nombre, correo, teléfono, curso, IP ni user-agent en la base de datos.
- El participante solo se crea si acepta el consentimiento; el token se guarda como hash.
- Estadísticas solo agregadas y con umbral (por defecto 8, nunca menos de 5); bajo el umbral no se
  envía ningún conteo.
- Para Live cuenta solo la última conversación completada de cada dispositivo.
- El token de Live viaja en el fragmento de la URL (`#k=...`), no llega a los logs, y se quita de la
  barra de direcciones al abrir la pantalla.
- Fuentes tipográficas autoalojadas: los teléfonos no hacen peticiones a Google Fonts.
- Voz: el audio nunca se guarda. La transcripción se usa en memoria para elegir una opción y se
  descarta; no va a la base de datos ni a los logs. Solo se guarda la opción elegida.
- Purga automática de eventos terminados a los 30 días (configurable).
- Modo Dúo solo con código compartido en persona y aceptación de ambos; el resultado no aparece en
  Live ni en el panel. Detalle completo en `docs/Privacidad_y_Limitaciones.md`.

## Limitaciones conocidas

- Abrir la página en modo incógnito o borrar los datos del navegador hace que el teléfono cuente
  como un dispositivo nuevo (y reinicia su límite de intentos). Se acepta en el prototipo porque
  evitarlo exigiría pedir datos personales.
- El WebSocket de Live vive en memoria de un solo proceso: usa un solo worker de uvicorn.
- El límite de peticiones también vive en memoria y se reinicia con el backend.
- Con `VITE_STT_MODE=browser`, el reconocimiento de voz lo hace el servicio del navegador (Google en
  Chrome, Apple en Safari), no SoftLove. Firefox no lo tiene: ahí se usan las tarjetas o el modo `server`.
- El micrófono solo funciona con HTTPS (el túnel) o en `localhost`.
- Con `STT_PROVIDER=mock`, el modo `server` no transcribe nada y el teléfono pasa a las tarjetas.
