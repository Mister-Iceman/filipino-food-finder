'use client'

import { useState } from 'react'
import { product } from '@/lib/advertising/packages'
import type { AdTheme } from './theme'

type Layout = 'home_local' | 'home_region' | 'search' | 'city' | 'state' | 'gallery' | 'article' | 'headliner'
type Scene = { id: Layout; title: string; packages: string[]; body: string }

const FFNM_SCENES: Scene[] = [
  { id: 'home_local', title: 'Homepage: Near You', packages: ['ffnm_local_hero', 'ffnm_regional_spotlight', 'ffnm_regional_kb'], body: 'A sponsored section on the homepage for visitors browsing your area.' },
  { id: 'home_region', title: 'Homepage: Across Your State', packages: ['ffnm_regional_spotlight', 'ffnm_regional_kb'], body: 'A separate homepage section for visitors browsing anywhere in your state or province.' },
  { id: 'search', title: 'Local directory search', packages: ['ffnm_local_hero', 'ffnm_regional_spotlight', 'ffnm_regional_kb'], body: 'A labeled sponsored row above or beside the normal results. Normal results keep their order.' },
  { id: 'city', title: 'City guide', packages: ['ffnm_local_hero', 'ffnm_regional_spotlight', 'ffnm_regional_kb'], body: 'A sponsored section on your city guide, kept apart from the editorial Most Memorable Bites picks.' },
  { id: 'state', title: 'Statewide discovery', packages: ['ffnm_regional_spotlight', 'ffnm_regional_kb'], body: 'A labeled statewide section on state and discovery pages, so distant businesses never look nearby.' },
  { id: 'gallery', title: 'Five-photo gallery', packages: ['ffnm_local_hero', 'ffnm_regional_spotlight', 'ffnm_regional_kb'], body: 'Your sponsored card opens a gallery of up to five photos.' },
  { id: 'article', title: 'Food & Culture article', packages: ['ffnm_regional_kb'], body: 'A labeled sponsor spot next to one relevant Cultural Knowledge Base article. The article itself does not change.' },
]

const FENM_SCENES: Scene[] = [
  { id: 'home_local', title: 'Homepage: Near You', packages: ['fenm_local_boost', 'fenm_regional_spotlight', 'fenm_headliner'], body: 'A sponsored section on the homepage for visitors browsing near your event.' },
  { id: 'home_region', title: 'Homepage: Across Your State', packages: ['fenm_regional_spotlight', 'fenm_headliner'], body: 'A separate homepage section for visitors browsing anywhere in your state or province.' },
  { id: 'search', title: 'Local event search', packages: ['fenm_local_boost', 'fenm_regional_spotlight', 'fenm_headliner'], body: 'A labeled sponsored row on event search results. Normal results keep their order.' },
  { id: 'city', title: 'City events page', packages: ['fenm_local_boost', 'fenm_regional_spotlight', 'fenm_headliner'], body: 'A sponsored section on the events page for your city.' },
  { id: 'state', title: 'Statewide event discovery', packages: ['fenm_regional_spotlight', 'fenm_headliner'], body: 'A labeled statewide section on state and discovery pages.' },
  { id: 'gallery', title: 'Three-photo gallery', packages: ['fenm_local_boost', 'fenm_regional_spotlight', 'fenm_headliner'], body: 'Your sponsored event card opens a gallery of up to three photos.' },
  { id: 'headliner', title: 'Top Homepage Spotlight', packages: ['fenm_headliner'], body: 'A dedicated premium homepage position: one Headliner per country during overlapping dates.' },
]

const ILLUSTRATIONS = [
  'linear-gradient(135deg,#F59E0B,#B45309)',
  'linear-gradient(135deg,#7C3AED,#4C1D95)',
  'linear-gradient(135deg,#10B981,#047857)',
  'linear-gradient(135deg,#EF4444,#991B1B)',
  'linear-gradient(135deg,#3B82F6,#1E3A8A)',
]
const EMOJI_FOOD = ['🍲', '🍰', '🥟', '🍢', '🍮']
const EMOJI_EVENT = ['🎉', '💃', '🎶', '🏮', '🎤']

function Sponsored({ theme }: { theme: AdTheme }) {
  return (
    <span className="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide" style={{ background: theme.gold, color: theme.ink }}>
      Sponsored
    </span>
  )
}

