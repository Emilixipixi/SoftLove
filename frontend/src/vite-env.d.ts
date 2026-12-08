/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** browser | server | mock. Ver .env.example. */
  readonly VITE_STT_MODE?: string
  /** on | off. SoftBot en 3D en todas las pantallas (off: siempre el SVG). */
  readonly VITE_SOFTBOT_3D?: string
  /** Código del evento al que lleva el botón "Jugar ahora" de la landing. */
  readonly VITE_EVENT_CODE?: string
}
