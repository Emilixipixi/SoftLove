import { Mountain, Music, Users } from 'lucide-react'
import type { CSSProperties } from 'react'

import { StickerField } from './StickerField'

export type BackdropVariant =
  | 'stickers'
  | 'ondas'
  | 'publico'
  | 'conexiones'
  | 'pixeles'
  | 'chat'
  | 'confeti'
  | 'corazones'
  | 'cintas'

const C = ['#FF5CAD', '#4B1FB8', '#7DD3FC', '#FFE45C', '#C9F2D8', '#E3D9FF'] as const
const color = (i: number) => C[i % C.length] ?? '#FF5CAD'
const HEART = 'M0 -0.3 C-0.5 0.05 -0.25 0.45 0 0.2 C0.25 0.45 0.5 0.05 0 -0.3'
const INK = '#1F1147'

/** Ondas de voz: anillos que salen desde donde está SoftBot y un ecualizador en el piso. */
function Ondas() {
  return (
    <>
      <div className="absolute top-[34%] left-1/2 md:top-1/2 md:left-[72%]">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="absolute -top-[260px] -left-[260px] size-[520px] rounded-full border-[3px] md:-top-[340px] md:-left-[340px] md:size-[680px]"
            style={{
              borderColor: [C[0], C[1], C[2]][i],
              animation: `backdrop-ring 4.5s linear ${String(-i * 1.5)}s infinite`,
            }}
          />
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-0 flex h-20 items-end gap-1.5 px-2">
        {Array.from({ length: 72 }, (_, i) => (
          <span
            key={i}
            className={`flex-1 origin-bottom rounded-t-md opacity-85 ${i % 2 ? 'max-md:hidden' : ''}`}
            style={{
              height: 34 + ((i * 37) % 46),
              background: color(i % 4),
              animation: `backdrop-eq ${String(0.9 + (i % 5) * 0.25)}s ease-in-out ${String(-i * 0.13)}s infinite`,
            }}
          />
        ))}
      </div>
    </>
  )
}

/** Público del evento: siluetas con celulares encendidos, reflectores y burbujas de resultados. */
function Publico() {
  const people = Array.from({ length: 40 }, (_, i) => {
    const x = i * 20 + ((i * 7) % 9)
    const h = 48 + ((i * 13) % 26)
    return { x, h, col: color(i * 3), phone: i % 5 === 2 }
  })
  const chips: { icon: typeof Music; text: string; bg: string; pos: string; delay: number }[] = [
    { icon: Music, text: 'Música pop 48 %', bg: '#FFFFFF', pos: 'left-[56%] top-[14%]', delay: 0 },
    { icon: Users, text: '42 participando', bg: '#FFE45C', pos: 'left-[84%] top-[26%]', delay: -1 },
    { icon: Mountain, text: 'Aire libre 30 %', bg: '#C9F2D8', pos: 'left-[2%] top-[24%]', delay: -2 },
  ]
  return (
    <>
      {[
        { left: '6%', bg: 'rgb(255 92 173 / 0.22)', dur: 7, dir: 'normal' },
        { left: '48%', bg: 'rgb(125 211 252 / 0.32)', dur: 6, dir: 'reverse' },
        { left: '80%', bg: 'rgb(255 228 92 / 0.35)', dur: 8, dir: 'normal' },
      ].map((b) => (
        <span
          key={b.left}
          className="absolute -top-10 h-[120%] w-44 origin-top [clip-path:polygon(45%_0,55%_0,100%_100%,0_100%)]"
          style={{ left: b.left, background: b.bg, animation: `backdrop-sweep ${String(b.dur)}s ease-in-out infinite ${b.dir}` }}
        />
      ))}
      {chips.map(({ icon: Icon, text, bg, pos, delay }) => (
        <span
          key={text}
          className={`absolute hidden items-center gap-1.5 rounded-2xl px-3 py-1.5 text-sm font-extrabold text-ink lg:flex ${pos}`}
          style={{
            background: bg,
            border: `2px solid ${INK}`,
            boxShadow: `0 3px 0 ${INK}`,
            animation: `backdrop-float 4.5s ease-in-out ${String(delay)}s infinite`,
          }}
        >
          <Icon className="size-4" />
          {text}
        </span>
      ))}
      <svg viewBox="0 0 800 90" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-24 w-full">
        {people.map((p, i) => (
          <g key={i}>
            <circle cx={p.x + 10} cy={90 - p.h} r="9" fill={p.col} stroke={INK} strokeWidth="2" />
            <rect x={p.x} y={90 - p.h + 8} width="20" height={p.h} rx="9" fill={p.col} stroke={INK} strokeWidth="2" />
            {p.phone ? (
              <rect
                x={p.x + 13}
                y={90 - p.h - 22}
                width="8"
                height="13"
                rx="2"
                fill="#FFE45C"
                stroke={INK}
                strokeWidth="1.5"
                style={{ animation: `backdrop-glow 2s ease-in-out ${String(-i * 0.3)}s infinite` }}
              />
            ) : null}
          </g>
        ))}
      </svg>
    </>
  )
}

