'use client'

import { useCallback, useEffect, useState } from 'react'

type Status = {
  mode: 'test' | 'live' | 'off'
  priceCents: number
  regularDollars: number
  featured: { status: 'active' | 'canceling'; current_period_end: string; is_test: boolean } | null
}

export default function FeaturedCard({ token, city }: { token: string; city: string }) {
  const [status, setStatus] = useState<Status | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/owner/featured/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      })
      if (res.ok) setStatus(await res.json())
    } catch {
      // Card stays hidden if status can't load.
    }
  }, [token])

  useEffect(() => {
    load()
  }, [load])

  if (!status) return null
  const price = `$${(status.priceCents / 100).toFixed(0)}`
  const until = status.featured
    ? new Date(status.featured.current_period_end).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })
    : ''

  const start = async () => {
    setBusy(true)
    setError('')
    const res = await fetch('/api/owner/featured/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    })
    const data = await res.json().catch(() => ({}))
    if (res.ok && data.url) {
      window.location.href = data.url
      return
    }
    setError(data.error || 'Something went wrong. Please try again.')
    setBusy(false)
  }

  const cancel = async () => {
    if (!window.confirm('Stop renewing your Featured listing? It stays Featured until the end of the month you paid for.')) return
    setBusy(true)
    setError('')
    const res = await fetch('/api/owner/featured/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) setError(data.error || 'Something went wrong. Please try again.')
    await load()
    setBusy(false)
  }

  return (
    <div className="bg-gradient-to-br from-amber-50 to-white rounded-xl shadow-sm border-2 border-amber-300 p-6">
      {status.featured ? (
        <>
          <p className="text-xs font-bold uppercase tracking-wide text-amber-700 mb-1">⭐ Featured listing</p>
          <h2 className="text-lg font-bold text-gray-900 mb-1">You&apos;re Featured</h2>
          <p className="text-sm text-gray-600 mb-4">
            {status.featured.status === 'canceling'
              ? `Your listing stays Featured until ${until}, then it ends. You won't be charged again.`
              : `Your listing has a Featured badge and sits at the top of the ${city} page. It renews on ${until}.`}
          </p>
          {status.featured.is_test && <p className="mb-3 text-xs text-amber-800">Test payment: not shown on the live site.</p>}
          {status.featured.status === 'active' && (
            <button onClick={cancel} disabled={busy} className="text-sm text-gray-600 underline hover:text-gray-900 disabled:opacity-50">
              Cancel renewal
            </button>
          )}
        </>
      ) : (
        <>
          <p className="text-xs font-bold uppercase tracking-wide text-amber-700 mb-1">⭐ Get Featured</p>
          <h2 className="text-lg font-bold text-gray-900 mb-1">Be the first place people see in {city}</h2>
          <ul className="text-sm text-gray-700 space-y-1 mb-4">
            <li>✅ Top of the {city} page on FilipinoFoodNearMe.org</li>
            <li>✅ Featured badge on your listing</li>
            <li>✅ Monthly, cancel any time from this dashboard</li>
          </ul>
          <p className="mb-4">
            <span className="text-2xl font-bold text-gray-900">{price}</span>
            <span className="text-gray-600">/month</span>{' '}
            <span className="text-sm text-gray-400 line-through">${status.regularDollars}</span>{' '}
            <span className="text-xs font-semibold text-green-700">Founding price</span>
          </p>
          {status.mode === 'off' ? (
            <p className="text-sm text-gray-600">Online payment isn&apos;t switched on yet. Email info@filipinofoodnearme.org to get Featured.</p>
          ) : (
            <button
              onClick={start}
              disabled={busy}
              className="w-full sm:w-auto bg-amber-500 hover:bg-amber-600 text-white font-bold py-3 px-6 rounded-lg disabled:opacity-60"
            >
              {busy ? 'Opening secure checkout…' : `Get Featured for ${price}/month`}
            </button>
          )}
          {status.mode === 'test' && <p className="mt-2 text-xs text-amber-800">Test mode: no real money moves.</p>}
          <p className="mt-2 text-xs text-gray-500">Payments are handled by Stripe. We never see your card number.</p>
        </>
      )}
      {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
    </div>
  )
}
