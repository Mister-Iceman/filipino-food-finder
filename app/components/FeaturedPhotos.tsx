'use client'

// Photo hero for a paid Featured listing: the owner's first approved photo
// fills the top of the listing card, with up to 4 more as thumbnails. Tapping
// any of them opens the full-screen viewer to swipe through all (up to 5).
//
// Preview check: on a *.vercel.app preview (never on the real domain), adding
// ?demo=featured to a listing's address shows sample photos, so the layout
// can be checked before any real Featured listing exists.

import { useEffect, useState } from 'react'
import PhotoLightbox, { type LightboxPhoto } from './PhotoLightbox'

type Photo = { url: string; caption: string | null }

const DEMO_PHOTOS: Photo[] = [
  { url: '/images/sample-gallery/1-manila-kitchen.jpg', caption: 'Sample photo (preview only)' },
  { url: '/images/sample-gallery/2-arroz-caldo.jpg', caption: 'Sample photo (preview only)' },
  { url: '/images/sample-gallery/3-bulalo.jpg', caption: 'Sample photo (preview only)' },
  { url: '/images/sample-gallery/4-kare-kare.jpg', caption: 'Sample photo (preview only)' },
  { url: '/images/sample-gallery/5-sinigang.jpg', caption: 'Sample photo (preview only)' },
]

export default function FeaturedPhotos({
  photos,
  name,
  featured,
}: {
  photos: Photo[]
  name: string
  featured: boolean
}) {
  const [demo, setDemo] = useState(false)
  const [open, setOpen] = useState(false)
  const [start, setStart] = useState(0)

  useEffect(() => {
    const host = window.location.hostname
    const isPreview = host.endsWith('.vercel.app') || host === 'localhost'
    if (isPreview && new URLSearchParams(window.location.search).get('demo') === 'featured') setDemo(true)
  }, [])

  const list = (demo ? DEMO_PHOTOS : photos).slice(0, 5)
  if ((!featured && !demo) || list.length === 0) return null

  const lightboxPhotos: LightboxPhoto[] = list.map((p, i) => ({
    src: p.url,
    alt: `${name} photo ${i + 1}`,
    caption: p.caption ?? undefined,
  }))
  const show = (i: number) => { setStart(i); setOpen(true) }

  return (
    <div className="-mx-8 -mt-8 mb-6">
      <button
        type="button"
        onClick={() => show(0)}
        aria-label={`Open ${list.length} photos of ${name}`}
        className="group relative block w-full overflow-hidden rounded-t-xl cursor-zoom-in"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={list[0].url}
          alt={`${name} photo 1`}
          className="w-full h-56 sm:h-72 object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <span className="absolute top-3 left-3 bg-amber-500 text-white text-xs font-bold uppercase tracking-wide px-2.5 py-1 rounded shadow">
          ⭐ Featured
        </span>
        {list.length > 1 && (
          <span className="absolute bottom-3 right-3 text-xs font-semibold px-2.5 py-1 rounded-full bg-black/65 text-white">
            📷 {list.length} photos · tap to view
          </span>
        )}
      </button>

      {list.length > 1 && (
        <div className="flex gap-2 px-8 pt-3">
          {list.slice(1).map((p, i) => (
            <button
              key={p.url}
              type="button"
              onClick={() => show(i + 1)}
              aria-label={`Open photo ${i + 2}`}
              className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 overflow-hidden rounded-lg border border-gray-200 hover:opacity-90"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}

      <PhotoLightbox photos={lightboxPhotos} open={open} startIndex={start} title={name} onClose={() => setOpen(false)} />
    </div>
  )
}