const NODES: readonly (readonly [number, number])[] = [
  [30, 40],
  [120, 90],
  [60, 190],
  [70, 300],
  [40, 380],
  [140, 450],
  [260, 470],
  [380, 520],
  [520, 470],
  [640, 520],
  [760, 450],
  [880, 500],
  [960, 420],
  [920, 300],
  [990, 180],
  [900, 80],
  [780, 30],
  [650, 60],
  [520, 20],
  [420, 60],
  [300, 30],
  [210, 60],
]

/** Constelación de conexiones: puntos y corazones unidos con líneas punteadas. */
function Conexiones() {
  const lines: [number, number][] = []
  NODES.forEach((a, i) => {
    NODES.forEach((b, j) => {
      if (j > i && Math.hypot(a[0] - b[0], a[1] - b[1]) < 150) lines.push([i, j])
    })
  })
  return (
    <svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" className="absolute inset-x-0 top-24 bottom-0 h-[calc(100%-6rem)] w-full">
      {lines.map(([i, j]) => {
        const a = NODES[i] ?? [0, 0]
        const b = NODES[j] ?? [0, 0]
        return (
          <line key={`${String(i)}-${String(j)}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#B9A6F5" strokeWidth="2.5" strokeDasharray="5 6" />
        )
      })}
      {NODES.map(([x, y], i) =>
        i % 4 === 0 ? (
          <path
            key={i}
            d={HEART}
            transform={`translate(${String(x)} ${String(y)}) scale(36)`}
            fill="#FF5CAD"
            stroke={INK}
            strokeWidth="0.07"
          />
        ) : (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={8 + (i % 3) * 4}
            fill={color(i)}
            stroke={INK}
            strokeWidth="2.5"
            style={{ animation: `backdrop-drift ${String(4 + (i % 3))}s ease-in-out ${String(-i * 0.4)}s infinite` }}
          />
        ),
      )}
    </svg>
  )
}

// Cuadritos generados una sola vez (siempre los mismos).
const PIXELS = (() => {
  let seed = 7
  const rnd = () => {
    seed = (seed * 9301 + 49297) % 233280
    return seed / 233280
  }
  return Array.from({ length: 220 }, (_, i) => {
    const zone = i % 3
    const x = zone === 0 ? 760 + rnd() * 240 : zone === 1 ? rnd() * 110 : 420 + rnd() * 580
    const y = zone === 0 ? rnd() * 200 : zone === 1 ? 300 + rnd() * 260 : 440 + rnd() * 120
    return {
      x: Math.round(x / 16) * 16,
      y: Math.round(y / 16) * 16,
      col: color(Math.floor(rnd() * 6)),
      dur: 2 + rnd() * 3,
      delay: -rnd() * 3,
    }
  })
})()

/** Píxeles de QR: esquinas del código en grande y cuadritos que parpadean desde las esquinas. */
function Pixeles() {
  const finder = (x: number, y: number, s: number, col: string) => (
    <g key={`${String(x)}-${String(y)}`}>
      <rect x={x} y={y} width={s * 7} height={s * 7} rx={s * 1.4} fill={col} stroke={INK} strokeWidth="2.5" />
      <rect x={x + s} y={y + s} width={s * 5} height={s * 5} rx={s} fill="#F1ECFF" />
      <rect x={x + s * 2} y={y + s * 2} width={s * 3} height={s * 3} rx={s * 0.6} fill={col} />
    </g>
  )
  return (
    <svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" className="absolute inset-x-0 top-24 bottom-0 h-[calc(100%-6rem)] w-full">
      {finder(860, 20, 16, '#4B1FB8')}
      {finder(14, 380, 15, '#FF5CAD')}
      {finder(600, 440, 12, '#7DD3FC')}
      {PIXELS.map((p, i) => (
        <rect
          key={i}
          x={p.x}
          y={p.y}
          width="13"
          height="13"
          rx="3"
          fill={p.col}
          style={{ animation: `backdrop-blink ${p.dur.toFixed(2)}s ease-in-out ${p.delay.toFixed(2)}s infinite` }}
        />
      ))}
    </svg>
  )
}

/** Globos de chat: frases de la conversación con SoftBot flotando alrededor. */
const BUBBLES: { text: string; pos: string; bg: string; tail: 'left' | 'right'; delay: number }[] = [
  { text: '¿Playa o montaña?', pos: 'left-[2%] top-[18%]', bg: '#FFFFFF', tail: 'left', delay: 0 },
  { text: '¡Me encanta el pop!', pos: 'left-[40%] top-[92%]', bg: '#FFD6EC', tail: 'left', delay: -1.5 },
  { text: '¿Qué serie ves ahora?', pos: 'left-[54%] top-[12%]', bg: '#FFE45C', tail: 'right', delay: -2 },
  { text: 'Yo, aventura', pos: 'left-[86%] top-[40%]', bg: '#D7EEFF', tail: 'right', delay: -0.8 },
  { text: '¡Somos 82 % afines!', pos: 'left-[80%] top-[76%]', bg: '#E3D9FF', tail: 'right', delay: -2.4 },
]
function Chat() {
  return (
    <>
      {BUBBLES.map((b) => (
        <span
          key={b.text}
          className={`absolute hidden rounded-3xl px-4 py-2.5 text-base font-extrabold whitespace-nowrap text-ink lg:block ${b.pos} ${
            b.tail === 'left' ? 'rounded-bl-md' : 'rounded-br-md'
          }`}
          style={{
            background: b.bg,
            border: `2px solid ${INK}`,
            boxShadow: `0 4px 0 ${INK}`,
            animation: `backdrop-float 5s ease-in-out ${String(b.delay)}s infinite`,
          }}
        >
          {b.text}
        </span>
      ))}
      {/* En celular: tres puntos de "escribiendo" asomando por los bordes. */}
      {['left-[-1.5rem] top-[30%]', 'right-[-1.5rem] top-[58%]'].map((pos) => (
        <span
          key={pos}
          className={`absolute flex gap-1.5 rounded-3xl bg-paper px-4 py-3 lg:hidden ${pos}`}
          style={{ border: `2px solid ${INK}`, boxShadow: `0 3px 0 ${INK}` }}
        >
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="size-2.5 rounded-full bg-uva"
              style={{ animation: `backdrop-blink 1.2s ease-in-out ${String(i * 0.2)}s infinite` }}
            />
          ))}
        </span>
      ))}
    </>
  )
}

/** Confeti y serpentinas de fiesta. */
const CONFETTI = (() => {
  let seed = 11
  const rnd = () => {
    seed = (seed * 9301 + 49297) % 233280
    return seed / 233280
  }
  return Array.from({ length: 90 }, (_, i) => {
    let x = rnd() * 100
    // Menos confeti detrás del título (franja izquierda central).
    if (x > 10 && x < 52 && i % 3 !== 0) x = x < 31 ? x / 4 : 52 + rnd() * 48
    return {
      x,
      delay: -rnd() * 9,
      dur: 7 + rnd() * 6,
      rot: Math.round(rnd() * 360),
      shape: i % 3,
      col: color(Math.floor(rnd() * 6)),
    }
  })
})()
function Confeti() {
  return (
    <>
      <svg viewBox="0 0 400 200" className="absolute top-24 left-0 h-40 w-80 md:h-56 md:w-[28rem]">
        <path d="M-10 30 C 40 90, 90 -10, 140 50 S 230 110, 280 40 S 360 0, 410 60" fill="none" stroke="#FF5CAD" strokeWidth="10" strokeLinecap="round" />
        <path d="M-10 70 C 50 120, 110 20, 170 90 S 260 150, 320 80" fill="none" stroke="#7DD3FC" strokeWidth="8" strokeLinecap="round" />
      </svg>
      <svg viewBox="0 0 400 200" className="absolute top-0 right-0 h-40 w-80 -scale-x-100 md:h-56 md:w-[28rem]">
        <path d="M-10 40 C 50 100, 100 0, 160 60 S 250 120, 300 50 S 370 10, 410 70" fill="none" stroke="#FFE45C" strokeWidth="10" strokeLinecap="round" />
        <path d="M-10 90 C 40 140, 120 40, 180 100 S 280 160, 330 90" fill="none" stroke="#4B1FB8" strokeWidth="8" strokeLinecap="round" />
      </svg>
      {CONFETTI.map((c, i) => (
        <span
          key={i}
          className={`absolute -top-6 ${c.shape === 0 ? 'h-5 w-2 rounded-sm' : c.shape === 1 ? 'size-3 rounded-full' : 'size-3.5 rotate-45 rounded-[3px]'}`}
          style={{
            left: `${c.x.toFixed(1)}%`,
            background: c.col,
            transform: `rotate(${String(c.rot)}deg)`,
            animation: `backdrop-fall ${c.dur.toFixed(1)}s linear ${c.delay.toFixed(1)}s infinite`,
          }}
        />
      ))}
    </>
  )
}

/** Corazones y estrellas subiendo, como las reacciones de un en vivo. */
const RISING = Array.from({ length: 34 }, (_, i) => ({
  x: [2, 5, 8, 90, 94, 97, 62, 66, 80, 85][i % 10] ?? 5,
  size: 34 + ((i * 7) % 36),
  delay: -i * 0.85,
  dur: 7 + (i % 5),
  heart: i % 3 !== 2,
  col: color(i % 2 ? 0 : i % 4 === 0 ? 3 : 1),
}))
function Corazones() {
  return (
    <>
      {RISING.map((r, i) => (
        <svg
          key={i}
          viewBox="-0.6 -0.5 1.2 1"
          className="absolute -bottom-12"
          style={{
            left: `${String(r.x)}%`,
            width: r.size,
            height: r.size,
            animation: `backdrop-rise ${String(r.dur)}s ease-in ${String(r.delay)}s infinite`,
          }}
        >
          {r.heart ? (
            <path d={HEART} fill={r.col} stroke={INK} strokeWidth="0.07" />
          ) : (
            <path
              d="M0 -0.42 L0.12 -0.12 L0.44 -0.1 L0.19 0.1 L0.28 0.42 L0 0.24 L-0.28 0.42 L-0.19 0.1 L-0.44 -0.1 L-0.12 -0.12 Z"
              fill="#FFE45C"
              stroke={INK}
              strokeWidth="0.06"
              strokeLinejoin="round"
            />
          )}
        </svg>
      ))}
    </>
  )
}

/** Cintas de colores con forma de onda de sonido que cruzan la pantalla. */
function Cintas() {
  const wave = (y: number, amp: number, len: number) => {
    let d = `M -200 ${String(y)}`
    for (let x = -200; x < 1400; x += len) d += ` q ${String(len / 4)} ${String(-amp)} ${String(len / 2)} 0 t ${String(len / 2)} 0`
    return d
  }
  return (
    <svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
      {[
        { y: 572, amp: 46, len: 200, col: '#4B1FB8', w: 46, dur: 9 },
        { y: 600, amp: 36, len: 200, col: '#FF5CAD', w: 40, dur: 7 },
      ].map((r) => (
        <g key={r.y} style={{ animation: `backdrop-slide ${String(r.dur)}s linear infinite` }}>
          <path d={wave(r.y, r.amp, r.len)} fill="none" stroke={INK} strokeWidth={r.w + 5} strokeLinecap="round" />
          <path d={wave(r.y, r.amp, r.len)} fill="none" stroke={r.col} strokeWidth={r.w} strokeLinecap="round" />
        </g>
      ))}
    </svg>
  )
}

/**
 * Fondo decorativo de la primera pantalla. "stickers" es el fondo actual; los demás son las
 * alternativas en prueba. Decorativo: no recibe clics y se queda quieto con "reducir movimiento".
 */
export function SceneBackdrop({ variant = 'stickers', style }: { variant?: BackdropVariant; style?: CSSProperties }) {
  if (variant === 'stickers') return <StickerField count={16} />
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden scene-dots" style={style}>
      {variant === 'ondas' ? <Ondas /> : null}
      {variant === 'publico' ? <Publico /> : null}
      {variant === 'conexiones' ? <Conexiones /> : null}
      {variant === 'pixeles' ? <Pixeles /> : null}
      {variant === 'chat' ? <Chat /> : null}
      {variant === 'confeti' ? <Confeti /> : null}
      {variant === 'corazones' ? <Corazones /> : null}
      {variant === 'cintas' ? <Cintas /> : null}
    </div>
  )
}
