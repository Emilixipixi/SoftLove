import * as THREE from 'three'

export const INK = 0x4b2a5c
export const COLORS = {
  pink: 0xffa9cf,
  berry: 0xf06aa6,
  mint: 0x9fe6c4,
  butter: 0xffe27a,
  coin: 0xffcf3f,
  sky: 0xa9dbff,
  lav: 0xcdb8ff,
  peach: 0xffc4a8,
  white: 0xffffff,
}

/** Rampa de 3 tonos para el sombreado tipo caricatura. */
export function toonRamp(): THREE.DataTexture {
  const data = new Uint8Array([150, 150, 150, 255, 210, 210, 210, 255, 255, 255, 255, 255])
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat)
  tex.minFilter = THREE.NearestFilter
  tex.magFilter = THREE.NearestFilter
  tex.needsUpdate = true
  return tex
}

export function skyTexture(stops: [string, string, string]): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 2
  c.height = 256
  const ctx = c.getContext('2d')
  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 256)
    g.addColorStop(0, stops[0])
    g.addColorStop(0.55, stops[1])
    g.addColorStop(1, stops[2])
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 2, 256)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function heartGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape()
  s.moveTo(0, -0.9)
  s.bezierCurveTo(-0.2, -0.65, -1.1, -0.2, -1.1, 0.35)
  s.bezierCurveTo(-1.1, 0.85, -0.55, 1.05, 0, 0.6)
  s.bezierCurveTo(0.55, 1.05, 1.1, 0.85, 1.1, 0.35)
  s.bezierCurveTo(1.1, -0.2, 0.2, -0.65, 0, -0.9)
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.35,
    bevelEnabled: true,
    bevelThickness: 0.22,
    bevelSize: 0.18,
    bevelSegments: 6,
    curveSegments: 24,
  })
  g.center()
  return g
}

export function starGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 1 : 0.5
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    if (i === 0) s.moveTo(x, y)
    else s.lineTo(x, y)
  }
  s.closePath()
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.3,
    bevelEnabled: true,
    bevelThickness: 0.2,
    bevelSize: 0.14,
    bevelSegments: 5,
  })
  g.center()
  return g
}
