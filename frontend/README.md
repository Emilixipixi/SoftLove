# SoftLove — Frontend

Interfaz web de SoftLove: la landing, el juego Dúo con SoftBot en 3D (en PC y en celular), la
pantalla QR para el proyector y el panel del administrador.

El backend vive en su propio repositorio:
[SoftLove-Backend](https://github.com/Krakedev-Development/SoftLove-Backend). Allí están
también la documentación del proyecto (`docs/`) y la base de datos de demostración.

## Tecnologías

React 19, TypeScript estricto, Vite, Tailwind CSS v4, Framer Motion, React Router, three.js
(SoftBot y el fondo 3D), Lucide React (iconos) y Vitest.

## Rutas

| URL | Qué es |
|---|---|
| `/` | Landing, con el botón para jugar |
| `/e/{CÓDIGO}` | El juego Dúo (lo abre el QR en el celular) |
| `/pantalla-duo/{CÓDIGO}` | El mismo juego para una PC del evento |
| `/live/{id}#k=...` | Pantalla QR para el proyector (se abre desde el panel) |
| `/admin/login` | Ingreso del administrador |
| `/admin/eventos` | Panel: eventos, QR, configuración y control |

## Instalación (Windows, PowerShell)

Requisitos: Node.js 20 o superior y el backend corriendo en el puerto 8000.

```powershell
Copy-Item .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

Vite reenvía `/api` y `/ws` al backend (`BACKEND_URL`), así que todo sale por un solo puerto y
basta un túnel para probar desde celulares.

## Variables de entorno

Están explicadas en `.env.example`. Ninguna lleva claves: todo lo que empieza con `VITE_` llega
al navegador.

| Variable | Para qué |
|---|---|
| `BACKEND_URL` | Dónde está el backend (por defecto `http://127.0.0.1:8000`) |
| `VITE_STT_MODE` | Cómo escucha el micrófono: `browser`, `server` o `mock` |
| `VITE_SOFTBOT_3D` | `on` (SoftBot en 3D) u `off` (versión SVG para equipos lentos) |
| `VITE_EVENT_CODE` | Código del evento al que lleva el botón "Jugar ahora" de la landing |

Si no hay `.env` en esta carpeta, Vite usa el de la carpeta de arriba (útil cuando backend y
frontend están lado a lado y comparten uno solo).

## Probar con datos

1. Levanta el backend y carga su base de demostración (ver el README del backend).
2. Entra a http://localhost:5173/admin/login con el usuario de prueba:

| Usuario | Contraseña |
|---|---|
| `admin` | `SoftLove-Demo-2026` |

3. Abre el evento **Día de la Amistad**: desde ahí están **Abrir el Dúo** y
   **Abrir pantalla QR**.
4. También puedes jugar directo en http://localhost:5173/e/SL4XTW0QS.

Para celulares, abre el túnel apuntando a este puerto:

```powershell
cloudflared tunnel --url http://localhost:5173 --metrics 127.0.0.1:20241
```

El micrófono del navegador solo funciona con HTTPS (el túnel) o en `localhost`.

## Verificaciones

```powershell
npm run typecheck
npm run lint
npm test
npm run build
```

Si el backend cambia un endpoint, copia su `openapi.json` nuevo a esta carpeta y ejecuta
`npm run gen:api` para regenerar los tipos.

Las reglas de código del proyecto están en `CLEANCODE.md`.
