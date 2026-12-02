import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Claim your listing | FilipinoFoodNearMe.org', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

const COPY: Record<string, { icon: string; title: string; body: string }> = {
  approved: {
    icon: '🎉',
    title: "You're the verified owner",
    body: "Your listing now shows a Verified Owner badge. We emailed you a private link to your owner dashboard, where you can add photos and get Featured.",
  },
  review: {
    icon: '✅',
    title: 'Email confirmed',
    body: "Thanks! Because your email isn't on your business's website domain, we'll do a quick check and email you within 2 business days.",
  },
  rejected: {
    icon: 'ℹ️',
    title: 'Claim not approved',
    body: "We couldn't verify this claim. Reply to our email with a link to your business's website or social page and we'll take another look.",
  },
  invalid: {
    icon: '⚠️',
    title: 'Link not valid',
    body: 'This confirm link is not valid. Please start the claim again from your listing page.',
  },
}

export default async function ClaimDonePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams
  const copy = COPY[sp.state ?? ''] ?? COPY.invalid
  // Preview deployments only: links that would normally arrive by email.
  const preview = process.env.VERCEL_ENV !== 'production'
  const safe = (u?: string) => (u && u.startsWith('http') ? u : undefined)
  const dash = preview ? safe(sp.dash) : undefined
  const review = preview ? safe(sp.review) : undefined

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
      <div className="bg-white rounded-xl shadow-lg p-10 max-w-md w-full text-center">
        <div className="text-5xl mb-4">{copy.icon}</div>
        <h1 className="text-2xl font-bold text-gray-900 mb-3">{copy.title}</h1>
        <p className="text-gray-600 mb-6">{copy.body}</p>
        {(dash || review) && (
          <div className="mb-6 rounded-lg border border-amber-300 bg-amber-50 p-4 text-left text-sm text-amber-900">
            <p className="font-semibold mb-1">Preview only</p>
            {dash && <p>Owner dashboard link (normally emailed): <a className="underline break-all" href={dash}>open the dashboard</a></p>}
            {review && <p>Site team&apos;s approve link (normally emailed to info@): <a className="underline break-all" href={review}>approve this claim</a></p>}
          </div>
        )}
        <Link href="/" className="text-purple-700 hover:underline text-sm">Back to FilipinoFoodNearMe.org</Link>
      </div>
    </div>
  )
}
