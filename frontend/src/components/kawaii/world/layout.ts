import * as THREE from 'three'

import type { Makers } from './makers'
import type { WorldKind, WorldOptions } from './types'

export interface Item {
  obj: THREE.Object3D
  baseY: number
  baseScale: number
  delay: number
  phase: number
  bob: number
  spin: THREE.Vector3
}

interface Layer {
  zMin: number
  zMax: number
  scaleMin: number
  scaleMax: number
  /** Tamaño de celda en unidades de pantalla. */
  cell: number
  /** Probabilidad de usar cada celda. */
  keep: number
  edgesOnly: boolean
}

interface Spot {
  x: number
  y: number
  r: number
}

const CAM_Z = 24

/** Radio aproximado de cada objeto, para que no se encimen en pantalla. */
const RADIUS: Record<WorldKind, number> = {
  heart: 1.2,
  star: 1.15,
  coin: 0.9,
  donut: 1.0,
  gem: 1.0,
  planet: 1.65,
  block: 1.05,
  cloud: 2.1,
}

function worldLayers(options: WorldOptions, singleScreen: boolean): Layer[] {
  const { lite } = options
  if (options.ambient) {
    return [{ zMin: -16, zMax: -9, scaleMin: 0.7, scaleMax: 1, cell: lite ? 3.4 : 3.6, keep: 0.55, edgesOnly: false }]
  }
  // Cerca primero: así son los que tienen prioridad de lugar.
  return [
    {
      zMin: 0,
      zMax: 3,
      scaleMin: 0.7,
      scaleMax: 1,
      cell: lite ? 2.9 : 3.4,
      keep: singleScreen ? 0.9 : 0.75,
      edgesOnly: true,
    },
    {
      zMin: -15,
      zMax: -8,
      scaleMin: 0.75,
      scaleMax: 1.05,
      cell: lite ? 3.2 : 3.1,
      keep: singleScreen ? 0.8 : 0.55,
      edgesOnly: false,
    },
  ]
}

function seededRandom(): () => number {
  let seed = 7
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

function floatingItem(obj: THREE.Object3D, y: number, rand: () => number): Item {
  return {
    obj,
    baseY: y,
    baseScale: obj.scale.x,
    delay: 0.15 + rand() * 0.9,
    phase: rand() * Math.PI * 2,
    // Flotan poco para que al moverse tampoco se toquen.
    bob: 0.12 + rand() * 0.18,
    spin: new THREE.Vector3(
      0,
      obj.userData.coin ? 1.6 : obj.userData.cloud ? 0 : 0.15 + rand() * 0.25,
      obj.userData.cloud ? 0 : (rand() - 0.5) * 0.3,
    ),
  }
}

/**
 * Reparte los objetos lleno pero sin encimarse: el fondo se divide en una cuadrícula de pantalla,
 * cada celda recibe a lo sumo un objeto y se descarta el que tocaría a otro. Capa cercana solo a
 * los costados (no tapa el contenido); capa lejana en todo el fondo, difuminada por la niebla.
 */
export function placeItems(scene: THREE.Scene, makers: Makers, options: WorldOptions, depth: number): Item[] {
  const { lite } = options
  const kindList = options.kinds ?? (Object.keys(makers) as WorldKind[])
  const singleScreen = depth < 30
  const rand = seededRandom()
  const items: Item[] = []
  const placed: Spot[] = []
  let kindIndex = Math.floor(rand() * kindList.length)

  // Medio alto y medio ancho visibles en el plano z = 0 (unidades "de pantalla").
  const halfH0 = CAM_Z * Math.tan(THREE.MathUtils.degToRad(22.5))
  const halfW0 = halfH0 * (window.innerWidth / Math.max(1, window.innerHeight))
  // Recorrido vertical de la cámara: fijo en el Dúo y Live; con scroll en la landing.
  const yTop = halfH0 + 1
  const yBottom = (singleScreen ? 0 : -(depth - 10)) - halfH0 - 1
  const edgeFrom = lite ? 0.62 : 0.5
  const maxItems = options.count ?? (singleScreen ? (lite ? 26 : 64) : lite ? 50 : 120)

  for (const layer of worldLayers(options, singleScreen)) {
    // Con scroll, las capas se mueven a distinta velocidad: cada capa se compara solo consigo misma.
    if (!singleScreen) placed.length = 0
    const cols = Math.max(2, Math.round((2 * (halfW0 + 1.5)) / layer.cell))
    const rows = Math.max(2, Math.round((yTop - yBottom) / layer.cell))
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        if (items.length >= maxItems) break
        if (rand() > layer.keep * (options.density ?? 1)) continue
        const sx = -halfW0 - 1.5 + (col + 0.5 + (rand() - 0.5) * 0.7) * ((2 * (halfW0 + 1.5)) / cols)
        const sy = yTop - (row + 0.5 + (rand() - 0.5) * 0.7) * ((yTop - yBottom) / rows)
        if (options.edges && Math.abs(sx) < halfW0 * 0.84) continue
        if (layer.edgesOnly && Math.abs(sx) < halfW0 * edgeFrom) continue
        // Live: la franja de arriba es del título y el conteo; ahí no van objetos.
        if (options.ambient && sy > halfH0 * 0.35) continue
        const z = layer.zMin + rand() * (layer.zMax - layer.zMin)
        const shrink = CAM_Z / (CAM_Z - z)
        const kind = kindList[kindIndex % kindList.length] ?? 'star'
        const scale = layer.scaleMin + rand() * (layer.scaleMax - layer.scaleMin)
        const r = RADIUS[kind] * scale * (lite ? 0.8 : 1) * shrink
        // Distancia mínima en pantalla con todos los demás (con un margen del 25 %).
        if (placed.some((q) => Math.hypot(q.x - sx, q.y - sy) < (q.r + r) * 1.25)) continue
        placed.push({ x: sx, y: sy, r })
        kindIndex++

        const obj = makers[kind]()
        // Con scroll, la altura queda tal cual para repartirse a lo largo de toda la página.
        const y = singleScreen ? sy / shrink : sy
        obj.position.set(sx / shrink, y, z)
        obj.scale.setScalar(scale * (lite ? 0.8 : 1))
        obj.rotation.set(rand() * 0.6, rand() * Math.PI, rand() * 0.4)
        scene.add(obj)
        items.push(floatingItem(obj, y, rand))
      }
    }
  }
  return items
}
