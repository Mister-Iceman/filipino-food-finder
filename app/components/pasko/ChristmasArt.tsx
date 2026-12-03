import type { ReactNode } from 'react'

// Hand-drawn Filipino Christmas graphics for the Pasko page. Every shape here
// is our own SVG, so there are no image rights to clear and nothing to load.

type ParolProps = {
  size?: number
  color?: string
  accent?: string
  glow?: boolean
  className?: string
  title?: string
}

// Five-point star points around (cx, cy).
function starPoints(cx: number, cy: number, outer: number, inner: number) {
  const pts: string[] = []
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner
    const a = (Math.PI / 5) * i - Math.PI / 2
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`)
  }
  return pts.join(' ')
}

// The parol: a five-point star lantern with a ring in the middle and two
// long paper tails.
export function Parol({ size = 120, color = '#CE1126', accent = '#FCD116', glow = true, className, title }: ParolProps) {
  const id = `glow-${color.replace('#', '')}-${accent.replace('#', '')}`
  return (
    <svg
      viewBox="0 0 120 170"
      width={size}
      height={(size * 170) / 120}
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title ? <title>{title}</title> : null}
      <defs>
        <radialGradient id={id} cx="50%" cy="40%" r="50%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.55" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </radialGradient>
      </defs>
      {glow ? <circle cx="60" cy="58" r="58" fill={`url(#${id})`} /> : null}
      {/* tails */}
      <path d="M48 92 C44 115 52 132 40 166" stroke={accent} strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M72 92 C76 115 68 132 80 166" stroke={color} strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M60 96 C60 118 60 138 60 160" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* star */}
      <polygon points={starPoints(60, 58, 50, 22)} fill={color} stroke={accent} strokeWidth="3" strokeLinejoin="round" />
      <polygon points={starPoints(60, 58, 34, 15)} fill={accent} opacity="0.9" />
      <circle cx="60" cy="58" r="13" fill="#ffffff" stroke={color} strokeWidth="3" />
      <circle cx="60" cy="58" r="6" fill={color} />
      {/* capiz dots */}
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (Math.PI * 2 * i) / 5 - Math.PI / 2
        return <circle key={i} cx={60 + 40 * Math.cos(a)} cy={58 + 40 * Math.sin(a)} r="3" fill="#ffffff" opacity="0.9" />
      })}
    </svg>
  )
}

// A line of parols hanging from a curved string, for the hero.
export function ParolGarland({ className }: { className?: string }) {
  const lanterns = [
    { x: 40, y: 34, s: 0.5, c: '#CE1126', a: '#FCD116' },
    { x: 170, y: 58, s: 0.62, c: '#0038A8', a: '#FCD116' },
    { x: 310, y: 70, s: 0.72, c: '#FCD116', a: '#CE1126' },
    { x: 450, y: 70, s: 0.72, c: '#CE1126', a: '#FCD116' },
    { x: 590, y: 58, s: 0.62, c: '#0E7C3A', a: '#FCD116' },
    { x: 720, y: 34, s: 0.5, c: '#0038A8', a: '#FCD116' },
  ]
  return (
    <svg viewBox="0 0 800 200" className={className} aria-hidden="true" preserveAspectRatio="xMidYMin meet">
      <path d="M0 10 Q400 110 800 10" stroke="#FCD116" strokeOpacity="0.7" strokeWidth="2" fill="none" />
      {lanterns.map((l, i) => (
        <g key={i} transform={`translate(${l.x - 60 * l.s} ${l.y - 8 * l.s}) scale(${l.s})`}>
          <line x1="60" y1="-30" x2="60" y2="10" stroke="#FCD116" strokeOpacity="0.7" strokeWidth="2" />
          <Parolshape color={l.c} accent={l.a} />
        </g>
      ))}
    </svg>
  )
}

// Same star as Parol, drawn inside another SVG.
function Parolshape({ color, accent }: { color: string; accent: string }) {
  return (
    <g>
      <path d="M48 92 C44 115 52 132 40 166" stroke={accent} strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M72 92 C76 115 68 132 80 166" stroke={color} strokeWidth="5" fill="none" strokeLinecap="round" />
      <circle cx="60" cy="58" r="56" fill={accent} opacity="0.12" />
      <polygon points={starPoints(60, 58, 50, 22)} fill={color} stroke={accent} strokeWidth="3" strokeLinejoin="round" />
      <polygon points={starPoints(60, 58, 34, 15)} fill={accent} opacity="0.9" />
      <circle cx="60" cy="58" r="13" fill="#ffffff" stroke={color} strokeWidth="3" />
      <circle cx="60" cy="58" r="6" fill={color} />
    </g>
  )
}

