/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { existsSync } from 'node:fs'

// En el repositorio del frontend se usa frontend/.env; si no existe, el .env compartido de la
// carpeta de arriba (como en la PC donde backend y frontend viven juntos).
const ENV_DIR = existsSync(new URL('.env', import.meta.url)) ? '.' : '..'

// Un solo origen: Vite sirve el frontend y reenvía /api y /ws al backend.
// Así un único túnel HTTPS (cloudflared) expone todo a los teléfonos.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ENV_DIR, '')
  // 127.0.0.1 y no localhost: en Windows, Node resuelve localhost como IPv6 (::1)
  // y uvicorn escucha en IPv4, así que el proxy no encontraría el backend.
  const backend = env.BACKEND_URL || 'http://127.0.0.1:8000'

  return {
    plugins: [react(), tailwindcss()],
    // Lee las variables VITE_* del mismo .env que el resto de la configuración.
    envDir: ENV_DIR,
    server: {
      port: 5173,
      // Vite bloquea hosts desconocidos; se permiten los del túnel.
      allowedHosts: ['localhost', '.trycloudflare.com'],
      proxy: {
        '/api': { target: backend, changeOrigin: true, xfwd: true },
        '/ws': { target: backend.replace(/^http/, 'ws'), ws: true, changeOrigin: true },
      },
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      css: false,
    },
  }
})
