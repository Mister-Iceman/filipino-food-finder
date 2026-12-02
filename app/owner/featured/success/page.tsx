import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Featured listing | FilipinoFoodNearMe.org', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

export default async function FeaturedSuccessPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams
  const active = sp.state === 'active'
  const listingHref = sp.listing && sp.listing.startsWith('/') && !sp.listing.startsWith('//') ? sp.listing : null
  const title = active ? "You're Featured! 🎉" : "We couldn't confirm the payment yet"
  const body = active
    ? 'Your listing now shows a Featured badge and sits at the top of your city page. It renews monthly, and you can cancel any time from your owner dashboard.'
    : sp.state === 'unpaid'
      ? "The payment hasn't gone through. You can try again from your owner dashboard."
      : 'If you paid, check your owner dashboard in a minute. Nothing more is needed from you.'

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
      <div className="bg-white rounded-xl shadow-lg p-10 max-w-md w-full text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-3">{title}</h1>
        <p className="text-gray-600 mb-6">{body}</p>
        {sp.test === '1' && (
          <p className="mb-6 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            Test payment: no real money moved, and the live site doesn&apos;t show this as Featured.
          </p>
        )}
        <div className="flex flex-col gap-2">
          {listingHref && <Link href={listingHref} className="font-semibold text-purple-700 hover:underline">See your listing</Link>}
          <Link href="/owner/dashboard" className="text-sm text-gray-600 hover:underline">Back to your owner dashboard</Link>
        </div>
      </div>
    </div>
  )
}
