'use client'

// Full-screen photo viewer: opens on the photo the visitor tapped and lets
// them move through up to 5 photos with the arrows, a swipe, the dots or the
// keyboard (left/right arrows, Escape to close). No outside packages.

import { useCallback, useEffect, useRef, useState } from 'react'

export type LightboxPhoto = { src: string; alt: string; caption?: string }

type Props = {
  photos: LightboxPhoto[]
  open: boolean
  startIndex?: number
  title?: string
  onClose: () => void
}

export default function PhotoLightbox({ photos, open, startIndex = 0, title, onClose }: Props) {
  const list = photos.slice(0, 5)
  const [index, setIndex] = useState(startIndex)
  const touchX = useRef<number | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (open) setIndex(Math.min(startIndex, Math.max(list.length - 1, 0)))
  }, [open, startIndex, list.length])

  const go = useCallback(
    (step: number) => setIndex(i => (i + step + list.length) % list.length),
    [list.length],
  )

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
    }
    document.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [open, go, onClose])

  if (!open || list.length === 0) return null
  const photo = list[index]
  const many = list.length > 1

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title ? `${title} photos` : 'Photos'}
      className="fixed inset-0 z-[100] flex flex-col bg-black/90"
      onClick={onClose}
    >
      <div className="flex items-center justify-between px-4 py-3 text-white" onClick={e => e.stopPropagation()}>
        <p className="text-sm font-semibold truncate pr-4">
          {title}
          {many && <span className="ml-2 font-normal text-white/70">{index + 1} / {list.length}</span>}
        </p>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close photos"
          className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-xl leading-none"
        >
          ×
        </button>
      </div>

      <div
        className="relative flex-1 flex items-center justify-center px-2 sm:px-16 min-h-0"
        onTouchStart={e => { touchX.current = e.touches[0].clientX }}
        onTouchEnd={e => {
          if (touchX.current === null || !many) return
          const dx = e.changedTouches[0].clientX - touchX.current
          touchX.current = null
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={photo.src}
          src={photo.src}
          alt={photo.alt}
          onClick={e => e.stopPropagation()}
          className="max-h-full max-w-full object-contain rounded-lg shadow-2xl select-none"
          draggable={false}
        />
        {many && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={e => { e.stopPropagation(); go(-1) }}
              className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/90 hover:bg-white text-gray-900 text-2xl leading-none shadow"
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={e => { e.stopPropagation(); go(1) }}
              className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/90 hover:bg-white text-gray-900 text-2xl leading-none shadow"
            >
              ›
            </button>
          </>
        )}
      </div>

      <div className="px-4 pt-3 pb-5 text-center text-white" onClick={e => e.stopPropagation()}>
        {photo.caption && <p className="text-sm mb-3 text-white/90">{photo.caption}</p>}
        {many && (
          <div className="flex justify-center gap-2">
            {list.map((p, i) => (
              <button
                key={p.src}
                type="button"
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === index}
                onClick={() => setIndex(i)}
                className={`h-2.5 rounded-full transition-all ${i === index ? 'w-6 bg-white' : 'w-2.5 bg-white/40 hover:bg-white/70'}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
