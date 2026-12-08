# Inventario de dependencias

## Backend (Python 3.12) — `backend/requirements.txt`

| Paquete | Para qué |
|---|---|
| fastapi[standard] | API REST y WebSocket |
| sqlalchemy[asyncio] | ORM y consultas |
| asyncpg | Driver asíncrono de PostgreSQL de la aplicación (funciona en Windows) |
| psycopg[binary] | Driver síncrono que usa Alembic |
| alembic | Migraciones |
| pydantic, pydantic-settings | Validación y configuración por `.env` |
| argon2-cffi | Hash de contraseñas del admin |
| pyjwt | Sesiones del panel (JWT HS256) |
| segno | Códigos QR escaneables (SVG y PNG) |
| slowapi | Límite de peticiones |
| httpx | Llamadas a Claude, Whisper y OpenAI TTS |
| python-multipart | Subida del audio de un turno (modo `server`) |

Desarrollo (`requirements-dev.txt`): pytest, pytest-asyncio, ruff, mypy.

## Frontend — `frontend/package.json`

| Paquete | Para qué |
|---|---|
| react, react-dom | Interfaz |
| react-router-dom | Rutas |
| framer-motion | Animaciones de SoftBot y transiciones |
| lucide-react | Iconos (sin emojis) |
| three | SoftBot en 3D en pantallas grandes (Dúo en pantalla y Live). Se carga aparte: los celulares no lo descargan |
| @fontsource-variable/outfit, nunito | Tipografías autoalojadas (sin llamadas a Google Fonts) |

Desarrollo: vite, @vitejs/plugin-react, typescript 5.9, tailwindcss + @tailwindcss/vite, eslint +
typescript-eslint + react-hooks + react-refresh, vitest + jsdom + Testing Library,
openapi-typescript (tipos generados desde el backend).

## Decisiones respecto al documento rector

- **Recharts no se usa:** los gráficos son barras y anillos simples hechos con CSS/SVG. Pesa menos
  en teléfonos y en la pantalla gigante, y se ve igual en todos los tamaños.
- **SoftBot es SVG por capas + Framer Motion** (opción B de la sección 4.2), aprobado en la Fase 1.
- **asyncpg** en lugar de psycopg para la aplicación: psycopg asíncrono no funciona con el bucle
  de eventos por defecto de Windows.
- **typescript ~5.9:** TypeScript 7 todavía no es compatible con typescript-eslint.

## Servicios externos opcionales (desactivados por defecto)

| Variable | Servicio |
|---|---|
| `AI_PROVIDER=anthropic` | Claude (interpretación de respuestas) |
| `STT_PROVIDER=openai` | Whisper (voz a texto en el servidor) |
| `TTS_PROVIDER=openai` | OpenAI TTS (voz de SoftBot) |

Herramientas: Docker Desktop (PostgreSQL 16), Node.js 22+, Python 3.12+, cloudflared (túnel HTTPS).
