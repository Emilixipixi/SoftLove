import { Heart, type LucideIcon, Sparkles, Users } from 'lucide-react'

import type { SoftBotThemeName } from '../../components/softbot/themes'
import type { DuoMode } from '../../lib/api/screenDuo'
import type { WorldLook } from '../../components/kawaii/world/createKawaiiWorld'
import { DUO_START_WORLD } from '../../components/kawaii/worldLooks'

/** Colores de la pantalla del Dúo: rojo, negro y blanco al inicio; luego, los del modo. */
export interface DuoPalette {
  bg: string
  text: string
  muted: string
  accent: string
  accent2: string
  accent3: string
  /** Texto sobre el botón principal (color de acento). */
  onAccent: string
}

// Modo de espera (antes de elegir modo): negro, rojo y blanco, como lo decidió Emilio.
// Los modos sí usan pasteles kawaii.
export const START_PALETTE: DuoPalette = {
  bg: '#141414',
  text: '#FFFFFF',
  muted: '#C7C7C7', // 11:1 sobre el fondo negro
  accent: '#E11D2E',
  accent2: '#3A0D12',
  accent3: '#7A0F18',
  onAccent: '#FFFFFF',
}

export interface DuoModeInfo {
  label: string
  icon: LucideIcon
  bot: SoftBotThemeName
  palette: DuoPalette
  /** Cómo se llama el porcentaje final en este modo. */
  measure: string
  /** Frase de presentación en la pantalla de nombres. */
  intro: string
  /** Texto del consentimiento (casilla que ya existía). */
  consent: string
}

export const DUO_MODES: Record<DuoMode, DuoModeInfo> = {
  amistad: {
    label: 'Amistad',
    icon: Users,
    bot: 'amistad',
    palette: {
      bg: '#E9FBF2',
      text: '#22453A',
      muted: '#4E7064',
      accent: '#5ED3A0',
      accent2: '#FFE27A',
      accent3: '#16704F',
      onAccent: '#0F3B2A',
    },
    measure: 'afinidad de amistad',
    intro: 'Dos amigos, cinco preguntas y SoftBot les dice cuánta afinidad de amistad tienen.',
    consent: 'Los dos queremos jugar juntos.',
  },
  crush: {
    label: 'Crush',
    icon: Sparkles,
    bot: 'crush',
    palette: {
      bg: '#F5EEFF',
      text: '#40265A',
      muted: '#6F5687',
      accent: '#C29BFF',
      accent2: '#FFB8D6',
      accent3: '#7B35C2',
      onAccent: '#2B1048',
    },
    measure: 'química',
    intro: 'Cinco preguntas coquetas y SoftBot les dice cuánta química tienen.',
    consent: 'Los dos queremos jugar juntos y somos mayores de edad.',
  },
  pareja: {
    label: 'Pareja',
    icon: Heart,
    bot: 'pareja',
    palette: {
      bg: '#FFEEF1',
      text: '#5A1E33',
      muted: '#87475B',
      accent: '#FF7C98',
      accent2: '#FFC2CE',
      accent3: '#B81E47',
      onAccent: '#3D0A1C',
    },
    measure: 'compatibilidad de pareja',
    intro: 'Cinco preguntas y SoftBot les dice qué tan compatibles son como pareja.',
    consent: 'Los dos queremos jugar juntos y somos mayores de edad.',
  },
}

/** Mundo 3D de fondo de cada modo (variante kawaii). */
export const DUO_WORLDS: Record<DuoMode | 'inicio', WorldLook> = {
  inicio: DUO_START_WORLD,
  amistad: {
    depth: 16,
    kinds: ['star', 'coin', 'gem', 'cloud', 'block', 'planet'],
    colors: [0x8fe3bd, 0xffe27a, 0xa9dbff, 0xffffff],
    sky: ['#d8f6e8', '#effcf6', '#fff8dc'],
  },
  crush: {
    depth: 16,
    kinds: ['heart', 'star', 'planet', 'cloud', 'gem'],
    colors: [0xcdb0ff, 0xffb8d6, 0xe7dcff, 0xffe27a],
    sky: ['#e6dbff', '#f5eeff', '#ffe9f4'],
  },
  pareja: {
    depth: 16,
    kinds: ['heart', 'heart', 'donut', 'cloud', 'star'],
    colors: [0xff7c98, 0xffb3c1, 0xff5c86, 0xffe0e6],
    sky: ['#ffd9e1', '#ffeef1', '#fff3ea'],
  },
}

export const MODE_ORDER: DuoMode[] = ['amistad', 'crush', 'pareja']
