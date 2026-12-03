'use client'

import { useEffect, useState } from 'react'

// "N days to Noche Buena", worked out in the visitor's own time zone.
// Renders nothing until it has run in the browser, so the cached page
// never shows a stale count.
export default function ChristmasCountdown() {
  const [label, setLabel] = useState<string | null>(null)

  useEffect(() => {
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const eve = new Date(now.getFullYear(), 11, 24)
    const days = Math.round((eve.getTime() - today.getTime()) / 86400000)
    if (days > 1) setLabel(`${days} days to Noche Buena`)
    else if (days === 1) setLabel('Noche Buena is tomorrow')
    else if (days === 0) setLabel('Maligayang Pasko! Noche Buena is tonight')
    else setLabel('Maligayang Pasko at Manigong Bagong Taon!')
  }, [])

  if (!label) return null
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-[#FCD116] text-[#7A0A17] font-bold px-4 py-1.5 text-sm shadow">
      <span aria-hidden="true">⭐</span>
      {label}
    </span>
  )
}
