import { Cloud, HeartDeco, Sparkle, StarDeco } from './Deco'

const DECOS = [
  {
    key: 'h1',
    Icon: HeartDeco,
    pos: 'top-[17%] left-[3%] -rotate-12',
    size: 'size-7 sm:size-9',
    color: 'text-k-pink',
    phone: false,
  },
  {
    key: 's1',
    Icon: StarDeco,
    pos: 'top-[14%] right-[4%] rotate-12',
    size: 'size-6 sm:size-8',
    color: 'text-k-butter',
    phone: false,
  },
  {
    key: 'h2',
    Icon: HeartDeco,
    pos: 'top-[44%] right-[3%] rotate-12',
    size: 'size-6 sm:size-8',
    color: 'text-k-lav',
    phone: false,
  },
  {
    key: 's2',
    Icon: StarDeco,
    pos: 'top-[60%] left-[2%] -rotate-6',
    size: 'size-5 sm:size-7',
    color: 'text-k-mint',
    phone: false,
  },
  {
    key: 'h3',
    Icon: HeartDeco,
    pos: 'bottom-[18%] right-[6%] -rotate-6',
    size: 'size-7 sm:size-9',
    color: 'text-k-peach',
    phone: false,
  },
  {
    key: 's3',
    Icon: StarDeco,
    pos: 'bottom-[30%] left-[7%] rotate-[20deg]',
    size: 'size-4 sm:size-6',
    color: 'text-k-butter',
    phone: false,
  },
  { key: 'x1', Icon: Sparkle, pos: 'top-[26%] right-[9%]', size: 'size-5', color: 'text-k-berry/50', phone: true },
  { key: 'x2', Icon: Sparkle, pos: 'top-[74%] left-[12%]', size: 'size-4', color: 'text-k-berry/40', phone: true },
  { key: 'x3', Icon: Sparkle, pos: 'top-[38%] left-[5%]', size: 'size-3', color: 'text-k-butter', phone: true },
  { key: 'x4', Icon: Sparkle, pos: 'bottom-[8%] right-[30%]', size: 'size-4', color: 'text-k-sky', phone: true },
] as const

interface KawaiiSkyProps {
  /** "dia": celular y respaldo del 3D. "suave": panel admin. "noche": pantalla Live (proyector). */
  variant?: 'dia' | 'suave' | 'noche'
}

/**
 * Cielo pastel quieto, sin 3D: degradado con algunas nubes y destellos en los bordes.
 * Es el fondo de las pantallas del celular y del panel (rápido y sin gastar batería), y el
 * respaldo del mundo 3D cuando el navegador no puede dibujarlo.
 */
export function KawaiiSky({ variant = 'dia' }: KawaiiSkyProps) {
  const soft = variant === 'suave'
  const night = variant === 'noche'
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-b ${
        night ? 'from-[#2a1442] via-[#36194d] to-[#4b2a5c]' : 'from-k-lav via-k-bg to-k-butter/50'
      }`}
    >
      <Cloud className={`absolute top-[9%] -left-12 w-44 sm:w-60 ${night ? 'text-paper/8' : 'text-paper/90'}`} />
      <Cloud className={`absolute top-[52%] -right-14 w-48 sm:w-64 ${night ? 'text-paper/6' : 'text-paper/80'}`} />
      {soft || night ? null : (
        <>
          <Cloud className="absolute bottom-[6%] -left-10 w-36 text-k-sky/60 sm:w-48" />
          <Cloud className="absolute top-[30%] -right-8 w-28 text-paper/70 sm:w-40" />
          {/* Adornos en los bordes, separados entre sí: llenan sin taparse ni tapar el contenido.
              En el celular solo los destellos chiquitos: las tarjetas ocupan todo el ancho. */}
          {DECOS.map((d) => (
            <d.Icon
              key={d.key}
              className={`absolute ${d.pos} ${d.size} ${d.color} ${d.phone ? '' : 'hidden sm:block'}`}
            />
          ))}
        </>
      )}
    </div>
  )
}