// Twinkling dots for a night sky background.
export function StarField({ className }: { className?: string }) {
  const stars = Array.from({ length: 40 }, (_, i) => ({
    x: (i * 137.5) % 800,
    y: (i * 61.8) % 300,
    r: (i % 3) + 0.8,
  }))
  return (
    <svg viewBox="0 0 800 300" className={className} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#FCD116" opacity={0.25 + (i % 4) * 0.15} />
      ))}
    </svg>
  )
}

// The belen: the Nativity scene under the star.
export function Belen({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 160" className={className} role="img">
      <title>Belen, the Nativity scene</title>
      <polygon points={starPoints(120, 22, 16, 7)} fill="#FCD116" />
      <path d="M120 38 L120 52" stroke="#FCD116" strokeWidth="2" opacity="0.6" />
      {/* nipa hut stable */}
      <polygon points="40,78 120,40 200,78" fill="#8B5A2B" />
      <polygon points="50,76 120,46 190,76" fill="#C68B4E" />
      <rect x="58" y="76" width="124" height="70" fill="#7A4A21" opacity="0.25" />
      <line x1="60" y1="76" x2="60" y2="148" stroke="#7A4A21" strokeWidth="5" />
      <line x1="180" y1="76" x2="180" y2="148" stroke="#7A4A21" strokeWidth="5" />
      {/* Mary */}
      <path d="M86 146 C84 120 88 104 96 98 C104 104 108 120 106 146 Z" fill="#0038A8" />
      <circle cx="96" cy="94" r="8" fill="#E8C39E" />
      <path d="M86 98 C88 84 104 84 106 98" fill="#0038A8" />
      {/* Joseph */}
      <path d="M134 146 C132 116 136 100 146 94 C156 100 160 116 158 146 Z" fill="#8B5A2B" />
      <circle cx="146" cy="88" r="8" fill="#C99A72" />
      <line x1="164" y1="80" x2="164" y2="146" stroke="#5C3A17" strokeWidth="3" />
      {/* manger */}
      <path d="M104 132 L136 132 L130 146 L110 146 Z" fill="#C68B4E" />
      <ellipse cx="120" cy="130" rx="11" ry="6" fill="#FFF4D6" />
      <circle cx="120" cy="127" r="4" fill="#E8C39E" />
      <ellipse cx="120" cy="124" rx="12" ry="3" fill="#FCD116" opacity="0.5" />
      <line x1="30" y1="148" x2="210" y2="148" stroke="#5C3A17" strokeWidth="3" />
    </svg>
  )
}

// ---- Food illustrations for the Noche Buena table ----

type FoodProps = { className?: string }

function Plate({ children }: { children: ReactNode }) {
  return (
    <>
      <ellipse cx="60" cy="72" rx="52" ry="16" fill="#000" opacity="0.08" />
      <ellipse cx="60" cy="66" rx="50" ry="18" fill="#ffffff" stroke="#E5E7EB" strokeWidth="2" />
      {children}
    </>
  )
}

export function Bibingka({ className }: FoodProps) {
  return (
    <svg viewBox="0 0 120 90" className={className} aria-hidden="true">
      <Plate>
        <ellipse cx="60" cy="62" rx="40" ry="13" fill="#2F7D32" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const a = (Math.PI * 2 * i) / 8
          return <ellipse key={i} cx={60 + 38 * Math.cos(a)} cy={62 + 12 * Math.sin(a)} rx="9" ry="4" fill="#43A047" />
        })}
        <ellipse cx="60" cy="56" rx="32" ry="11" fill="#E9B44C" />
        <ellipse cx="60" cy="53" rx="30" ry="9" fill="#F4CD6B" />
        <ellipse cx="50" cy="52" rx="7" ry="3" fill="#ffffff" />
        <ellipse cx="66" cy="50" rx="6" ry="2.5" fill="#D84315" opacity="0.85" />
        <ellipse cx="70" cy="55" rx="5" ry="2" fill="#ffffff" />
        <circle cx="57" cy="48" r="1.5" fill="#fff" />
        <circle cx="62" cy="57" r="1.5" fill="#fff" />
      </Plate>
    </svg>
  )
}

