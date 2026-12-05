import { LOCAL_RADIUS } from '@/lib/advertising/packages'
import type { AdTheme } from './theme'

/**
 * A simple drawn illustration of Local, Regional and National coverage.
 * Not a real map: no paid mapping service. The list beside it is the
 * accessible text version.
 */
export default function CoverageMap({ theme }: { theme: AdTheme }) {
  const r = LOCAL_RADIUS[theme.site]
  const thing = theme.site === 'ffnm' ? 'business' : 'event'
  return (
    <div className="grid items-center gap-6 md:grid-cols-2">
      <figure className="rounded-2xl bg-white p-4 shadow-sm" style={{ border: '1px solid #E5E7EB' }}>
        <svg viewBox="0 0 400 300" role="img" aria-labelledby="cov-title cov-desc" className="h-auto w-full">
          <title id="cov-title">Illustration of advertising coverage</title>
          <desc id="cov-desc">
            {`A country outline contains a state outline. Inside the state, a circle of about ${r.miles} miles surrounds the ${thing}. Local covers the circle, Regional covers the state, National covers the country.`}
          </desc>
          {/* Country */}
          <path d="M20 70 Q40 30 120 35 L300 30 Q380 40 382 120 L375 240 Q340 280 250 272 L90 276 Q25 268 22 200 Z" fill="#F3F4F6" stroke="#9CA3AF" strokeWidth="2" />
          <text x="34" y="62" fontSize="13" fontWeight="700" fill="#4B5563">National: one country</text>
          {/* State */}
          <path d="M70 100 L230 92 L250 160 L232 245 L96 250 L62 180 Z" fill={theme.tint} stroke={theme.primary} strokeWidth="2.5" strokeDasharray="6 4" />
          <text x="78" y="118" fontSize="13" fontWeight="700" fill={theme.primary}>Regional: whole state or province</text>
          {/* Local radius */}
          <circle cx="160" cy="185" r="48" fill={theme.gold} fillOpacity="0.35" stroke={theme.accent} strokeWidth="2.5" />
          <circle cx="160" cy="185" r="6" fill={theme.accent} />
          <text x="160" y="172" fontSize="11" textAnchor="middle" fontWeight="700" fill={theme.ink}>{`Your ${thing}`}</text>
          <text x="160" y="214" fontSize="11" textAnchor="middle" fontWeight="700" fill={theme.ink}>{`Local: ~${r.miles} mi`}</text>
          {/* Other city outside the circle */}
          <circle cx="300" cy="150" r="4" fill="#6B7280" />
          <text x="300" y="140" fontSize="10" textAnchor="middle" fill="#4B5563">Another state</text>
        </svg>
        <figcaption className="mt-2 text-xs text-gray-500">
          Illustration only, not to scale. Distances are approximate straight-line distances, not driving distances.
        </figcaption>
      </figure>

      <dl className="space-y-4">
        <div>
          <dt className="font-bold" style={{ color: theme.ink }}>Local</dt>
          <dd className="text-sm leading-relaxed text-gray-700">
            {`Your ${thing}'s city plus nearby areas within about ${r.miles} miles (${r.km} km in Canada), in the same country. People see local ads when they browse or search that area, even if they are searching from somewhere else.`}
          </dd>
        </div>
        <div>
          <dt className="font-bold" style={{ color: theme.ink }}>Regional</dt>
          <dd className="text-sm leading-relaxed text-gray-700">
            {`Local coverage plus your whole state or province, on designated regional positions. Example: ${thing === 'event' ? 'an' : 'a'} ${thing} in Glendale, California appears locally in Glendale and nearby communities, and in California-wide sponsored sections. Regional ads are labeled as statewide, so they never pretend to be nearby.`}
          </dd>
        </div>
        <div>
          <dt className="font-bold" style={{ color: theme.ink }}>National</dt>
          <dd className="text-sm leading-relaxed text-gray-700">
            One country per campaign. The United States and Canada are separate markets, so a national campaign does not cover both.
          </dd>
        </div>
      </dl>
    </div>
  )
}
