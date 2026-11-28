'use client'

import Link from 'next/link'
import { useState, useEffect, useRef } from 'react'
import PhoneReveal from '../components/PhoneReveal'
import SearchFilters from '../components/SearchFilters'
import ActiveFilterChips from '../components/ActiveFilterChips'
import { createClient } from '@supabase/supabase-js'
import AdSlot from '../components/AdSlot'
import type { DishTag } from '../../lib/types/dish-tags'
import type { GroceryTag, UniversalTag, BusinessTagMap } from '../../lib/types/search-filters'
import { trackEvent, trackLeadAction } from '../../hooks/useAnalytics'
import { useTracker } from '../components/analytics/Tracker'
import { listingPath, cleanStreet, formatZip, cleanMapsUrl } from '@/lib/listing-url'
import { rankBySearch, makeSearchDoc, extractZip, milesBetween, type SearchDoc } from '@/lib/fuzzy-search'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

interface CommunityInsight {
  listing_id: number
  rating_count: number
  taste_style?: string
  avg_price?: number
  avg_portion_size?: number
  top_good_for?: string[]
  parking?: string
}

const ITEMS_PER_PAGE = 24
const DEFAULT_SORT = 'rating'

// Coordinates are inside most Google Maps place links ("!3d34.14!4d-118.23").
function coordsOf(listing: any): [number, number] | null {
  const m = /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/.exec(listing.google_maps_url || '')
  if (m) return [parseFloat(m[1]), parseFloat(m[2])]
  // No map coordinates: the server adds the zip code's center instead.
  return Array.isArray(listing.zip_point) ? listing.zip_point : null
}

interface Props {
  initialListings: any[]
  photoSlugs?: string[]
}

