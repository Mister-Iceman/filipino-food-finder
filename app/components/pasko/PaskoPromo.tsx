import Link from 'next/link'
import { Parol } from './ChristmasArt'

// "Paskong Pinoy" entry points to /pasko: a button in the header (every page),
// a slim strip under the header on phones, and a festive banner at the top of
// the home page. All of them show only from Nov 1 to Jan 10.

export function christmasSeasonRunning(now = new Date()) {
  const mmdd = now.toISOString().slice(5, 10)
  return mmdd >= '11-01' || mmdd <= '01-10'
}

export function PaskoNavButton() {
  return (
    <Link
      href="/pasko"
      aria-label="Paskong Pinoy: Filipino Christmas food guide"
      className="inline-flex items-center gap-1.5 rounded-full font-bold whitespace-nowrap shadow-sm text-sm pl-2 pr-3.5 py-1.5 ring-2 ring-[#FCD116] hover:brightness-110 transition"
      style={{ background: 'linear-gradient(135deg,#CE1126 0%,#7A0A17 100%)', color: '#FFFFFF' }}
    >
      <Parol size={16} glow={false} color="#FCD116" accent="#FFFFFF" />
      Paskong Pinoy
    </Link>
  )
}

export function PaskoRibbon({ className = '' }: { className?: string }) {
  return (
    <Link
      href="/pasko"
      className={`flex items-center justify-center gap-2 px-4 py-1.5 text-xs font-bold text-white ${className}`}
      style={{ background: 'linear-gradient(90deg,#0038A8 0%,#CE1126 100%)' }}
    >
      <span className="text-[#FCD116]" aria-hidden="true">★</span>
      <span>Paskong Pinoy: Christmas food guide</span>
      <span className="text-[#FCD116]" aria-hidden="true">→</span>
    </Link>
  )
}

export function PaskoHomeBanner() {
  if (!christmasSeasonRunning()) return null
  return (
    <Link
      href="/pasko"
      className="group relative block overflow-hidden text-white"
      style={{ background: 'linear-gradient(100deg,#0038A8 0%,#0B1D4D 45%,#7A0A17 80%,#CE1126 100%)' }}
      aria-label="Paskong Pinoy: the Filipino Christmas food guide"
    >
      <span className="absolute inset-x-0 bottom-0 flex h-1" aria-hidden="true">
        <span className="flex-1 bg-[#0038A8]" />
        <span className="flex-1 bg-[#FCD116]" />
        <span className="flex-1 bg-[#CE1126]" />
      </span>
      <span className="absolute inset-0 opacity-40" aria-hidden="true"
        style={{ backgroundImage: 'radial-gradient(#FCD116 1px, transparent 1.5px)', backgroundSize: '28px 28px' }} />
      <div className="relative max-w-7xl mx-auto px-4 py-3 sm:py-4 flex items-center gap-3 sm:gap-5">
        <div className="flex-shrink-0 flex items-end -my-2" aria-hidden="true">
          <Parol size={34} color="#CE1126" accent="#FCD116" />
          <Parol size={24} color="#0038A8" accent="#FCD116" glow={false} className="hidden sm:block -ml-1" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[#FCD116] text-[11px] sm:text-xs font-bold uppercase tracking-[0.2em]">Paskong Pinoy 2026</p>
          <p className="font-bold text-sm sm:text-lg leading-snug">
            Noche Buena, lechon, bibingka and Christmas treats near you
          </p>
        </div>
        <span className="flex-shrink-0 rounded-full bg-[#FCD116] text-[#0B1D4D] font-bold text-xs sm:text-sm px-3 sm:px-5 py-2 shadow group-hover:brightness-105 transition whitespace-nowrap">
          <span className="sm:hidden">See guide →</span>
          <span className="hidden sm:inline">See the Christmas food guide →</span>
        </span>
        <div className="hidden lg:flex flex-shrink-0 items-end -my-2" aria-hidden="true">
          <Parol size={24} color="#FCD116" accent="#CE1126" glow={false} className="-mr-1" />
          <Parol size={34} color="#0038A8" accent="#FCD116" />
        </div>
      </div>
    </Link>
  )
}
