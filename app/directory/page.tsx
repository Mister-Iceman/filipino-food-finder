import { createClient } from '@supabase/supabase-js'
import { Suspense } from 'react'
import DirectoryContent from './DirectoryContent'
import { retryFetch } from '@/lib/retry-fetch'
import { zipCenter } from '@/lib/zip-center'

export const metadata = {
  title: 'Filipino Restaurant Directory | Filipino Food Near Me',
  description: 'Browse our complete directory of Filipino restaurants, bakeries, grocery stores, and food trucks across America.',
  robots: 'noindex, follow',
  alternates: {
    canonical: 'https://filipinofoodnearme.org/directory/',
  },
}

// The directory loads every listing (about 1 MB from Supabase per refresh).
// Refreshing every 2 minutes made it the largest database egress source, so the
// cached copy is kept for 6 hours. Research approvals expire this cache tag
// after the listing and review decision commit.
const DIRECTORY_REVALIDATE_SECONDS = 6 * 60 * 60

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  {
    global: {
      fetch: (url, options = {}) =>
        retryFetch(url, { ...options, next: { revalidate: DIRECTORY_REVALIDATE_SECONDS, tags: ['ffnm-directory'] } }),
    },
  }
)

async function fetchAllListings() {
  let allData: any[] = []
  let from = 0
  const batchSize = 1000

  while (true) {
    const { data } = await supabase
      .from('listings')
      .select('id, name, slug, city, state, zip, address_street, phone, website, google_maps_url, category_primary, category_secondary, google_rating, google_reviews_count, hours, instagram_url, facebook_url, tiktok_url, x_url, is_pickup_only, review_keywords')
      .range(from, from + batchSize - 1)
      .order('name', { ascending: true })
      .order('id', { ascending: true })

    if (!data || data.length === 0) break
    allData = [...allData, ...data]
    if (data.length < batchSize) break
    from += batchSize
  }

  // Listings whose map link has no coordinates get their zip's center, so zip
  // and "Near me" searches still find them.
  return allData.map((l) =>
    /!3d-?\d/.test(l.google_maps_url || '') ? l : { ...l, zip_point: zipCenter(l.zip) })
}

async function fetchPhotoSlugs(): Promise<string[]> {
  const { data } = await supabase
    .from('listing_photos')
    .select('listing_id')
    .eq('status', 'approved')
  const slugs = [...new Set((data ?? []).map((r: { listing_id: string }) => r.listing_id))]
  return slugs
}

export default async function DirectoryPage() {
  const [listings, photoSlugs] = await Promise.all([fetchAllListings(), fetchPhotoSlugs()])

  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        </div>
      </div>
    }>
      <DirectoryContent initialListings={listings} photoSlugs={photoSlugs} />
    </Suspense>
  )
}
