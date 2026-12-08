/**
 * Paletas de SoftBot. "clasico" es el diseño original; "softlove" (uva y chicle) es la del
 * rediseño "SoftBot en escena" y se usa por defecto en el resto de la app.
 * El Dúo en pantalla empieza en "inicio" (rojo, negro y blanco) y cambia según el modo elegido.
 */
export type SoftBotThemeName = 'clasico' | 'softlove' | 'inicio' | 'amistad' | 'crush' | 'pareja'

export interface SoftBotTheme {
  /** Colores fuertes tal cual (sin versión pastel ni tinta ciruela): pantalla de espera del Dúo. */
  vivid?: boolean
  /** Cuerpo, cabeza y brazos (degradado de arriba a abajo). */
  bodyFrom: string
  bodyTo: string
  neck: string
  /** Audífonos, orejeras y corazón (degradado). */
  brandFrom: string
  brandTo: string
  /** Puños de los brazos. */
  cap: string
  face: string
  faceStroke: string
  /** Ojos, boca y ondas de "escuchando". */
  eye: string
  glow: string
  heartGlow: string
  /** Rubor de las mejillas (estilo anime). */
  blush: string
  dots: string
  sparkles: [string, string, string]
}

export const SOFTBOT_THEMES: Record<SoftBotThemeName, SoftBotTheme> = {
  clasico: {
    bodyFrom: '#FFFFFF',
    bodyTo: '#E2D8F6',
    neck: '#D6CAF0',
    brandFrom: '#A855F7',
    brandTo: '#EC4899',
    cap: '#C084FC',
    face: '#17152D',
    faceStroke: '#8B5CF6',
    eye: '#38BDF8',
    glow: '#38BDF8',
    heartGlow: '#EC4899',
    blush: '#F472B6',
    dots: '#C084FC',
    sparkles: ['#EC4899', '#38BDF8', '#A855F7'],
  },
  softlove: {
    bodyFrom: '#FFFFFF',
    bodyTo: '#EDE7FF',
    neck: '#E3D9FF',
    brandFrom: '#4B1FB8',
    brandTo: '#FF5CAD',
    cap: '#4B1FB8',
    face: '#1F1147',
    faceStroke: '#4B1FB8',
    eye: '#7DD3FC',
    glow: '#7DD3FC',
    heartGlow: '#FF5CAD',
    blush: '#FF5CAD',
    dots: '#FF5CAD',
    sparkles: ['#FF5CAD', '#7DD3FC', '#FFE45C'],
  },
  inicio: {
    // Modo de espera del Dúo en pantalla: negro, rojo y blanco (decisión de Emilio).
    vivid: true,
    bodyFrom: '#FFFFFF',
    bodyTo: '#E5E5E5',
    neck: '#D4D4D4',
    brandFrom: '#E11D2E',
    brandTo: '#B91C1C',
    cap: '#E11D2E',
    face: '#111111',
    faceStroke: '#E11D2E',
    eye: '#FFFFFF',
    glow: '#E11D2E',
    heartGlow: '#E11D2E',
    blush: '#F87171',
    dots: '#E11D2E',
    sparkles: ['#E11D2E', '#FFFFFF', '#E11D2E'],
  },
  amistad: {
    bodyFrom: '#FFFFFF',
    bodyTo: '#DCFCE7',
    neck: '#BBF7D0',
    brandFrom: '#22C55E',
    brandTo: '#FACC15',
    cap: '#FACC15',
    face: '#0F2F3A',
    faceStroke: '#38BDF8',
    eye: '#38BDF8',
    glow: '#38BDF8',
    heartGlow: '#FACC15',
    blush: '#FDBA74',
    dots: '#22C55E',
    sparkles: ['#FACC15', '#38BDF8', '#22C55E'],
  },
  crush: {
    bodyFrom: '#FFFFFF',
    bodyTo: '#FCE7F3',
    neck: '#FBCFE8',
    brandFrom: '#F472B6',
    brandTo: '#C084FC',
    cap: '#C084FC',
    face: '#2B1233',
    faceStroke: '#F9A8D4',
    eye: '#F9A8D4',
    glow: '#F472B6',
    heartGlow: '#F472B6',
    blush: '#F472B6',
    dots: '#C084FC',
    sparkles: ['#F472B6', '#C084FC', '#F9A8D4'],
  },
  pareja: {
    bodyFrom: '#FFFFFF',
    bodyTo: '#FFE4E6',
    neck: '#FECDD3',
    brandFrom: '#E11D48',
    brandTo: '#FB7185',
    cap: '#9F1239',
    face: '#1F0710',
    faceStroke: '#FB7185',
    eye: '#FDA4AF',
    glow: '#FB7185',
    heartGlow: '#E11D48',
    blush: '#FB7185',
    dots: '#FB7185',
    sparkles: ['#E11D48', '#FB7185', '#FDA4AF'],
  },
}

/** Mezcla dos colores hex (#RRGGBB). k = 0 deja el primero; k = 1, el segundo. */
function mix(a: string, b: string, k: number): string {
  const pa = parseInt(a.slice(1), 16)
  const pb = parseInt(b.slice(1), 16)
  const ch = (shift: number) => {
    const x = (pa >> shift) & 255
    const y = (pb >> shift) & 255
    return Math.round(x + (y - x) * k)
  }
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`
}

/** Tinta de los contornos del estilo kawaii (la misma de los objetos del mundo 3D). */
export const KAWAII_INK = '#4B2A5C'

/**
 * Versión kawaii (pastel) de un tema: acentos más claros, cuerpo blanco leche y pantalla
 * ciruela en vez de negra. Es la misma transformación que hace la escena 3D.
 */
export function kawaiiTheme(t: SoftBotTheme): SoftBotTheme {
  if (t.vivid) return t
  return {
    ...t,
    bodyFrom: '#FFFAFC',
    bodyTo: mix(t.bodyTo, '#FFFFFF', 0.3),
    brandFrom: mix(t.brandFrom, '#FFFFFF', 0.3),
    brandTo: mix(t.brandTo, '#FFFFFF', 0.3),
    cap: mix(t.cap, '#FFFFFF', 0.3),
    face: mix(t.face, '#3A2350', 0.65),
    faceStroke: KAWAII_INK,
  }
}
