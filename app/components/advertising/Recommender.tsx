'use client'

import { useMemo, useState } from 'react'
import {
  FENM_MATRIX, FFNM_MATRIX, LOCAL_RADIUS, cadence, foundingCents, money, type Market, type Product,
} from '@/lib/advertising/packages'
import { recommend, type Promoting, type Reach } from '@/lib/advertising/recommend'
import type { AdTheme } from './theme'

export type InterestPrefill = {
  package?: string
  market?: Market
  region?: string
  city?: string
  count?: number
  community?: boolean
  promoting?: Promoting
}

export function sendToInterestForm(prefill: InterestPrefill) {
  window.dispatchEvent(new CustomEvent<InterestPrefill>('ad-interest-prefill', { detail: prefill }))
  document.getElementById('register')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function coverageText(p: Product): string {
  const r = LOCAL_RADIUS[p.site]
  switch (p.coverage) {
    case 'local': return `Your city plus about ${r.miles} miles (${r.km} km) around it, in the same country`
    case 'regional': return 'Local coverage plus your whole state or province'
    case 'national': return 'One country per campaign (US and Canada are separate)'
    case 'article': return 'One Food & Culture article'
    default: return 'Agreed with you before any payment'
  }
}

function positions(p: Product): string[] {
  const m = p.site === 'ffnm' ? FFNM_MATRIX : FENM_MATRIX
  const own = m.filter((row) => row.values[p.id] === true).map((row) => row.label)
  if (own.length) return own
  if (p.id === 'fenm_community_boost') return FENM_MATRIX.filter((r) => r.values.fenm_local_boost === true).map((r) => r.label)
  if (p.id === 'ffnm_additional_location') return ['Local Hero-level sponsored card for that location']
  return [p.summary]
}

const radio = 'flex cursor-pointer items-center gap-2 rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm has-[:checked]:font-semibold'

export default function Recommender({ theme }: { theme: AdTheme }) {
  const [promoting, setPromoting] = useState<Promoting>(theme.site === 'ffnm' ? 'food_business' : 'event')
  const [market, setMarket] = useState<Market>('US')
  const [region, setRegion] = useState('')
  const [count, setCount] = useState(1)
  const [reach, setReach] = useState<Reach>('nearby')
  const [cultural, setCultural] = useState(false)
  const [bothSites, setBothSites] = useState(false)
  const [community, setCommunity] = useState(false)
  const [override, setOverride] = useState<Product | null>(null)

  const rec = useMemo(
    () => recommend({ promoting, market, count, reach, cultural, bothSites, community }),
    [promoting, market, count, reach, cultural, bothSites, community],
  )
  const chosen = override ?? rec.product
  const founding = foundingCents(chosen, 'USD')
  const regionWord = market === 'CA' ? 'province' : 'state'

  function reset<T>(setter: (v: T) => void) {
    return (v: T) => { setter(v); setOverride(null) }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form className="space-y-5" onSubmit={(e) => e.preventDefault()} aria-label="Find the right package">
        <fieldset>
          <legend className="mb-2 font-semibold text-gray-900">1. What are you promoting?</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {([['food_business', 'A food business'], ['event', 'An event'], ['brand', 'A brand or sponsorship']] as const).map(([v, l]) => (
              <label key={v} className={radio} style={promoting === v ? { borderColor: theme.primary, color: theme.primary } : {}}>
                <input type="radio" name="promoting" value={v} checked={promoting === v} onChange={() => reset(setPromoting)(v)} />
                {l}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 font-semibold text-gray-900">2. Where is it?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="text-sm text-gray-700">
              Country
              <select className="mt-1 block w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5" value={market} onChange={(e) => reset(setMarket)(e.target.value as Market)}>
                <option value="US">United States</option>
                <option value="CA">Canada</option>
              </select>
            </label>
            <label className="text-sm text-gray-700">
              {market === 'CA' ? 'Province' : 'State'} (optional)
              <input className="mt-1 block w-full rounded-xl border border-gray-300 px-3 py-2.5" value={region} maxLength={40} onChange={(e) => setRegion(e.target.value)} placeholder={market === 'CA' ? 'e.g. Ontario' : 'e.g. California'} />
            </label>
          </div>
        </fieldset>

        <label className="block">
          <span className="mb-2 block font-semibold text-gray-900">3. How many {promoting === 'event' ? 'events' : 'locations'}?</span>
          <input type="number" min={1} max={50} value={count} onChange={(e) => reset(setCount)(Number(e.target.value) || 1)} className="w-28 rounded-xl border border-gray-300 px-3 py-2.5" />
        </label>

        <fieldset>
          <legend className="mb-2 font-semibold text-gray-900">4. Who do you want to reach?</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {([['nearby', 'People nearby'], ['state', `People across my ${regionWord}`], ['national', 'A national audience']] as const).map(([v, l]) => (
              <label key={v} className={radio} style={reach === v ? { borderColor: theme.primary, color: theme.primary } : {}}>
                <input type="radio" name="reach" value={v} checked={reach === v} onChange={() => reset(setReach)(v)} />
                {l}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 font-semibold text-gray-900">5. Anything else?</legend>
          <div className="space-y-2 text-sm text-gray-700">
            {promoting === 'food_business' && (
              <label className="flex items-start gap-2">
                <input type="checkbox" className="mt-1" checked={cultural} onChange={(e) => reset(setCultural)(e.target.checked)} />
                I&apos;m interested in sponsoring Filipino food and culture content
              </label>
            )}
            <label className="flex items-start gap-2">
              <input type="checkbox" className="mt-1" checked={bothSites} onChange={(e) => reset(setBothSites)(e.target.checked)} />
              I might advertise on both Filipino Food Near Me and Filipino Events Near Me
            </label>
            {promoting === 'event' && (
              <label className="flex items-start gap-2">
                <input type="checkbox" className="mt-1" checked={community} onChange={(e) => reset(setCommunity)(e.target.checked)} />
                We&apos;re a nonprofit, church, student or cultural organization (community rate)
              </label>
            )}
          </div>
        </fieldset>
      </form>

      <div aria-live="polite" className="rounded-2xl bg-white p-6 shadow-sm" style={{ border: `2px solid ${theme.primary}` }}>
        <p className="text-xs font-bold uppercase tracking-wider" style={{ color: theme.accent }}>
          {override ? 'Your choice' : 'Recommended for you'}
        </p>
        <h3 className="mt-1 text-2xl font-extrabold" style={{ color: theme.ink }}>{chosen.name}</h3>
        <p className="mt-1 text-sm text-gray-700">{chosen.headline}</p>

        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-gray-500">Standard price</dt>
            <dd className="font-bold text-gray-900">
              {chosen.prices.USD == null ? 'Custom quote' : `${chosen.priceFrom ? 'From ' : ''}${money(chosen.prices[market === 'CA' ? 'CAD' : 'USD'])} ${market === 'CA' ? 'CAD' : 'USD'}${cadence(chosen)}`}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">Founding rate</dt>
            <dd className="font-bold" style={{ color: theme.primary }}>
              {founding == null ? 'Not applicable' : `${money(foundingCents(chosen, market === 'CA' ? 'CAD' : 'USD'))} ${market === 'CA' ? 'CAD' : 'USD'}${cadence(chosen)}`}
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="text-gray-500">Coverage</dt>
            <dd className="text-gray-900">{coverageText(chosen)}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-gray-500">Runs</dt>
            <dd className="text-gray-900">
              {chosen.billing === 'monthly' ? 'Monthly, renews until you cancel'
                : chosen.billing === 'per_event' ? `Up to ${chosen.maxCampaignDays} days, or until your event ends`
                : 'Agreed with you'}
            </dd>
          </div>
        </dl>

        <p className="mt-4 text-sm font-semibold text-gray-900">Where it appears</p>
        <ul className="mt-1 space-y-1 text-sm text-gray-700">
          {positions(chosen).map((l) => <li key={l}>✓ {l}</li>)}
        </ul>

        {rec.notes.length > 0 && (
          <ul className="mt-4 space-y-1 rounded-xl p-3 text-sm" style={{ background: theme.tint, color: theme.ink }}>
            {rec.notes.map((n) => <li key={n}>{n}</li>)}
          </ul>
        )}

        {rec.alternatives.length > 0 && (
          <div className="mt-4">
            <p className="text-sm text-gray-600">Prefer something else?</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {[rec.product, ...rec.alternatives].filter((p) => p.id !== chosen.id).map((p) => (
                <button key={p.id} type="button" onClick={() => setOverride(p)} className="rounded-full border border-gray-300 px-3 py-1 text-sm font-semibold focus:outline-none focus-visible:ring-4" style={{ color: theme.primary }}>
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => sendToInterestForm({ package: chosen.id, market, region, count, community, promoting })}
            className="rounded-xl px-4 py-3 font-bold text-white focus:outline-none focus-visible:ring-4"
            style={{ background: theme.primary }}
          >
            Register interest in {chosen.name}
          </button>
          <a href="#placements" className="rounded-xl px-4 py-3 text-center text-sm font-semibold underline-offset-2 hover:underline" style={{ color: theme.primary }}>
            See where your ad will appear
          </a>
        </div>
        <p className="mt-3 text-xs text-gray-500">Paid advertising enrollment is opening soon. Nothing is charged when you register interest.</p>
      </div>
    </div>
  )
}
