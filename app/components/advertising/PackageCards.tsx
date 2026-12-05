import Link from 'next/link'
import {
  FENM_MATRIX, FFNM_MATRIX, FOUNDING_PROMOTION, LOCAL_RADIUS,
  cadence, foundingCents, money, primaryProducts, type Product,
} from '@/lib/advertising/packages'
import type { AdTheme } from './theme'

function coverageLine(p: Product): string {
  const r = LOCAL_RADIUS[p.site]
  if (p.coverage === 'local') return `Your city + about ${r.miles} miles (${r.km} km)`
  if (p.coverage === 'regional') return 'Local + your whole state or province'
  if (p.coverage === 'national') return 'Regional + countrywide eligibility'
  return ''
}

/** The three main packages for one site, with founding and CAD prices. */
export default function PackageCards({ theme }: { theme: AdTheme }) {
  const products = primaryProducts(theme.site)
  const matrix = theme.site === 'ffnm' ? FFNM_MATRIX : FENM_MATRIX
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {products.map((p) => {
        const founding = foundingCents(p, 'USD')
        const foundingCad = foundingCents(p, 'CAD')
        const included = matrix.filter((row) => row.values[p.id] === true).map((row) => row.label)
        return (
          <article
            key={p.id}
            aria-labelledby={`pkg-${p.id}`}
            className="relative flex flex-col rounded-2xl bg-white p-6 shadow-sm"
            style={{ border: '2px solid #E5E7EB' }}
          >
            <h3 id={`pkg-${p.id}`} className="text-xl font-bold" style={{ color: theme.ink }}>{p.name}</h3>
            <p className="mt-1 font-semibold text-gray-900">{p.headline}</p>
            <p className="mt-2 text-sm leading-relaxed text-gray-600">{p.summary}</p>

            <div className="mt-5">
              <p className="text-sm text-gray-500">Standard price</p>
              <p className="text-3xl font-extrabold" style={{ color: theme.ink }}>
                {money(p.prices.USD)}<span className="text-base font-semibold text-gray-500"> USD{cadence(p)}</span>
              </p>
              {founding != null && (
                <p className="mt-1 text-sm">
                  <span className="rounded px-1.5 py-0.5 font-bold" style={{ background: theme.tint, color: theme.primary }}>
                    Founding rate {money(founding)} USD{cadence(p)}
                  </span>
                </p>
              )}
              <p className="mt-2 text-xs text-gray-500">
                Canada (when available): {money(p.prices.CAD)} CAD{cadence(p)}
                {foundingCad != null ? `, founding ${money(foundingCad)} CAD` : ''}. Prices exclude any applicable taxes.
              </p>
              {founding != null && (
                <p className="mt-1 text-xs text-gray-500">
                  {p.billing === 'monthly'
                    ? `Founding rate lasts ${FOUNDING_PROMOTION.ffnmMonths} months of paid service, then ${money(p.prices.USD)}/month. Not a lifetime rate.`
                    : 'Founding rate applies during the founding period. Not a lifetime rate.'}
                </p>
              )}
            </div>

            <p className="mt-4 text-sm font-semibold" style={{ color: theme.primary }}>
              📍 {coverageLine(p)}
              {p.maxCampaignDays ? ` · up to ${p.maxCampaignDays} days or until your event ends` : ''}
            </p>

            <ul className="mt-4 flex-1 space-y-1.5 text-sm text-gray-700">
              {included.map((line) => (
                <li key={line} className="flex gap-2">
                  <span aria-hidden="true" style={{ color: theme.primary }}>✓</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>

            <div className="mt-6 flex flex-col gap-2">
              <a
                href="#register"
                data-package={p.id}
                className="ad-register-link rounded-xl px-4 py-3 text-center font-bold text-white focus:outline-none focus-visible:ring-4"
                style={{ background: theme.primary }}
              >
                Register your interest
              </a>
              <Link
                href={`/advertise/guide#${p.guideAnchor}`}
                className="rounded-xl px-4 py-2 text-center text-sm font-semibold underline-offset-2 hover:underline focus:outline-none focus-visible:ring-4"
                style={{ color: theme.primary }}
              >
                Full {p.name} details
              </Link>
            </div>
          </article>
        )
      })}
    </div>
  )
}