function Photo({ i, site, className = '' }: { i: number; site: AdTheme['site']; className?: string }) {
  const emoji = (site === 'ffnm' ? EMOJI_FOOD : EMOJI_EVENT)[i % 5]
  return (
    <div aria-hidden="true" className={`flex items-center justify-center rounded-lg text-2xl ${className}`} style={{ background: ILLUSTRATIONS[i % 5] }}>
      {emoji}
    </div>
  )
}

function AdCard({ theme, i = 0, label, compact = false, wide = false }: { theme: AdTheme; i?: number; label?: string; compact?: boolean; wide?: boolean }) {
  const food = theme.site === 'ffnm'
  const names = food
    ? ["Lola Nena's Kitchen", 'Ube Bliss Bakeshop', 'Kusina sa Kanto', 'Silog Station', 'Bahay Kubo Grill']
    : ['Fiesta sa Parke', 'Sinulog Night Dance', 'Parol Lantern Workshop', 'Kapwa Film Night', 'Barrio Fiesta Market']
  const lines = food
    ? ['Filipino comfort food · Glendale, CA', 'Ube pastries · Burbank, CA', 'Kamayan dinners · Pasadena, CA', 'Silog all day · San Diego, CA', 'Grilled favorites · Sacramento, CA']
    : ['Sat, Jun 13 · Glendale, CA', 'Fri, Jul 10 · Burbank, CA', 'Sun, Aug 2 · Pasadena, CA', 'Sun, Dec 6 · San Diego, CA', 'Sat, Sep 19 · Sacramento, CA']
  return (
    <div
      className={`rounded-xl bg-white p-2 shadow-sm ${wide ? 'flex gap-3' : ''}`}
      style={{ outline: `2px dashed ${theme.accent}`, outlineOffset: 2 }}
    >
      <Photo i={i} site={theme.site} className={wide ? 'h-16 w-20 shrink-0' : compact ? 'h-12 w-full' : 'h-20 w-full'} />
      <div className={wide ? '' : 'mt-1.5'}>
        <div className="flex items-center gap-1.5">
          <Sponsored theme={theme} />
          <span className="text-[10px] text-gray-500">Sample</span>
        </div>
        <p className="mt-0.5 text-xs font-bold text-gray-900">{names[i % 5]}</p>
        <p className="text-[10px] text-gray-500">{lines[i % 5]}</p>
        {label && <p className="mt-0.5 text-[10px] font-semibold" style={{ color: theme.accent }}>{label}</p>}
      </div>
    </div>
  )
}

