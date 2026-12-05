'use client'

import { useEffect, useRef, useState } from 'react'
import { PRODUCTS, type Market } from '@/lib/advertising/packages'
import type { InterestPrefill } from './Recommender'
import type { AdTheme } from './theme'

type Status = { kind: 'idle' } | { kind: 'sending' } | { kind: 'done' } | { kind: 'error'; message: string }

const input = 'mt-1 block w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-gray-900 focus:outline-none focus-visible:ring-4'

/**
 * Advertising interest registration. Non-binding: no payment, no account.
 * Posts to this site's /api/advertise/interest route, which validates on the
 * server and never exposes other people's submissions.
 */
export default function InterestForm({ theme }: { theme: AdTheme }) {
  const formRef = useRef<HTMLFormElement>(null)
  const startedAt = useRef<number>(0)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const [pkg, setPkg] = useState('not_sure')
  const [market, setMarket] = useState<Market>('US')
  const [region, setRegion] = useState('')
  const [city, setCity] = useState('')
  const [count, setCount] = useState(1)
  const [community, setCommunity] = useState(false)
  const [site, setSite] = useState<'ffnm' | 'fenm' | 'both'>(theme.site)

  useEffect(() => {
    startedAt.current = Date.now()
    function onPrefill(e: Event) {
      const d = (e as CustomEvent<InterestPrefill>).detail ?? {}
      if (d.package) {
        setPkg(d.package)
        const p = PRODUCTS.find((x) => x.id === d.package)
        if (p) setSite((s) => (s === 'both' ? 'both' : p.site))
      }
      if (d.market) setMarket(d.market)
      if (d.region !== undefined) setRegion(d.region)
      if (d.city !== undefined) setCity(d.city)
      if (d.count) setCount(d.count)
      if (d.community !== undefined) setCommunity(d.community)
    }
    function onClick(e: MouseEvent) {
      const a = (e.target as HTMLElement | null)?.closest?.('a.ad-register-link[data-package]') as HTMLAnchorElement | null
      if (a?.dataset.package) onPrefill(new CustomEvent('x', { detail: { package: a.dataset.package } }))
    }
    window.addEventListener('ad-interest-prefill', onPrefill)
    document.addEventListener('click', onClick)
    return () => {
      window.removeEventListener('ad-interest-prefill', onPrefill)
      document.removeEventListener('click', onClick)
    }
  }, [])

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const body = Object.fromEntries(fd.entries())
    setStatus({ kind: 'sending' })
    try {
      const res = await fetch('/api/advertise/interest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...body, elapsed_ms: startedAt.current ? Date.now() - startedAt.current : 0 }),
      })
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string }
      if (res.ok && json.ok) {
        setStatus({ kind: 'done' })
        formRef.current?.reset()
      } else {
        setStatus({ kind: 'error', message: json.error ?? 'Something went wrong. Please try again.' })
      }
    } catch {
      setStatus({ kind: 'error', message: 'We could not send your registration. Please check your connection and try again.' })
    }
  }

  if (status.kind === 'done') {
    return (
      <div role="status" className="rounded-2xl bg-white p-8 text-center shadow-sm" style={{ border: `2px solid ${theme.primary}` }}>
        <p className="text-3xl" aria-hidden="true">🎉</p>
        <h3 className="mt-2 text-xl font-bold" style={{ color: theme.ink }}>Thank you, you&apos;re on the list.</h3>
        <p className="mt-2 text-sm text-gray-700">
          We&apos;ll email you when paid advertising opens{market === 'CA' ? ' in Canada' : ''}. Nothing has been charged and you have not committed to anything.
        </p>
        <button type="button" onClick={() => setStatus({ kind: 'idle' })} className="mt-4 text-sm font-semibold underline" style={{ color: theme.primary }}>
          Register another business or event
        </button>
      </div>
    )
  }

  const showCommunity = site !== 'ffnm'
  const regionWord = market === 'CA' ? 'Province' : 'State'

  return (
    <form ref={formRef} onSubmit={submit} noValidate={false} className="rounded-2xl bg-white p-6 shadow-sm" style={{ border: '1px solid #E5E7EB' }} aria-describedby="interest-note">
      <p id="interest-note" className="mb-4 text-sm text-gray-600">
        Free and non-binding. Nothing is charged. We use your details only to reply to you and to tell you when paid advertising opens.
      </p>

      {/* Spam trap: people never see or fill this */}
      <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
        <label>Leave this empty<input type="text" name="company_website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <input type="hidden" name="site" value={theme.site} />

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold text-gray-800">
          Your name <span aria-hidden="true" style={{ color: theme.accent }}>*</span>
          <input name="name" required maxLength={100} autoComplete="name" className={input} />
        </label>
        <label className="text-sm font-semibold text-gray-800">
          Email <span aria-hidden="true" style={{ color: theme.accent }}>*</span>
          <input name="email" type="email" required maxLength={200} autoComplete="email" className={input} />
        </label>
        <label className="text-sm font-semibold text-gray-800">
          Business, event or organization <span aria-hidden="true" style={{ color: theme.accent }}>*</span>
          <input name="organization" required maxLength={150} className={input} />
        </label>
        <label className="text-sm font-semibold text-gray-800">
          Website or listing link (optional)
          <input name="website" type="url" maxLength={300} placeholder="https://" className={input} />
        </label>
        <label className="text-sm font-semibold text-gray-800">
          Country <span aria-hidden="true" style={{ color: theme.accent }}>*</span>
          <select name="market" value={market} onChange={(e) => setMarket(e.target.value as Market)} className={input}>
            <option value="US">United States</option>
            <option value="CA">Canada</option>
          </select>
        </label>
        <label className="text-sm font-semibold text-gray-800">
          {regionWord} (optional)
          <input name="region" value={region} onChange={(e) => setRegion(e.target.value)} maxLength={60} className={input} />
        </label>
        <label className="text-sm font-semibold text-gray-800">
          City (optional)
          <input name="city" value={city} onChange={(e) => setCity(e.target.value)} maxLength={80} className={input} />
        </label>
        <label className="text-sm font-semibold text-gray-800">
          Interested in
          <select name="sites" value={site} onChange={(e) => setSite(e.target.value as typeof site)} className={input}>
            <option value="ffnm">Filipino Food Near Me</option>
            <option value="fenm">Filipino Events Near Me</option>
            <option value="both">Both websites</option>
          </select>
        </label>
        <label className="text-sm font-semibold text-gray-800">
          Package
          <select name="package" value={pkg} onChange={(e) => setPkg(e.target.value)} className={input}>
            <option value="not_sure">Not sure yet</option>
            <optgroup label="Filipino Food Near Me">
              {PRODUCTS.filter((p) => p.site === 'ffnm').map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </optgroup>
            <optgroup label="Filipino Events Near Me">
              {PRODUCTS.filter((p) => p.site === 'fenm').map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </optgroup>
            <option value="seasonal">Seasonal sponsorship (e.g. Pasko)</option>
          </select>
        </label>
        <label className="text-sm font-semibold text-gray-800">
          How many locations or events?
          <input name="count" type="number" min={1} max={50} value={count} onChange={(e) => setCount(Number(e.target.value) || 1)} className={input} />
        </label>
      </div>

      {showCommunity && (
        <label className="mt-4 flex items-start gap-2 text-sm text-gray-800">
          <input name="community" type="checkbox" value="yes" checked={community} onChange={(e) => setCommunity(e.target.checked)} className="mt-1" />
          <span>We&apos;d like to apply for the community rate (nonprofit, church, student or noncommercial cultural organization). We&apos;ll check eligibility later, during review.</span>
        </label>
      )}

      <label className="mt-4 block text-sm font-semibold text-gray-800">
        Anything we should know? (optional)
        <textarea name="message" rows={3} maxLength={1000} className={input} />
      </label>

      {market === 'CA' && (
        <p className="mt-4 rounded-xl px-3 py-2 text-sm" style={{ background: '#FEF3C7', color: '#78350F' }}>
          Paid advertising is not yet available in Canada. You can still register, and we&apos;ll contact you when it opens.
        </p>
      )}

      <div aria-live="polite" className="mt-4 min-h-[1.25rem] text-sm">
        {status.kind === 'error' && <p role="alert" style={{ color: theme.accent }}>{status.message}</p>}
      </div>

      <button
        type="submit"
        disabled={status.kind === 'sending'}
        className="mt-2 w-full rounded-xl px-4 py-3 font-bold text-white disabled:opacity-60 focus:outline-none focus-visible:ring-4 sm:w-auto"
        style={{ background: theme.primary }}
      >
        {status.kind === 'sending' ? 'Sending…' : 'Get notified when advertising opens'}
      </button>
      <p className="mt-3 text-xs leading-relaxed text-gray-500">
        We keep your registration securely and use it only to reply to you and to email you about advertising on {theme.siteName} and {theme.otherSiteName}. Reply &ldquo;unsubscribe&rdquo; to any of our emails and we&apos;ll stop. See our <a href={theme.privacyPath} className="underline">Privacy Policy</a>.
      </p>
    </form>
  )
}
