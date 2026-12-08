import {
  AudioLines,
  Heart,
  type LucideIcon,
  MessageCircle,
  Mic,
  Music,
  QrCode,
  Smile,
  Sparkles,
  Star,
  Users,
  Zap,
} from 'lucide-react'

import { STICKER_PALETTES, type StickerColor } from './stickerPalettes'

const ICONS: LucideIcon[] = [Heart, Star, AudioLines, MessageCircle, Music, QrCode, Sparkles, Mic, Users, Smile, Zap]

/**
 * Posiciones fijas (en %) para que el fondo no cambie en cada render. Van sobre todo por los
 * bordes y las franjas de arriba y abajo, para no quedar detrás de los textos principales.
 * [left, top, tamaño en px, redondo]
 */
const SPOTS: readonly (readonly [number, number, number, boolean])[] = [
  [2, 14, 46, true],
  [9, 30, 34, false],
  [3, 52, 40, false],
  [10, 74, 30, true],
  [4, 90, 44, false],
  [18, 13, 30, false],
  [30, 77, 36, true],
  [42, 12, 26, true],
  [55, 88, 30, false],
  [64, 10, 38, false],
  [76, 92, 42, true],
  [86, 8, 36, true],
  [93, 26, 46, false],
  [88, 46, 30, true],
  [95, 64, 38, true],
  [87, 82, 32, false],
  [22, 60, 24, true],
  [70, 40, 24, false],
  [48, 70, 22, true],
  [36, 26, 22, false],
  [15, 15, 22, false],
  [80, 66, 22, false],
]

interface StickerFieldProps {
  palette?: readonly StickerColor[]
  /** Cuántos stickers usar (máximo 22). En celulares se muestran solo los de los bordes. */
  count?: number
  /** Color del borde y la sombra de cada sticker. */
  ink?: string
  /** Tamaño relativo (1 = normal). */
  scale?: number
  /** Solo usa los stickers que estén más abajo de este porcentaje (para no tapar encabezados). */
  minTop?: number
  /** Solo los stickers de los bordes izquierdo y derecho (pantallas de trabajo como el panel). */
  edgesOnly?: boolean
  /** Franja horizontal (en %, desde y hasta) donde no van stickers: la columna del contenido. */
  avoidX?: readonly [number, number]
  className?: string
}

/**
 * Fondo de stickers del mundo SoftLove (corazones, estrellas, ondas de voz, QR...) con un piso de
 * puntos. Es decorativo: no recibe clics y los lectores de pantalla lo ignoran. Con "reducir
 * movimiento" se queda quieto.
 */
export function StickerField({
  palette = STICKER_PALETTES.lila,
  count = 22,
  ink = '#1F1147',
  scale = 1,
  minTop = 0,
  edgesOnly = false,
  avoidX,
  className = '',
}: StickerFieldProps) {
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 overflow-hidden scene-dots ${className}`}>
      {SPOTS.slice(0, count).map(([left, top, size, round], i) => {
        if (top < minTop) return null
        if (edgesOnly && left > 5 && left < 92) return null
        if (avoidX && left >= avoidX[0] && left <= avoidX[1]) return null
        const Icon = ICONS[i % ICONS.length] ?? Heart
        const [bg, fg] = palette[i % palette.length] ?? ['#FFFFFF', '#1F1147']
        const px = Math.round(size * scale)
        // En pantallas chicas solo se ven los de los bordes, asomándose desde afuera para no
        // quedar detrás de los textos; los del medio aparecen desde 1024 px.
        const edge = left <= 5 ? 'flex max-lg:-ml-6' : left >= 92 ? 'flex max-lg:ml-6' : 'hidden lg:flex'
        const center = i >= 16 ? 'hidden lg:flex' : edge
        return (
          <span
            key={`${String(left)}-${String(top)}`}
            className={`absolute items-center justify-center ${center} ${round ? 'rounded-full' : 'rounded-2xl'}`}
            style={
              {
                left: `${String(left)}%`,
                top: `${String(top)}%`,
                width: px,
                height: px,
                background: bg,
                color: fg,
                border: `2px solid ${ink}`,
                boxShadow: `0 3px 0 ${ink}`,
                '--r': `${String((i % 2 ? 1 : -1) * (6 + (i % 5) * 3))}deg`,
                animation: `sticker-float ${String(5 + (i % 4))}s ease-in-out ${String(-i * 0.7)}s infinite`,
              } as React.CSSProperties
            }
          >
            <Icon style={{ width: px * 0.52, height: px * 0.52 }} strokeWidth={2.4} />
          </span>
        )
      })}
    </div>
  )
}