function Organic({ n = 3, cols = 1 }: { n?: number; cols?: number }) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))` }}>
      {Array.from({ length: n }).map((_, k) => (
        <div key={k} className="rounded-lg border border-gray-200 bg-white p-2">
          <div className="h-2 w-3/4 rounded bg-gray-200" />
          <div className="mt-1.5 h-2 w-1/2 rounded bg-gray-100" />
        </div>
      ))}
    </div>
  )
}

function SectionLabel({ children, theme }: { children: React.ReactNode; theme: AdTheme }) {
  return <p className="mb-1.5 text-[11px] font-bold" style={{ color: theme.ink }}>{children}</p>
}

function SceneBody({ scene, theme, mobile }: { scene: Layout; theme: AdTheme; mobile: boolean }) {
  const cols = mobile ? 1 : 2
  const thing = theme.site === 'ffnm' ? 'places' : 'events'
  switch (scene) {
    case 'home_local':
      return (
        <>
          <div className="mb-3 rounded-lg p-3 text-white" style={{ background: theme.ink }}>
            <p className="text-xs font-bold">{theme.siteName}</p>
            <div className="mt-2 h-5 rounded bg-white/90" />
          </div>
          <SectionLabel theme={theme}>Sponsored near you · Glendale, CA</SectionLabel>
          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))` }}>
            <AdCard theme={theme} i={0} label="Your ad here" />
            {!mobile && <AdCard theme={theme} i={1} />}
          </div>
          <SectionLabel theme={theme}><span className="mt-3 block">Popular {thing} (not sponsored)</span></SectionLabel>
          <Organic n={mobile ? 2 : 4} cols={cols} />
        </>
      )
    case 'home_region':
      return (
        <>
          <SectionLabel theme={theme}>Sponsored near you</SectionLabel>
          <Organic n={1} />
          <div className="my-3 rounded-lg p-2" style={{ background: theme.tint }}>
            <SectionLabel theme={theme}>Sponsored across California</SectionLabel>
            <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${mobile ? 1 : 3}, minmax(0,1fr))` }}>
              <AdCard theme={theme} i={1} label="Your ad here" compact />
              {!mobile && <AdCard theme={theme} i={3} compact />}
              {!mobile && <AdCard theme={theme} i={4} compact />}
            </div>
          </div>
          <Organic n={2} cols={cols} />
        </>
      )
    case 'search':
      return (
        <>
          <div className="mb-3 rounded-lg border border-gray-300 bg-white p-2 text-[11px] text-gray-500">🔎 {theme.site === 'ffnm' ? 'Filipino food in Glendale, CA' : 'Events near Glendale, CA'}</div>
          <SectionLabel theme={theme}>Sponsored</SectionLabel>
          <AdCard theme={theme} i={0} label="Your ad here" wide />
          <SectionLabel theme={theme}><span className="mt-3 block">Results (normal order, not affected by ads)</span></SectionLabel>
          <Organic n={mobile ? 3 : 4} cols={cols} />
        </>
      )
    case 'city':
      return (
        <>
          <p className="mb-2 text-sm font-bold text-gray-900">{theme.site === 'ffnm' ? 'Filipino food in Glendale, CA' : 'Filipino events in Glendale, CA'}</p>
          {theme.site === 'ffnm' && (
            <>
              <SectionLabel theme={theme}>Most Memorable Bites (editorial picks, never sold)</SectionLabel>
              <Organic n={2} cols={cols} />
            </>
          )}
          <div className="my-3">
            <SectionLabel theme={theme}>Sponsored in Glendale</SectionLabel>
            <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))` }}>
              <AdCard theme={theme} i={2} label="Your ad here" />
              {!mobile && <AdCard theme={theme} i={0} />}
            </div>
          </div>
          <Organic n={2} cols={cols} />
        </>
      )
    case 'state':
      return (
        <>
          <p className="mb-2 text-sm font-bold text-gray-900">{theme.site === 'ffnm' ? 'Filipino food in California' : 'Filipino events in California'}</p>
          <Organic n={2} cols={cols} />
          <div className="my-3 rounded-lg p-2" style={{ background: theme.tint }}>
            <SectionLabel theme={theme}>Sponsored statewide · not necessarily near you</SectionLabel>
            <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))` }}>
              <AdCard theme={theme} i={3} label="Your ad here" />
              {!mobile && <AdCard theme={theme} i={4} />}
            </div>
          </div>
        </>
      )
    case 'gallery': {
      const n = theme.site === 'ffnm' ? 5 : 3
      return (
        <>
          <AdCard theme={theme} i={0} label={`Tap to see up to ${n} photos`} wide />
          <div className="mt-3 rounded-lg bg-gray-900 p-2">
            <Photo i={0} site={theme.site} className="h-28 w-full" />
            <div className="mt-2 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${n}, minmax(0,1fr))` }}>
              {Array.from({ length: n }).map((_, k) => <Photo key={k} i={k} site={theme.site} className="h-8 w-full text-base" />)}
            </div>
            <p className="mt-1.5 text-center text-[10px] text-white/70">{`Photo 1 of ${n} · swipe for more`}</p>
          </div>
        </>
      )
    }
    case 'article':
      return (
        <div className={mobile ? '' : 'grid grid-cols-3 gap-3'}>
          <div className={mobile ? '' : 'col-span-2'}>
            <p className="text-sm font-bold text-gray-900">The story of kare-kare</p>
            <p className="mb-2 text-[10px] text-gray-500">Cultural Knowledge Base · editorial article</p>
            <div className="space-y-1.5">
              {Array.from({ length: 6 }).map((_, k) => <div key={k} className="h-2 rounded bg-gray-200" style={{ width: `${95 - k * 6}%` }} />)}
            </div>
          </div>
          <div className={mobile ? 'mt-3' : ''}>
            <SectionLabel theme={theme}>Article sponsor</SectionLabel>
            <AdCard theme={theme} i={2} label="Your ad here" compact />
            <p className="mt-1 text-[10px] text-gray-500">Sponsors do not control the article.</p>
          </div>
        </div>
      )
    case 'headliner':
      return (
        <>
          <div className="rounded-xl p-3 text-white" style={{ background: `linear-gradient(135deg, ${theme.ink}, ${theme.primary})`, outline: `2px dashed ${theme.gold}`, outlineOffset: 2 }}>
            <div className="flex items-center gap-2"><Sponsored theme={theme} /><span className="text-[10px] text-white/80">Top Homepage Spotlight · Sample</span></div>
            <div className={mobile ? 'mt-2' : 'mt-2 flex gap-3'}>
              <Photo i={4} site={theme.site} className={mobile ? 'h-24 w-full' : 'h-24 w-40 shrink-0'} />
              <div className={mobile ? 'mt-2' : ''}>
                <p className="text-sm font-extrabold">Filipino Heritage Night Concert</p>
                <p className="text-[11px] text-white/80">Sat, Aug 15 · Los Angeles, CA</p>
                <span className="mt-2 inline-block rounded px-2 py-1 text-[10px] font-bold" style={{ background: theme.gold, color: theme.ink }}>Your Headliner event here</span>
              </div>
            </div>
          </div>
          <SectionLabel theme={theme}><span className="mt-3 block">Upcoming events (not sponsored)</span></SectionLabel>
          <Organic n={mobile ? 2 : 4} cols={cols} />
        </>
      )
  }
}

