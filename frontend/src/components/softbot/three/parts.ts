import * as THREE from 'three'

/**
 * Acabado del robot: plástico brillante (por defecto), caricatura con contorno, o "kawaii":
 * caricatura con proporciones chibi (cabeza grande), orejitas, patitas, ojos con doble brillo,
 * colores pastel y rebote con estiramiento, como un personaje de videojuego.
 */
export type SoftBotFinish = 'glossy' | 'toon' | 'kawaii'

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

export function sphere(r: number, m: THREE.Material): THREE.Mesh {
  return new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), m)
}

export function heartGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape()
  s.moveTo(0, -0.3)
  s.bezierCurveTo(-0.5, 0.05, -0.25, 0.45, 0, 0.2)
  s.bezierCurveTo(0.25, 0.45, 0.5, 0.05, 0, -0.3)
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.12,
    bevelEnabled: true,
    bevelSize: 0.04,
    bevelThickness: 0.04,
    bevelSegments: 4,
    curveSegments: 20,
  })
  g.center()
  return g
}

function toonRamp(): THREE.DataTexture {
  const data = new Uint8Array([140, 140, 140, 255, 205, 205, 205, 255, 255, 255, 255, 255])
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat)
  tex.minFilter = THREE.NearestFilter
  tex.magFilter = THREE.NearestFilter
  tex.needsUpdate = true
  return tex
}

export type BotMaterials = ReturnType<typeof createMaterials>

/** Toon: sombreado por bandas, como caricatura. Glossy: plástico brillante. */
export function createMaterials(finish: SoftBotFinish) {
  const kawaii = finish === 'kawaii'
  const ramp = finish === 'glossy' ? null : toonRamp()
  return {
    body: ramp
      ? new THREE.MeshToonMaterial({ gradientMap: ramp })
      : new THREE.MeshPhysicalMaterial({ roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12 }),
    accent: ramp
      ? new THREE.MeshToonMaterial({ gradientMap: ramp })
      : new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.8 }),
    glow: ramp
      ? new THREE.MeshToonMaterial({ gradientMap: ramp, emissiveIntensity: 0.35 })
      : new THREE.MeshStandardMaterial({ emissiveIntensity: 0.55, roughness: 0.35 }),
    face: ramp
      ? new THREE.MeshToonMaterial({ gradientMap: ramp })
      : new THREE.MeshPhysicalMaterial({ roughness: 0.08, clearcoat: 1 }),
    eye: new THREE.MeshBasicMaterial(),
    blush: new THREE.MeshBasicMaterial({ transparent: true, opacity: kawaii ? 0.8 : 0.5 }),
    dots: new THREE.MeshBasicMaterial(),
    sparkle: new THREE.MeshBasicMaterial(),
    white: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    shadow: new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3 }),
  }
}
