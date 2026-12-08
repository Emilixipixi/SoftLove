/** Colores de un sticker: fondo e icono. */
export type StickerColor = readonly [bg: string, fg: string]

export const STICKER_PALETTES = {
  /** Landing, panel y páginas claras. */
  lila: [
    ['#FFD6EC', '#1F1147'],
    ['#FFE45C', '#1F1147'],
    ['#D7EEFF', '#1F1147'],
    ['#C9F2D8', '#1F1147'],
    ['#FF5CAD', '#1F1147'],
    ['#4B1FB8', '#FFFFFF'],
    ['#E3D9FF', '#1F1147'],
  ],
  /** Celular (fondo cielo). */
  cielo: [
    ['#FFFFFF', '#1F1147'],
    ['#FFD6EC', '#1F1147'],
    ['#FFE45C', '#1F1147'],
    ['#C9F2D8', '#1F1147'],
    ['#FF5CAD', '#1F1147'],
    ['#E3D9FF', '#1F1147'],
  ],
  /** Live (escenario uva). */
  stage: [
    ['#FFE45C', '#1F1147'],
    ['#FF5CAD', '#1F1147'],
    ['#7DD3FC', '#1F1147'],
    ['#C9B8FF', '#1F1147'],
    ['#FFFFFF', '#4B1FB8'],
  ],
} satisfies Record<string, readonly StickerColor[]>