export function PutoBumbong({ className }: FoodProps) {
  return (
    <svg viewBox="0 0 120 90" className={className} aria-hidden="true">
      <Plate>
        <path d="M22 66 Q60 44 98 66 Q60 78 22 66 Z" fill="#43A047" />
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${30 + i * 10} ${50 + i * 4}) rotate(-12)`}>
            <rect x="0" y="0" width="52" height="9" rx="4.5" fill="#6A1B9A" />
            <rect x="0" y="0" width="52" height="3" rx="1.5" fill="#8E24AA" />
            <circle cx="12" cy="1" r="1.2" fill="#fff" />
            <circle cx="30" cy="1" r="1.2" fill="#fff" />
            <circle cx="42" cy="2" r="1.2" fill="#fff" />
            <rect x="8" y="-2" width="34" height="2.5" rx="1" fill="#C68B4E" opacity="0.8" />
          </g>
        ))}
      </Plate>
    </svg>
  )
}

export function Hamon({ className }: FoodProps) {
  return (
    <svg viewBox="0 0 120 90" className={className} aria-hidden="true">
      <Plate>
        <path d="M28 62 C22 40 46 24 70 30 C92 36 100 56 86 66 C70 76 38 76 28 62 Z" fill="#C2410C" />
        <path d="M34 58 C30 42 48 32 68 36 C86 40 92 54 82 62 C68 70 42 70 34 58 Z" fill="#EA7A45" />
        {[0, 1, 2, 3].map((i) => (
          <line key={i} x1={40 + i * 10} y1="38" x2={34 + i * 10} y2="66" stroke="#9A3412" strokeWidth="1.5" opacity="0.6" />
        ))}
        <rect x="88" y="28" width="6" height="22" rx="3" fill="#F5F5F4" transform="rotate(35 91 39)" />
        <circle cx="54" cy="46" r="2" fill="#FCD116" />
        <circle cx="66" cy="52" r="2" fill="#FCD116" />
      </Plate>
    </svg>
  )
}

export function QuesoDeBola({ className }: FoodProps) {
  return (
    <svg viewBox="0 0 120 90" className={className} aria-hidden="true">
      <Plate>
        <circle cx="60" cy="44" r="26" fill="#C62828" />
        <path d="M60 44 L86 44 A26 26 0 0 1 72 67 Z" fill="#FDD835" />
        <path d="M60 44 L86 44 A26 26 0 0 1 72 67 Z" fill="none" stroke="#C62828" strokeWidth="2" />
        <circle cx="50" cy="36" r="5" fill="#ffffff" opacity="0.25" />
        <path d="M44 18 Q60 10 76 18" stroke="#FCD116" strokeWidth="2" fill="none" />
      </Plate>
    </svg>
  )
}

export function FruitSalad({ className }: FoodProps) {
  return (
    <svg viewBox="0 0 120 90" className={className} aria-hidden="true">
      <ellipse cx="60" cy="76" rx="40" ry="8" fill="#000" opacity="0.08" />
      <path d="M22 44 L98 44 C96 64 82 76 60 76 C38 76 24 64 22 44 Z" fill="#E0F2FE" stroke="#BAE6FD" strokeWidth="2" />
      <ellipse cx="60" cy="44" rx="38" ry="10" fill="#FFF8E1" />
      <circle cx="44" cy="42" r="5" fill="#E53935" />
      <circle cx="58" cy="39" r="4" fill="#7CB342" />
      <rect x="66" y="38" width="8" height="8" rx="2" fill="#FFB300" />
      <circle cx="80" cy="44" r="4" fill="#E53935" />
      <rect x="50" y="44" width="7" height="7" rx="2" fill="#FFF176" />
      <circle cx="36" cy="46" r="3" fill="#8E24AA" />
    </svg>
  )
}

export function Pancit({ className }: FoodProps) {
  return (
    <svg viewBox="0 0 120 90" className={className} aria-hidden="true">
      <Plate>
        <ellipse cx="60" cy="58" rx="38" ry="12" fill="#F2C14E" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path key={i} d={`M${26 + i * 11} ${54 + (i % 2) * 4} q6 -8 12 0 t12 0`} stroke="#D9A23A" strokeWidth="2" fill="none" />
        ))}
        <circle cx="46" cy="52" r="3" fill="#7CB342" />
        <circle cx="70" cy="56" r="3" fill="#E65100" />
        <rect x="56" y="48" width="8" height="4" rx="2" fill="#8D6E63" />
        <circle cx="84" cy="54" r="4" fill="#C0CA33" />
        <path d="M84 50 l3 8" stroke="#827717" strokeWidth="1" />
      </Plate>
    </svg>
  )
}

export function LecheFlan({ className }: FoodProps) {
  return (
    <svg viewBox="0 0 120 90" className={className} aria-hidden="true">
      <Plate>
        <path d="M34 62 L40 36 L80 36 L86 62 Z" fill="#FBC02D" />
        <ellipse cx="60" cy="36" rx="20" ry="6" fill="#8D4E0B" />
        <path d="M40 38 Q38 48 42 52" stroke="#8D4E0B" strokeWidth="3" fill="none" />
        <path d="M80 38 Q82 50 78 54" stroke="#8D4E0B" strokeWidth="3" fill="none" />
        <ellipse cx="60" cy="64" rx="34" ry="6" fill="#B26A00" opacity="0.6" />
      </Plate>
    </svg>
  )
}

export function Lechon({ className }: FoodProps) {
  return (
    <svg viewBox="0 0 120 90" className={className} aria-hidden="true">
      <Plate>
        <path d="M24 60 C22 42 40 32 62 34 C84 36 98 44 98 56 C98 66 80 70 60 70 C40 70 26 68 24 60 Z" fill="#A0522D" />
        <path d="M30 56 C30 44 44 38 62 40 C80 42 92 48 92 56" stroke="#D2691E" strokeWidth="4" fill="none" opacity="0.7" />
        <circle cx="90" cy="50" r="2" fill="#3E2723" />
        <ellipse cx="98" cy="56" rx="4" ry="3" fill="#E53935" />
        <path d="M22 54 q-6 -4 -4 -10" stroke="#A0522D" strokeWidth="3" fill="none" />
        <ellipse cx="36" cy="66" rx="6" ry="3" fill="#7CB342" />
        <ellipse cx="80" cy="68" rx="6" ry="3" fill="#7CB342" />
      </Plate>
    </svg>
  )
}

export function RoundFruits({ className }: FoodProps) {
  const fruits = [
    ['#E53935', 22, 58], ['#FB8C00', 38, 50], ['#7CB342', 54, 58], ['#8E24AA', 70, 50],
    ['#FDD835', 86, 58], ['#43A047', 98, 48], ['#D81B60', 30, 66], ['#F4511E', 46, 66],
    ['#C0CA33', 62, 68], ['#5E35B1', 78, 66], ['#FFB300', 94, 68], ['#E53935', 60, 42],
  ] as const
  return (
    <svg viewBox="0 0 120 90" className={className} aria-hidden="true">
      <ellipse cx="60" cy="76" rx="50" ry="10" fill="#8D6E63" opacity="0.35" />
      {fruits.map(([c, x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="8" fill={c} />
          <circle cx={x - 2.5} cy={y - 2.5} r="2" fill="#fff" opacity="0.5" />
        </g>
      ))}
    </svg>
  )
}

export function Ensaymada({ className }: FoodProps) {
  return (
    <svg viewBox="0 0 120 90" className={className} aria-hidden="true">
      <Plate>
        <path d="M30 60 C28 40 44 30 60 30 C76 30 92 40 90 60 Z" fill="#E6A04B" />
        <path d="M34 56 C34 42 46 34 60 34 C74 34 86 42 86 56" stroke="#C9822F" strokeWidth="2" fill="none" />
        <path d="M44 52 C44 44 52 40 60 40 C68 40 76 44 76 52" stroke="#C9822F" strokeWidth="2" fill="none" />
        <path d="M34 44 C40 32 80 32 86 44" fill="#FFF8E1" opacity="0.95" />
        {[40, 48, 56, 64, 72, 80].map((x, i) => (
          <rect key={i} x={x} y={36 + (i % 2) * 3} width="4" height="2" rx="1" fill="#FDD835" />
        ))}
      </Plate>
    </svg>
  )
}

export const FOOD_ART = {
  bibingka: Bibingka,
  'puto-bumbong': PutoBumbong,
  hamon: Hamon,
  'queso-de-bola': QuesoDeBola,
  'fruit-salad': FruitSalad,
  pancit: Pancit,
  'leche-flan': LecheFlan,
  lechon: Lechon,
  'round-fruits': RoundFruits,
  ensaymada: Ensaymada,
} as const

export type FoodArtKey = keyof typeof FOOD_ART