export default function PlacementPreviews({ theme }: { theme: AdTheme }) {
  const scenes = theme.site === 'ffnm' ? FFNM_SCENES : FENM_SCENES
  const [active, setActive] = useState<Layout>(scenes[0].id)
  const [mobile, setMobile] = useState(false)
  const scene = scenes.find((s) => s.id === active) ?? scenes[0]

  return (
    <div>
      <p role="note" className="mb-4 rounded-lg px-4 py-3 text-sm font-semibold" style={{ background: '#FEF3C7', color: '#78350F' }}>
        Illustration of planned advertising placement. Paid advertising enrollment is opening soon.
      </p>

      <div role="tablist" aria-label="Advertising positions" className="flex flex-wrap gap-2">
        {scenes.map((s) => (
          <button
            key={s.id}
            role="tab"
            id={`tab-${s.id}`}
            aria-selected={s.id === active}
            aria-controls="placement-panel"
            onClick={() => setActive(s.id)}
            className="rounded-full px-3 py-1.5 text-sm font-semibold focus:outline-none focus-visible:ring-4"
            style={s.id === active ? { background: theme.primary, color: '#fff' } : { background: '#fff', color: theme.ink, border: '1px solid #D1D5DB' }}
          >
            {s.title}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-bold" style={{ color: theme.ink }}>{scene.title}</p>
          <p className="text-sm text-gray-600">{scene.body}</p>
          <p className="mt-1 text-xs text-gray-500">
            Included in: {scene.packages.map((id) => product(id).name).join(', ')}
          </p>
        </div>
        <div role="group" aria-label="Device" className="inline-flex overflow-hidden rounded-lg border border-gray-300">
          {[false, true].map((m) => (
            <button
              key={String(m)}
              aria-pressed={mobile === m}
              onClick={() => setMobile(m)}
              className="px-3 py-1.5 text-sm font-semibold focus:outline-none focus-visible:ring-4"
              style={mobile === m ? { background: theme.ink, color: '#fff' } : { background: '#fff', color: theme.ink }}
            >
              {m ? '📱 Mobile' : '🖥️ Desktop'}
            </button>
          ))}
        </div>
      </div>

      <div id="placement-panel" role="tabpanel" aria-labelledby={`tab-${scene.id}`} className="mt-4 flex justify-center rounded-2xl p-3 sm:p-6" style={{ background: theme.surface }}>
        <div
          className="overflow-hidden bg-gray-50 shadow-lg"
          style={{
            width: mobile ? 300 : '100%',
            maxWidth: mobile ? 300 : 720,
            borderRadius: mobile ? 28 : 12,
            border: mobile ? '8px solid #111827' : '1px solid #D1D5DB',
          }}
        >
          {!mobile && (
            <div className="flex items-center gap-1.5 border-b border-gray-200 bg-gray-100 px-3 py-2">
              <span className="h-2.5 w-2.5 rounded-full bg-red-300" />
              <span className="h-2.5 w-2.5 rounded-full bg-yellow-300" />
              <span className="h-2.5 w-2.5 rounded-full bg-green-300" />
              <span className="ml-2 truncate rounded bg-white px-2 py-0.5 text-[10px] text-gray-500">{theme.domain}</span>
            </div>
          )}
          <div className="p-3" aria-hidden="true">
            <SceneBody scene={scene.id} theme={theme} mobile={mobile} />
          </div>
        </div>
      </div>
      <p className="mt-2 text-xs text-gray-500">
        Sample businesses and events are fictional. Pictures are illustrations, not real photos. The dashed outline marks where an ad would appear.
      </p>
    </div>
  )
}