export default function DirectoryContent({ initialListings, photoSlugs = [] }: Props) {
  const photoSlugSet = new Set(photoSlugs)
  // Read the query string after mount instead of useSearchParams(), which would
  // make this statically cached page render nothing on the server. With this,
  // the first page of cards is in the HTML.
  const [searchParams, setSearchParams] = useState<URLSearchParams>(() => new URLSearchParams())
  useEffect(() => {
    const read = () => setSearchParams(new URLSearchParams(window.location.search))
    read()
    window.addEventListener('popstate', read)
    return () => window.removeEventListener('popstate', read)
  }, [])
  const { trackInteraction, trackSearch, trackOutbound } = useTracker()

  const listings = initialListings
  // Start with the server's list so the first page of cards is in the HTML.
  const [filteredListings, setFilteredListings] = useState<any[]>(() => [...initialListings].sort((a, b) =>
    (b.google_rating || 0) - (a.google_rating || 0) ||
    (b.google_reviews_count || 0) - (a.google_reviews_count || 0) ||
    (a.name || '').localeCompare(b.name || '')))
  const [communityInsights, setCommunityInsights] = useState<Map<number, CommunityInsight>>(new Map())
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [stateFilter, setStateFilter] = useState('')
  const [cityFilter, setCityFilter] = useState('')
  const [sortOption, setSortOption] = useState(DEFAULT_SORT)
  const [currentPage, setCurrentPage] = useState(1)
  // ?page=N from the URL, applied after the URL filters settle; any user input clears it.
  const pendingPageRef = useRef<number | null>(null)
  const [userLoc, setUserLoc] = useState<[number, number] | null>(null)
  const [locStatus, setLocStatus] = useState<'' | 'finding' | 'denied'>('')
  const [searchNote, setSearchNote] = useState('')
  // Center point of a zip typed in the search box, looked up on the server.
  const [zipInfo, setZipInfo] = useState<{ zip: string; center: [number, number] | null } | null>(null)
  const searchDocsRef = useRef<Map<number, SearchDoc>>(new Map())
  const [distances, setDistances] = useState<Map<number, number>>(new Map())
  const [loading] = useState(false)

  // Tag data
  const [dishTags, setDishTags] = useState<DishTag[]>([])
  const [groceryTags, setGroceryTags] = useState<GroceryTag[]>([])
  const [universalTags, setUniversalTags] = useState<UniversalTag[]>([])
  const [dishTagsByBiz, setDishTagsByBiz] = useState<BusinessTagMap>(new Map())
  const [groceryTagsByBiz, setGroceryTagsByBiz] = useState<BusinessTagMap>(new Map())
  const [universalTagsByBiz, setUniversalTagsByBiz] = useState<BusinessTagMap>(new Map())
  const [tagsLoaded, setTagsLoaded] = useState(false)

  // Tag filter state: stored as slugs for direct URL sync
  const [selectedDishSlugs, setSelectedDishSlugs] = useState<string[]>([])
  const [selectedGrocerySlugs, setSelectedGrocerySlugs] = useState<string[]>([])
  const [selectedUniversalSlugs, setSelectedUniversalSlugs] = useState<string[]>([])

  // Refs for URL sync
  const tagUrlReadRef = useRef(false)
  const isFirstRenderRef = useRef(true)

  // Read URL params (category/state/city/search always; tag slugs only once on first load)
  useEffect(() => {
    const pageParam = parseInt(searchParams.get('page') || '', 10)
    if (Number.isFinite(pageParam) && pageParam > 1) {
      pendingPageRef.current = pageParam
      setCurrentPage(pageParam)
    }
    const categoryParam = searchParams.get('category')
    const searchParam = searchParams.get('search') || searchParams.get('q')
    const stateParam = searchParams.get('state')
    const cityParam = searchParams.get('city')

    if (categoryParam) setCategoryFilter(decodeURIComponent(categoryParam))
    setSearchQuery(searchParam ?? '')
    if (stateParam) setStateFilter(decodeURIComponent(stateParam))
    if (cityParam) setCityFilter(decodeURIComponent(cityParam))
    const sortParam = searchParams.get('sort')
    if (sortParam && ['az', 'rating', 'reviews'].includes(sortParam)) setSortOption(sortParam)

    if (!tagUrlReadRef.current) {
      tagUrlReadRef.current = true
      const dishSlugs = searchParams.getAll('dish')
      const productSlugs = searchParams.getAll('product')
      const tagSlugs = searchParams.getAll('tag')
      if (dishSlugs.length) setSelectedDishSlugs(dishSlugs)
      if (productSlugs.length) setSelectedGrocerySlugs(productSlugs)
      if (tagSlugs.length) setSelectedUniversalSlugs(tagSlugs)
    }
  }, [searchParams])

  // Write URL whenever filter state changes (after first render)
  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false
      return
    }
    const params = new URLSearchParams()
    if (categoryFilter) params.set('category', categoryFilter)
    if (stateFilter) params.set('state', stateFilter)
    if (cityFilter) params.set('city', cityFilter)
    if (searchQuery) params.set('search', searchQuery)
    selectedDishSlugs.forEach((s) => params.append('dish', s))
    selectedGrocerySlugs.forEach((s) => params.append('product', s))
    selectedUniversalSlugs.forEach((s) => params.append('tag', s))
    if (sortOption !== DEFAULT_SORT) params.set('sort', sortOption)
    const qs = params.toString()
    window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname)
  }, [sortOption, searchQuery, categoryFilter, stateFilter, cityFilter, selectedDishSlugs, selectedGrocerySlugs, selectedUniversalSlugs])

  useEffect(() => {
    loadCommunityInsights()
    loadTagData()
  }, [])

  useEffect(() => {
    const { zip } = extractZip(searchQuery)
    if (!zip || zipInfo?.zip === zip) return
    let cancelled = false
    fetch(`/api/zip/?zip=${zip}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (!cancelled) setZipInfo({ zip, center: d?.center ?? null }) })
      .catch(() => { if (!cancelled) setZipInfo({ zip, center: null }) })
    return () => { cancelled = true }
  }, [searchQuery, zipInfo])

  useEffect(() => {
    filterAndSortListings()
  }, [
    listings, searchQuery, categoryFilter, stateFilter, cityFilter, sortOption, userLoc, zipInfo,
    selectedDishSlugs, selectedGrocerySlugs, selectedUniversalSlugs,
    dishTags, groceryTags, universalTags, dishTagsByBiz, groceryTagsByBiz, universalTagsByBiz,
  ])

  // Reset to page 1 whenever filters change (but keep ?page=N on first load)
  useEffect(() => {
    if (pendingPageRef.current) {
      setCurrentPage(pendingPageRef.current)
      return
    }
    setCurrentPage(1)
  }, [userLoc, searchQuery, categoryFilter, stateFilter, cityFilter, sortOption, selectedDishSlugs, selectedGrocerySlugs, selectedUniversalSlugs])

  useEffect(() => {
    const clear = () => { pendingPageRef.current = null }
    window.addEventListener('pointerdown', clear, { once: true, capture: true })
    window.addEventListener('keydown', clear, { once: true, capture: true })
    return () => {
      window.removeEventListener('pointerdown', clear, { capture: true })
      window.removeEventListener('keydown', clear, { capture: true })
    }
  }, [])

  const loadCommunityInsights = async () => {
    const { data: ratings } = await supabase
      .from('ratings')
      .select('listing_id, listing_category, taste_style, price, portion_size, good_for, parking')

    if (!ratings) return

    const insightsMap = new Map<number, CommunityInsight>()

    const grouped = ratings.reduce((acc: any, rating: any) => {
      if (!acc[rating.listing_id]) acc[rating.listing_id] = []
      acc[rating.listing_id].push(rating)
      return acc
    }, {})

    Object.keys(grouped).forEach((listingId) => {
      const listingRatings = grouped[listingId]
      const count = listingRatings.length
      const tasteStyles = listingRatings.filter((r: any) => r.taste_style).map((r: any) => r.taste_style)
      const prices = listingRatings.filter((r: any) => r.price).map((r: any) => r.price)
      const parkingOptions = listingRatings.filter((r: any) => r.parking).map((r: any) => r.parking)

      insightsMap.set(parseInt(listingId), {
        listing_id: parseInt(listingId),
        rating_count: count,
        taste_style: getMostCommon(tasteStyles),
        avg_price: prices.length > 0 ? Math.round(prices.reduce((a: number, b: number) => a + b, 0) / prices.length) : undefined,
        parking: getMostCommon(parkingOptions),
      })
    })

    setCommunityInsights(insightsMap)
  }

  const loadTagData = async () => {
    const [
      { data: dishTagsData },
      { data: bizDishData },
      { data: groceryTagsData },
      { data: bizGroceryData },
      { data: universalTagsData },
      { data: bizUniversalData },
    ] = await Promise.all([
      supabase.from('dish_tags').select('id, name, slug, category, display_order, is_active').eq('is_active', true).order('display_order'),
      supabase.from('business_dish_tags').select('business_id, dish_tag_id, confirmed_count'),
      supabase.from('grocery_tags').select('id, name, slug, emoji, display_order, is_active').eq('is_active', true).order('display_order'),
      supabase.from('business_grocery_tags').select('business_id, grocery_tag_id, confirmed_count'),
      supabase.from('universal_tags').select('id, name, slug, emoji, display_order, is_active').eq('is_active', true).order('display_order'),
      supabase.from('business_universal_tags').select('business_id, universal_tag_id, confirmed_count'),
    ])

    setDishTags(dishTagsData || [])
    setGroceryTags(groceryTagsData || [])
    setUniversalTags((universalTagsData || []).filter((t: any) => t.name !== 'Halal Options'))

    const dishMap: BusinessTagMap = new Map()
    ;(bizDishData || []).forEach(({ business_id, dish_tag_id, confirmed_count }: any) => {
      if (!dishMap.has(business_id)) dishMap.set(business_id, new Map())
      dishMap.get(business_id)!.set(dish_tag_id, confirmed_count)
    })
    setDishTagsByBiz(dishMap)

    const groceryMap: BusinessTagMap = new Map()
    ;(bizGroceryData || []).forEach(({ business_id, grocery_tag_id, confirmed_count }: any) => {
      if (!groceryMap.has(business_id)) groceryMap.set(business_id, new Map())
      groceryMap.get(business_id)!.set(grocery_tag_id, confirmed_count)
    })
    setGroceryTagsByBiz(groceryMap)

    const universalMap: BusinessTagMap = new Map()
    ;(bizUniversalData || []).forEach(({ business_id, universal_tag_id, confirmed_count }: any) => {
      if (!universalMap.has(business_id)) universalMap.set(business_id, new Map())
      universalMap.get(business_id)!.set(universal_tag_id, confirmed_count)
    })
    setUniversalTagsByBiz(universalMap)

    setTagsLoaded(true)
  }

  const getMostCommon = (arr: string[]) => {
    if (arr.length === 0) return undefined
    const counts: any = {}
    arr.forEach(item => { counts[item] = (counts[item] || 0) + 1 })
    return Object.keys(counts).reduce((a, b) => counts[a] > counts[b] ? a : b)
  }

  const getCommunityScore = (bizId: number): number => {
    let score = 0
    dishTagsByBiz.get(bizId)?.forEach(count => { score += count })
    groceryTagsByBiz.get(bizId)?.forEach(count => { score += count })
    universalTagsByBiz.get(bizId)?.forEach(count => { score += count })
    return score
  }

  const filterAndSortListings = () => {
    let filtered = [...listings]

    const { zip: zipQuery, rest: textQuery } = extractZip(searchQuery)
    let note = ''
    let center: [number, number] | null = userLoc
    let searchScores: Map<any, number> | null = null
    if (zipQuery) {
      // Zip search: everything within 25 miles of the zip's center, nearest first.
      let zc: [number, number] | null = zipInfo?.zip === zipQuery ? zipInfo.center : null
      if (!zc) {
        // Zip not looked up yet (or unknown): use the listings in that zip or zip area.
        const inZip = filtered.filter((l) => formatZip(l.zip) === zipQuery)
        const anchors = (inZip.length ? inZip : filtered.filter((l) => formatZip(l.zip).slice(0, 3) === zipQuery.slice(0, 3)))
          .map(coordsOf).filter(Boolean) as [number, number][]
        if (anchors.length) {
          zc = [
            anchors.reduce((s, c) => s + c[0], 0) / anchors.length,
            anchors.reduce((s, c) => s + c[1], 0) / anchors.length,
          ]
        }
      }
      if (zc) {
        center = zc
        const within = (miles: number) => filtered.filter((l) => {
          if (formatZip(l.zip) === zipQuery) return true
          const c = coordsOf(l)
          return c ? milesBetween(zc!, c) <= miles : false
        })
        let near = within(25)
        let radius = 25
        if (!near.length) { near = within(75); radius = 75 }
        filtered = near
        note = filtered.length
          ? `Filipino food within ${radius} miles of ${zipQuery}, nearest first`
          : `We don't have Filipino food listed near ${zipQuery} yet.`
      } else {
        filtered = filtered.filter((l) => formatZip(l.zip).slice(0, 3) === zipQuery.slice(0, 3))
        note = filtered.length ? `Showing spots in the ${zipQuery.slice(0, 3)}xx zip area` : ''
      }
    }
    if (textQuery) {
      // Name search: punctuation and small typos are forgiven, closest match first.
      const docs = searchDocsRef.current
      const docOf = (l: any) => {
        let d = docs.get(l.id)
        if (!d) {
          d = makeSearchDoc(l.name, [l.city, l.state, formatZip(l.zip), l.category_primary, l.category_secondary, l.address_street, l.review_keywords])
          docs.set(l.id, d)
        }
        return d
      }
      const ranked = rankBySearch(filtered, textQuery, docOf)
      filtered = ranked.results
      searchScores = ranked.scores
      if (ranked.closeOnly) {
        note = `No exact matches for "${textQuery}". Showing the closest matches.`
      } else if (!filtered.length) {
        note = zipQuery ? `Nothing called "${textQuery}" near ${zipQuery}.` : ''
      }
    }

    if (categoryFilter) {
      filtered = filtered.filter(listing =>
        listing.category_primary === categoryFilter ||
        listing.category_secondary === categoryFilter
      )
    }

    if (stateFilter) {
      filtered = filtered.filter(listing => listing.state === stateFilter)
    }

    if (cityFilter) {
      filtered = filtered.filter(listing =>
        listing.city?.toLowerCase() === cityFilter.toLowerCase()
      )
    }

    // Dish tag filter — primary: DB match; fallback: text search when no DB matches yet
    if (selectedDishSlugs.length > 0 && dishTags.length > 0) {
      const selectedTags = dishTags.filter(t => t.slug && selectedDishSlugs.includes(t.slug))
      const requiredIds = selectedTags.map(t => t.id)
      if (requiredIds.length > 0) {
        // Primary: business must have ALL selected dish IDs confirmed in business_dish_tags
        const dbFiltered = filtered.filter(l => {
          const tagMap = dishTagsByBiz.get(l.id)
          if (!tagMap) return false
          return requiredIds.every(id => tagMap.has(id))
        })
        if (dbFiltered.length > 0) {
          filtered = dbFiltered
        } else {
          // Fallback: text match on name/category for any selected dish (OR logic)
          const terms = selectedTags.map(t => t.name.split(' (')[0].toLowerCase())
          filtered = filtered.filter(l =>
            terms.some(term =>
              l.name?.toLowerCase().includes(term) ||
              l.category_primary?.toLowerCase().includes(term) ||
              l.category_secondary?.toLowerCase().includes(term)
            )
          )
        }
      }
    }

    // Grocery tag AND filter
    if (selectedGrocerySlugs.length > 0 && groceryTags.length > 0) {
      const requiredIds = groceryTags
        .filter(t => selectedGrocerySlugs.includes(t.slug))
        .map(t => t.id)
      if (requiredIds.length > 0) {
        filtered = filtered.filter(l => {
          const tagMap = groceryTagsByBiz.get(l.id)
          if (!tagMap) return false
          return requiredIds.every(id => tagMap.has(id))
        })
      }
    }

    // Universal tag AND filter
    if (selectedUniversalSlugs.length > 0 && universalTags.length > 0) {
      const requiredIds = universalTags
        .filter(t => selectedUniversalSlugs.includes(t.slug))
        .map(t => t.id)
      if (requiredIds.length > 0) {
        filtered = filtered.filter(l => {
          const tagMap = universalTagsByBiz.get(l.id)
          if (!tagMap) return false
          return requiredIds.every(id => tagMap.has(id))
        })
      }
    }

    const hasActiveTagFilters =
      selectedDishSlugs.length > 0 ||
      selectedGrocerySlugs.length > 0 ||
      selectedUniversalSlugs.length > 0

    // Distance from the visitor (Near me) or from the zip they searched.
    const dist = new Map<number, number>()
    if (center) {
      for (const l of filtered) {
        const c = coordsOf(l)
        if (c) dist.set(l.id, milesBetween(center, c))
      }
    }
    setDistances(dist)
    setSearchNote(note)

    // Sort: nearest first when there's a location; community score when tag
    // filters are active with the default sort; otherwise the chosen sort.
    if (center) {
      filtered.sort((a, b) => (dist.get(a.id) ?? 1e9) - (dist.get(b.id) ?? 1e9))
    } else if (searchScores && sortOption === DEFAULT_SORT) {
      // Closest name match first, then the best rated among equally close ones.
      const sc = searchScores
      filtered.sort((a, b) =>
        (sc.get(b) ?? 0) - (sc.get(a) ?? 0) ||
        (b.google_rating || 0) - (a.google_rating || 0) ||
        (b.google_reviews_count || 0) - (a.google_reviews_count || 0))
    } else if (hasActiveTagFilters && sortOption === DEFAULT_SORT) {
      filtered.sort((a, b) => getCommunityScore(b.id) - getCommunityScore(a.id))
    } else if (sortOption === 'rating') {
      filtered.sort((a, b) =>
        (b.google_rating || 0) - (a.google_rating || 0) ||
        (b.google_reviews_count || 0) - (a.google_reviews_count || 0) ||
        (a.name || '').localeCompare(b.name || ''))
    } else if (sortOption === 'reviews') {
      filtered.sort((a, b) => (b.google_reviews_count || 0) - (a.google_reviews_count || 0))
    } else {
      filtered.sort((a, b) => (a.name || '').localeCompare(b.name || ''))
    }

    setFilteredListings(filtered)
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      trackEvent('search', { search_query: searchQuery.trim(), page: '/directory' })
      trackSearch({ query: searchQuery.trim(), filters_used: { category: categoryFilter, state: stateFilter, city: cityFilter } })
    }
    filterAndSortListings()
  }

  const toggleDishSlug = (slug: string) =>
    setSelectedDishSlugs(prev => prev.includes(slug) ? prev.filter(s => s !== slug) : [...prev, slug])

  const toggleGrocerySlug = (slug: string) =>
    setSelectedGrocerySlugs(prev => prev.includes(slug) ? prev.filter(s => s !== slug) : [...prev, slug])

  const toggleUniversalSlug = (slug: string) =>
    setSelectedUniversalSlugs(prev => prev.includes(slug) ? prev.filter(s => s !== slug) : [...prev, slug])

  const clearTagFilters = () => {
    setSelectedDishSlugs([])
    setSelectedGrocerySlugs([])
    setSelectedUniversalSlugs([])
  }

  const clearFilters = () => {
    setSearchQuery('')
    setCategoryFilter('')
    setStateFilter('')
    setCityFilter('')
    setSortOption(DEFAULT_SORT)
    setUserLoc(null)
    setLocStatus('')
    clearTagFilters()
  }

  const findNearMe = () => {
    if (userLoc) { setUserLoc(null); setLocStatus(''); return }
    if (typeof navigator === 'undefined' || !navigator.geolocation) { setLocStatus('denied'); return }
    setLocStatus('finding')
    navigator.geolocation.getCurrentPosition(
      (pos) => { setUserLoc([pos.coords.latitude, pos.coords.longitude]); setLocStatus('') },
      () => setLocStatus('denied'),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 }
    )
  }

  const goToPage = (n: number) => {
    setCurrentPage(n)
    const params = new URLSearchParams(window.location.search)
    if (n > 1) params.set('page', String(n)); else params.delete('page')
    const qs = params.toString()
    window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Real ?page=N links so crawlers can follow the directory past page 1.
  const pageHref = (n: number) => {
    const params = new URLSearchParams(searchParams.toString())
    if (n > 1) params.set('page', String(n)); else params.delete('page')
    const qs = params.toString()
    return qs ? `/directory/?${qs}` : '/directory/'
  }

  const getTasteLabel = (taste: string) => {
    const labels: any = { traditional: 'Traditional', fusion: 'Fusion', americanized: 'Americanized' }
    return labels[taste] || taste
  }

  const getPriceLabel = (price: number) => {
    if (price === 1) return 'Budget'
    if (price === 2) return 'Moderate'
    if (price === 3) return 'Premium'
    return ''
  }

  const allCategoryValues = new Set(listings.map((l: any) => l.category_primary).filter(Boolean))
  const categories = ['Restaurant', 'Supermarket & Grocery', 'Bakery, Dessert & Cafe', 'Quick Bites & Turo-Turo', 'Food Truck & Pop-Up']
    .filter(cat => allCategoryValues.has(cat))
  const states = ['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY']

  const totalPages = Math.ceil(filteredListings.length / ITEMS_PER_PAGE)
  const paginatedListings = filteredListings.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )

  const hasActiveTagFilters =
    selectedDishSlugs.length > 0 ||
    selectedGrocerySlugs.length > 0 ||
    selectedUniversalSlugs.length > 0

  const hasCommunityTagData =
    dishTagsByBiz.size > 0 ||
    groceryTagsByBiz.size > 0 ||
    universalTagsByBiz.size > 0

  const hasActiveFilters = searchQuery || categoryFilter || stateFilter || cityFilter || hasActiveTagFilters || sortOption !== DEFAULT_SORT || userLoc

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">Filipino Food Directory</h1>
          <p className="text-xl text-gray-600 mb-6">
            Discover authentic Filipino restaurants, bakeries, grocery stores, and food trucks across America.
            From traditional turo-turo to modern Filipino fusion, find your next favorite spot.
          </p>

          {/* Category Quick Links */}
          {(() => {
            const quickLinks = [
              { cat: 'Restaurant', href: '/directory/?category=Restaurant', emoji: '🍽️', label: 'Restaurants' },
              { cat: 'Supermarket & Grocery', href: '/directory/?category=Supermarket%20%26%20Grocery', emoji: '🛒', label: 'Grocery' },
              { cat: 'Bakery, Dessert & Cafe', href: '/directory/?category=Bakery%2C%20Dessert%20%26%20Cafe', emoji: '🥐', label: 'Bakeries' },
              { cat: 'Quick Bites & Turo-Turo', href: '/directory/?category=Quick%20Bites%20%26%20Turo-Turo', emoji: '🌮', label: 'Quick Bites' },
              { cat: 'Food Truck & Pop-Up', href: '/directory/?category=Food%20Truck%20%26%20Pop-Up', emoji: '🚚', label: 'Food Trucks' },
            ].filter(link => allCategoryValues.has(link.cat))
            return (
              <div className={`grid grid-cols-2 gap-4 mb-6 ${quickLinks.length <= 3 ? 'md:grid-cols-3' : 'md:grid-cols-5'}`}>
                {quickLinks.map(link => (
                  <Link
                    key={link.cat}
                    href={link.href}
                    aria-pressed={categoryFilter === link.cat}
                    onClick={(e) => {
                      // Toggle the filter in place instead of reloading the directory.
                      e.preventDefault()
                      setCategoryFilter(categoryFilter === link.cat ? '' : link.cat)
                    }}
                    className={`border-2 rounded-lg p-4 text-center transition-all ${categoryFilter === link.cat ? 'bg-blue-50 border-blue-600' : 'bg-white hover:bg-blue-50 border-gray-200 hover:border-blue-400'}`}
                  >
                    <div className="text-3xl mb-2">{link.emoji}</div>
                    <div className="font-semibold text-gray-900">{link.label}</div>
                  </Link>
                ))}
              </div>
            )
          })()}
        </div>

        {/* Search + Filter Panel */}
        <div data-section="search" className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <form onSubmit={handleSearch}>
            <div className="grid md:grid-cols-4 gap-4 mb-4">
              <div className="md:col-span-2">
                <label htmlFor="search-input" className="sr-only">Search restaurants</label>
                <input
                  id="search-input"
                  type="search"
                  placeholder="Search by name, city, state, or zip..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label htmlFor="category-filter" className="sr-only">Filter by category</label>
                <select
                  id="category-filter"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="">All Categories</option>
                  {categories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="state-filter" className="sr-only">Filter by state</label>
                <select
                  id="state-filter"
                  value={stateFilter}
                  onChange={(e) => setStateFilter(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="">All States</option>
                  {states.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            {/* Sort + Actions row */}
            <div className="flex flex-wrap gap-3 items-center">
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg font-bold"
              >
                Search
              </button>

              {/* Sort dropdown */}
              <div className="flex items-center gap-2">
                <label htmlFor="sort-select" className="text-sm text-gray-600 font-medium whitespace-nowrap">Sort by:</label>
                <select
                  id="sort-select"
                  value={sortOption}
                  onChange={(e) => setSortOption(e.target.value)}
                  className="px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                >
                  <option value="rating">Highest Rated</option>
                  <option value="reviews">Most Reviewed</option>
                  <option value="az">A–Z</option>
                </select>
              </div>

              <button
                type="button"
                onClick={findNearMe}
                className={`px-4 py-3 rounded-lg font-medium text-sm border-2 transition-colors ${userLoc ? 'bg-blue-600 border-blue-600 text-white' : 'border-blue-600 text-blue-700 hover:bg-blue-50'}`}
              >
                {locStatus === 'finding' ? 'Finding you…' : userLoc ? '📍 Nearest first' : '📍 Near me'}
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-6 py-3 rounded-lg font-medium"
                >
                  Clear All
                </button>
              )}

              <p className="text-sm text-gray-600 ml-auto">
                Showing {filteredListings.length} of {listings.length} spots
                {totalPages > 1 && ` · Page ${currentPage} of ${totalPages}`}
                {hasActiveTagFilters && sortOption === DEFAULT_SORT && !userLoc && hasCommunityTagData && (
                  <span className="ml-2 text-blue-600 font-medium">· Sorted by community score</span>
                )}
              </p>
            </div>
            {(searchNote || locStatus === 'denied') && (
              <p className="mt-3 text-sm text-gray-600">
                {locStatus === 'denied'
                  ? 'Location is off for this site, so we can’t sort by distance. Try searching a zip code instead.'
                  : searchNote}
              </p>
            )}
          </form>

          {/* Tag Filter Panels */}
          <SearchFilters
            dishTags={dishTags}
            groceryTags={groceryTags}
            universalTags={universalTags}
            selectedDishSlugs={selectedDishSlugs}
            selectedGrocerySlugs={selectedGrocerySlugs}
            selectedUniversalSlugs={selectedUniversalSlugs}
            categoryFilter={categoryFilter}
            onToggleDish={toggleDishSlug}
            onToggleGrocery={toggleGrocerySlug}
            onToggleUniversal={toggleUniversalSlug}
          />
        </div>

        {/* Active Filter Chips */}
        <ActiveFilterChips
          selectedDishSlugs={selectedDishSlugs}
          selectedGrocerySlugs={selectedGrocerySlugs}
          selectedUniversalSlugs={selectedUniversalSlugs}
          dishTags={dishTags}
          groceryTags={groceryTags}
          universalTags={universalTags}
          onRemoveDish={(slug) => setSelectedDishSlugs(prev => prev.filter(s => s !== slug))}
          onRemoveGrocery={(slug) => setSelectedGrocerySlugs(prev => prev.filter(s => s !== slug))}
          onRemoveUniversal={(slug) => setSelectedUniversalSlugs(prev => prev.filter(s => s !== slug))}
          onClearTagFilters={clearTagFilters}
        />

        {/* Results */}
        {loading && (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        )}

        {!loading && filteredListings.length === 0 && (
          <div className="bg-white rounded-xl shadow-lg p-12 text-center">
            {hasActiveTagFilters ? (
              <>
                <p className="text-4xl mb-4">🍽️</p>
                <p className="text-2xl text-gray-700 font-semibold mb-2">No results yet for this filter</p>
                <p className="text-gray-500 mb-6 max-w-md mx-auto">
                  Be the first to tag a restaurant with this dish by leaving a review!
                  Community tags help everyone find exactly what they&apos;re craving.
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <button
                    onClick={clearFilters}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium"
                  >
                    Browse All Restaurants
                  </button>
                  <button
                    onClick={clearTagFilters}
                    className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-6 py-2 rounded-lg font-medium"
                  >
                    Clear Tag Filters
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-2xl text-gray-600 mb-2">No spots found</p>
                <p className="text-gray-500 mb-4">Try adjusting your search or clearing filters.</p>
                <button onClick={clearFilters} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium">
                  Clear All Filters
                </button>
              </>
            )}
          </div>
        )}

        {!loading && paginatedListings.length > 0 && (
          <>
            <div data-section="directory" className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {paginatedListings.map((listing, index) => {
                const insight = communityInsights.get(listing.id)

                // Matched dish tags for this listing (sorted by confirmed_count desc)
                const bizDishMap = tagsLoaded ? dishTagsByBiz.get(listing.id) : undefined
                const matchedDishes = bizDishMap && bizDishMap.size > 0
                  ? dishTags
                      .filter(t => bizDishMap.has(t.id))
                      .sort((a, b) => (bizDishMap.get(b.id) || 0) - (bizDishMap.get(a.id) || 0))
                      .slice(0, 4)
                  : []

                return (
                  <div key={listing.id}>
                    {index > 0 && index % 6 === 0 && (
                      <div className="md:col-span-2 lg:col-span-3 mb-6">
                        <AdSlot
                          slot="1234567890"
                          format="horizontal"
                          className="my-4"
                        />
                      </div>
                    )}

                    <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-xl transition-shadow" onClick={() => {
                      trackEvent('listing_click', { listing_id: String(listing.id), page: '/directory' })
                      trackInteraction({ interaction_type: 'listing_click', listing_id: listing.id, listing_name: listing.name, listing_category: listing.category_primary, listing_city: listing.city })
                    }}>
                      <Link href={listingPath(listing)}>
                        <h2 className="text-2xl font-bold text-gray-900 mb-2 hover:text-blue-600 cursor-pointer transition">
                          {listing.name}
                        </h2>
                      </Link>
                      <p className="text-gray-600 mb-4">
                        {listing.category_primary}
                        {listing.category_secondary && ` • ${listing.category_secondary}`}
                      </p>

                      {(listing.is_pickup_only || photoSlugSet.has(listing.slug)) && (
                        <div className="flex gap-2 flex-wrap mb-3">
                          {listing.is_pickup_only && (
                            <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 text-xs font-medium px-2.5 py-1 rounded-full">🛍️ Pickup & Pre-Order</span>
                          )}
                          {photoSlugSet.has(listing.slug) && (
                            <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-600 text-xs font-medium px-2.5 py-1 rounded-full">📷 Photos</span>
                          )}
                        </div>
                      )}

                      {listing.google_rating && (
                        <div className="bg-yellow-50 border-l-4 border-yellow-400 px-3 py-2 rounded-lg mb-3">
                          <div className="flex items-start gap-2">
                            <span className="text-lg mt-0.5">🌐</span>
                            <div className="flex-1">
                              <p className="font-semibold text-yellow-900 text-sm mb-1">Google Rating</p>
                              <div className="flex items-center gap-1">
                                <span className="text-yellow-500 text-xl">★</span>
                                <span className="font-bold text-lg">{listing.google_rating}</span>
                                <span className="text-gray-500 text-sm">({listing.google_reviews_count} reviews)</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {insight ? (
                        <div className="bg-purple-50 border-l-4 border-purple-400 px-3 py-2 rounded-lg mb-4">
                          <div className="flex items-start gap-2">
                            <span className="text-lg mt-0.5" title="Community Insights">👥</span>
                            <div className="flex-1">
                              <p className="font-semibold text-purple-900 text-sm mb-1">
                                Community ({insight.rating_count} {insight.rating_count === 1 ? 'rating' : 'ratings'})
                              </p>
                              <div className="text-xs text-purple-800 space-y-0.5">
                                {insight.taste_style && <p>🇵🇭 {getTasteLabel(insight.taste_style)}</p>}
                                {insight.avg_price && <p>💵 {getPriceLabel(insight.avg_price)}</p>}
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <Link href={listingPath(listing)}>
                          <div className="bg-blue-50 border-l-4 border-blue-400 px-3 py-2 rounded-lg mb-4 cursor-pointer hover:bg-blue-100 transition">
                            <div className="flex items-center gap-2">
                              <span className="text-lg">✨</span>
                              <p className="text-sm text-blue-800 font-medium">
                                No community ratings yet - Be the first!
                              </p>
                            </div>
                          </div>
                        </Link>
                      )}

                      {/* Matched / confirmed dish tags */}
                      {matchedDishes.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-3">
                          {matchedDishes.map(t => (
                            <span
                              key={t.id}
                              className={`text-xs px-2 py-0.5 rounded-full border ${
                                t.slug && selectedDishSlugs.includes(t.slug)
                                  ? 'bg-[#0038A8] text-white border-[#0038A8]'
                                  : 'bg-gray-100 text-gray-600 border-gray-200'
                              }`}
                            >
                              {t.name.split(' (')[0]}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="space-y-2 text-sm text-gray-600 mb-4">
                        <p>
                          📍 {[cleanStreet(listing.address_street, listing.city, listing.state), listing.city, `${listing.state} ${formatZip(listing.zip)}`.trim()].filter(Boolean).join(', ')}
                          {distances.has(listing.id) && (
                            <span className="ml-1 font-medium text-blue-700">· {distances.get(listing.id)!.toFixed(1)} mi</span>
                          )}
                        </p>
                        {listing.phone && (
                          <p><PhoneReveal phone={listing.phone} className="text-blue-600 hover:underline" listingId={listing.id} /></p>
                        )}
                        {listing.hours && <p className="text-xs">🕐 {listing.hours}</p>}
                      </div>

                      {(listing.instagram_url || listing.facebook_url || listing.tiktok_url || listing.x_url) && (
                        <div className="border-t pt-3 mb-4">
                          <p className="text-xs text-gray-500 mb-2">Follow us:</p>
                          <div className="flex gap-3">
                            {listing.instagram_url && (
                              <a href={listing.instagram_url} target="_blank" rel="noopener noreferrer" className="text-pink-600 hover:text-pink-700" title="Instagram">
                                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
                              </a>
                            )}
                            {listing.facebook_url && (
                              <a href={listing.facebook_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-700" title="Facebook">
                                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                              </a>
                            )}
                            {listing.tiktok_url && (
                              <a href={listing.tiktok_url} target="_blank" rel="noopener noreferrer" className="text-gray-900 hover:text-gray-700" title="TikTok">
                                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg>
                              </a>
                            )}
                            {listing.x_url && (
                              <a href={listing.x_url} target="_blank" rel="noopener noreferrer" className="text-gray-900 hover:text-gray-700" title="X (Twitter)">
                                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                              </a>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="flex gap-2">
                        {listing.google_maps_url && (
                          <a href={cleanMapsUrl(listing.google_maps_url) ?? listing.google_maps_url} target="_blank" rel="noopener noreferrer" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-center text-sm" onClick={() => { trackLeadAction('directions_click', listing.id); trackOutbound({ destination_url: listing.google_maps_url, link_type: 'directions', source_page: '/directory', listing_id: listing.id }) }}>
                            Maps
                          </a>
                        )}
                        {listing.website && (
                          <a href={listing.website} target="_blank" rel="noopener noreferrer" className="flex-1 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-center text-sm" onClick={() => { trackLeadAction('website_click', listing.id); trackOutbound({ destination_url: listing.website, link_type: 'website', source_page: '/directory', listing_id: listing.id }) }}>
                            Website
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <nav aria-label="Directory pages" className="mt-10 flex flex-wrap justify-center items-center gap-2">
                {(() => {
                  const base = 'px-3 py-2 rounded-lg border border-gray-300 text-sm font-medium hover:bg-gray-50'
                  const off = 'px-3 py-2 rounded-lg border border-gray-200 text-sm font-medium opacity-40 cursor-not-allowed'
                  const link = (n: number, label: string, cls: string, rel?: string) => (
                    <a
                      key={`${label}-${n}`}
                      href={pageHref(n)}
                      rel={rel}
                      aria-current={label === String(currentPage) ? 'page' : undefined}
                      onClick={(e) => { e.preventDefault(); goToPage(n) }}
                      className={cls}
                    >
                      {label}
                    </a>
                  )
                  const items: React.ReactNode[] = []
                  items.push(currentPage === 1 ? <span key="first" className={off}>« First</span> : link(1, '« First', base))
                  items.push(currentPage === 1 ? <span key="prev" className={off}>‹ Prev</span> : link(currentPage - 1, '‹ Prev', base, 'prev'))
                  const pages = Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter(page => page === 1 || page === totalPages || Math.abs(page - currentPage) <= 2)
                  pages.forEach((page, idx) => {
                    if (idx > 0 && page - pages[idx - 1] > 1) items.push(<span key={`dots-${page}`} className="px-2 text-gray-400">…</span>)
                    items.push(link(page, String(page), `px-4 py-2 rounded-lg border text-sm font-medium transition-all ${
                      currentPage === page ? 'bg-blue-600 text-white border-blue-600' : 'border-gray-300 hover:bg-gray-50'
                    }`))
                  })
                  items.push(currentPage === totalPages ? <span key="next" className={off}>Next ›</span> : link(currentPage + 1, 'Next ›', base, 'next'))
                  items.push(currentPage === totalPages ? <span key="last" className={off}>Last »</span> : link(totalPages, 'Last »', base))
                  return items
                })()}
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  )
}
