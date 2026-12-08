export interface KawaiiWorld {
  setScroll: (progress: number) => void
  setPointer: (x: number, y: number) => void
  /** Lluvia de corazones y estrellas desde el centro (un solo momento de celebración). */
  burst: () => void
  dispose: () => void
}

export type WorldKind = 'heart' | 'star' | 'coin' | 'donut' | 'gem' | 'planet' | 'block' | 'cloud'

export interface WorldLook {
  /** Colores de los objetos (se eligen al azar). Si falta, los pasteles de la landing. */
  colors?: number[]
  /** Qué objetos aparecen. Si falta, todos. */
  kinds?: WorldKind[]
  /** Degradado del cielo: arriba, medio y abajo. */
  sky?: [string, string, string]
  /** Alto del mundo: grande para recorrerlo con scroll, chico para una sola pantalla. */
  depth?: number
  /** Cantidad de objetos (por defecto según el alto del mundo). */
  count?: number
  /** De 0 a 1: qué tan lleno va el fondo (1 = normal). Menos objetos, repartidos por toda la página. */
  density?: number
  /** Todos los objetos en los bordes: el centro queda libre para el contenido. */
  edges?: boolean
  /** Solo objetos lejanos y difuminados (pantallas llenas de datos, como Live). */
  ambient?: boolean
  /** Color del contorno (por defecto tinta ciruela; negro en el modo de espera). */
  ink?: number
}

export interface WorldOptions extends WorldLook {
  /** Menos objetos y menor resolución (celulares). */
  lite: boolean
  /** Sin animación continua: dibuja solo cuando cambia el scroll. */
  still: boolean
}
