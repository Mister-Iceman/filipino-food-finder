import Link from 'next/link'
import type { Metadata } from 'next'
import { listingPath, SITE_URL } from '@/lib/listing-url'
import { optimizedImageUrl } from '@/lib/optimized-image'
import {
  FENM_ORIGIN,
  formatDate,
  getChristmasEvents,
  getChristmasSpots,
  type HolidayEvent,
  type Spot,
} from '@/lib/christmas-data'
import { PASKO_ARTICLES } from '@/lib/pasko-articles'
import { Belen, FOOD_ART, Parol, ParolGarland, StarField, type FoodArtKey } from '../components/pasko/ChristmasArt'
import ChristmasCountdown from '../components/pasko/ChristmasCountdown'

// Pasko: the Filipino Christmas food hub. Listings and events come straight
// from the database (refreshed daily); the stories and art are our own.
export const revalidate = 86400

const PAGE_PATH = '/pasko/'
const TITLE = 'Pasko: Filipino Christmas Food Guide, Noche Buena & Simbang Gabi'
const DESCRIPTION =
  'Everything for a Filipino Christmas: the Noche Buena table, bibingka and puto bumbong after Simbang Gabi, Media Noche, and where to get lechon, bakery treats and party trays near you.'

export const metadata: Metadata = {
  title: `${TITLE} | Filipino Food Near Me`,
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}${PAGE_PATH}` },
  openGraph: { title: TITLE, description: DESCRIPTION, type: 'website', url: `${SITE_URL}${PAGE_PATH}` },
}

const RED = '#CE1126'
const BLUE = '#0038A8'
const GOLD = '#FCD116'

const TABLE: { key: FoodArtKey; name: string; note: string; href: string }[] = [
  { key: 'hamon', name: 'Hamon', note: 'Sweet glazed Christmas ham, sliced thin with pandesal.', href: '/pasko/noche-buena-table/' },
  { key: 'queso-de-bola', name: 'Queso de bola', note: 'The round Edam cheese in red wax, a December must.', href: '/pasko/noche-buena-table/' },
  { key: 'lechon', name: 'Lechon', note: 'Whole roast pig with crackling skin. Order it early.', href: '/dishes/lechon/' },
  { key: 'pancit', name: 'Pancit', note: 'Long noodles for a long life, at every celebration.', href: '/dishes/pancit/' },
  { key: 'bibingka', name: 'Bibingka', note: 'Rice cake baked in banana leaves, eaten after Simbang Gabi.', href: '/dishes/bibingka/' },
  { key: 'puto-bumbong', name: 'Puto bumbong', note: 'Purple sticky rice steamed in bamboo, with coconut and sugar.', href: '/pasko/bibingka-puto-bumbong-simbang-gabi/' },
  { key: 'ensaymada', name: 'Ensaymada', note: 'Buttery brioche topped with sugar and cheese.', href: '/bakeries/' },
  { key: 'fruit-salad', name: 'Fruit salad', note: 'Fruit cocktail, cream and condensed milk, served cold.', href: '/pasko/noche-buena-table/' },
  { key: 'leche-flan', name: 'Leche flan', note: 'Silky caramel custard, the dessert everyone fights over.', href: '/cultural-knowledge-base/filipino-sweet-tooth-desserts-bakery/' },
  { key: 'round-fruits', name: '12 round fruits', note: "For luck at Media Noche on New Year's Eve.", href: '/pasko/media-noche-new-years-eve/' },
]

const MORE_READING = [
  {
    title: 'The Story Behind Lechon: The King of Filipino Feasts',
    href: '/cultural-knowledge-base/story-behind-lechon-king-of-filipino-feasts/',
    image: optimizedImageUrl('https://kjhufdervnyuayhiwqtc.supabase.co/storage/v1/object/public/article-images/hero-lechon.png', 640),
    alt: 'Whole roasted lechon',
  },
  {
    title: "The Long Life of Pancit: The Philippines' Noodle Culture",
    href: '/cultural-knowledge-base/long-life-of-pancit-filipino-noodle-culture/',
    image: '/images/long-life-pancit.jpg',
    alt: 'A platter of pancit',
  },
  {
    title: 'Beyond Ube: Filipino Desserts, Kakanin and Kapeng Barako',
    href: '/cultural-knowledge-base/filipino-sweet-tooth-desserts-bakery/',
    image: '/images/beyond-ube.jpg',
    alt: 'Filipino desserts and kakanin',
  },
]

function SponsorStrip() {
  return (
    <div className="rounded-2xl border-2 border-dashed p-6 md:p-8 flex flex-col md:flex-row items-center gap-6 text-center md:text-left" style={{ borderColor: GOLD, background: '#FFFBEA' }}>
      <Parol size={64} glow={false} />
      <div className="flex-1">
        <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: '#A16207' }}>
          Pasko presented by
        </p>
        <h2 className="text-2xl font-bold text-gray-900 mb-1">Your Filipino business here</h2>
        <p className="text-gray-700">
          One sponsor can present this whole Christmas guide on Filipino Food Near Me through the season, with a
          link back on Filipino Events Near Me&apos;s Pasko page.
        </p>
      </div>
      <Link
        href="/advertise#sponsorships"
        className="shrink-0 text-white font-semibold px-6 py-3 rounded-lg shadow hover:opacity-90 transition-opacity"
        style={{ background: RED }}
      >
        Sponsor Pasko
      </Link>
    </div>
  )
}

function SpotCard({ spot }: { spot: Spot }) {
  return (
    <Link
      href={listingPath(spot)}
      className="block bg-white rounded-xl border border-gray-200 p-5 hover:shadow-lg hover:border-red-300 transition-all"
    >
      <h3 className="font-bold text-gray-900 mb-1">{spot.name}</h3>
      <p className="text-sm text-gray-600 mb-2">{[spot.city, spot.state].filter(Boolean).join(', ')}</p>
      {spot.google_rating ? (
        <p className="text-sm text-gray-700">
          ⭐ {Number(spot.google_rating).toFixed(1)}
          {spot.google_reviews_count ? (
            <span className="text-gray-500"> · {spot.google_reviews_count.toLocaleString()} Google reviews</span>
          ) : null}
        </p>
      ) : null}
    </Link>
  )
}

function EventRow({ event }: { event: HolidayEvent }) {
  return (
    <li>
      <a
        href={`${FENM_ORIGIN}/events/${event.slug}`}
        className="block bg-white/95 rounded-xl p-4 hover:bg-white transition-colors h-full"
      >
        <p className="text-sm font-semibold mb-1" style={{ color: RED }}>{formatDate(event.start_date)}</p>
        <h3 className="font-bold text-gray-900 mb-1 leading-snug">{event.title}</h3>
        <p className="text-sm text-gray-600">
          {[event.venue_name, [event.city, event.state].filter(Boolean).join(', ')].filter(Boolean).join(' · ')}
        </p>
      </a>
    </li>
  )
}

export default async function PaskoPage() {
  const [spots, events] = await Promise.all([getChristmasSpots(), getChristmasEvents()])
  const upcoming = events.slice(0, 6)

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Pasko', item: `${SITE_URL}${PAGE_PATH}` },
    ],
  }

  const foodSections: { id: string; title: string; blurb: string; search: string; rows: Spot[] }[] = [
    {
      id: 'lechon',
      title: 'Lechon for the Noche Buena table',
      blurb: 'Places where reviewers mention lechon. Whole lechon and lechon belly sell out in late December, so call ahead and ask how far in advance they take orders.',
      search: 'lechon',
      rows: spots.lechon,
    },
    {
      id: 'bakeries',
      title: 'Bakeries for bibingka, ensaymada and ube',
      blurb: 'Filipino bakeries whose reviews mention holiday favorites like bibingka, puto bumbong, ensaymada and ube. Ask what they bake for the season.',
      search: 'bakery',
      rows: spots.bakeries,
    },
    {
      id: 'party-trays',
      title: 'Party trays and catering',
      blurb: 'Spots whose reviews mention catering or party trays of pancit, lumpia and more. Holiday dates fill up early, so check with them before you plan around a tray.',
      search: 'catering',
      rows: spots.trays,
    },
  ]

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(180deg,#FFF8F0 0%,#FFFFFF 40%,#FFF5F5 100%)' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />

      {/* Hero: night sky, hanging parols */}
      <div className="relative overflow-hidden text-white" style={{ background: `linear-gradient(160deg,#0B1D4D 0%,${BLUE} 45%,#7A0A17 100%)` }}>
        <StarField className="absolute inset-0 w-full h-full" />
        <ParolGarland className="relative w-full max-w-5xl mx-auto -mb-6 md:-mb-10 h-28 md:h-44" />
        <div className="relative max-w-5xl mx-auto px-4 pb-14 md:pb-20">
          <nav aria-label="Breadcrumb" className="mb-5 text-sm text-white/70">
            <Link href="/" className="hover:text-white">Home</Link>
            <span className="mx-2">/</span>
            <span className="text-white">Pasko</span>
          </nav>
          <p className="uppercase tracking-[0.3em] text-sm font-bold mb-3" style={{ color: GOLD }}>Maligayang Pasko</p>
          <h1 className="text-4xl md:text-6xl font-extrabold mb-5 leading-tight">
            Paskong Pinoy:<br className="hidden md:block" /> the Filipino Christmas food guide
          </h1>
          <p className="text-lg md:text-xl max-w-3xl leading-relaxed text-white/90">
            The longest Christmas in the world runs on food. From bibingka after Simbang Gabi to the Noche Buena
            spread and the twelve round fruits of Media Noche, here is what to eat and where to find it near you.
          </p>
          <div className="mt-6">
            <ChristmasCountdown />
          </div>
          <div className="flex flex-wrap gap-3 mt-7 text-sm">
            {[
              ['#noche-buena', 'Noche Buena table'],
              ['#stories', 'Pasko stories'],
              ['#events', 'Simbang Gabi & events'],
              ['#lechon', 'Lechon'],
              ['#bakeries', 'Bakeries'],
              ['#party-trays', 'Party trays'],
            ].map(([href, label]) => (
              <a key={href} href={href} className="bg-white/15 hover:bg-white/25 border border-white/20 px-4 py-2 rounded-full">
                {label}
              </a>
            ))}
          </div>
        </div>
        {/* flag stripe */}
        <div className="relative flex h-2">
          <div className="flex-1" style={{ background: BLUE }} />
          <div className="flex-1" style={{ background: GOLD }} />
          <div className="flex-1" style={{ background: RED }} />
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-12 space-y-16">
        <SponsorStrip />

        {/* Noche Buena table */}
        <section id="noche-buena" className="scroll-mt-24">
          <div className="text-center mb-8">
            <p className="uppercase tracking-widest text-xs font-bold mb-2" style={{ color: RED }}>December 24</p>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">What&apos;s on the Noche Buena table</h2>
            <p className="text-gray-700 max-w-2xl mx-auto">
              The Christmas Eve feast, after mass and close to midnight. Tap any dish to learn more or find it near you.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {TABLE.map((d) => {
              const Art = FOOD_ART[d.key]
              return (
                <Link
                  key={d.key}
                  href={d.href}
                  className="group bg-white rounded-2xl border border-gray-200 p-4 text-center hover:shadow-lg hover:-translate-y-0.5 transition-all"
                >
                  <div className="rounded-xl mb-3 py-2" style={{ background: '#FFF4E5' }}>
                    <Art className="w-full h-20 md:h-24" />
                  </div>
                  <h3 className="font-bold text-gray-900 group-hover:text-red-700">{d.name}</h3>
                  <p className="text-xs text-gray-600 mt-1 leading-snug">{d.note}</p>
                </Link>
              )
            })}
          </div>
        </section>

        {/* Stories */}
        <section id="stories" className="scroll-mt-24">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <p className="uppercase tracking-widest text-xs font-bold mb-2" style={{ color: BLUE }}>Read</p>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900">Pasko stories</h2>
            </div>
          </div>
          <div className="grid md:grid-cols-3 gap-6 mb-6">
            {PASKO_ARTICLES.map((a, i) => {
              const Art = FOOD_ART[a.art]
              const bg = [RED, BLUE, '#0E7C3A'][i % 3]
              return (
                <Link key={a.slug} href={`/pasko/${a.slug}/`} className="group rounded-2xl overflow-hidden bg-white border border-gray-200 hover:shadow-xl transition-all">
                  <div className="relative h-44 flex items-center justify-center" style={{ background: bg }}>
                    <StarField className="absolute inset-0 w-full h-full opacity-70" />
                    <Art className="relative h-32 w-auto drop-shadow-lg" />
                  </div>
                  <div className="p-5">
                    <p className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: bg }}>{a.kicker} · {a.readMinutes} min read</p>
                    <h3 className="text-lg font-bold text-gray-900 group-hover:text-red-700 leading-snug">{a.title}</h3>
                    <p className="text-sm text-gray-600 mt-2 line-clamp-3">{a.description}</p>
                  </div>
                </Link>
              )
            })}
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {MORE_READING.map((r) => (
              <Link key={r.href} href={r.href} className="group flex gap-4 items-center bg-white rounded-xl border border-gray-200 p-3 hover:shadow-lg transition-all">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.image} alt={r.alt} loading="lazy" className="w-24 h-20 object-cover rounded-lg shrink-0" />
                <h3 className="text-sm font-bold text-gray-900 group-hover:text-red-700 leading-snug">{r.title}</h3>
              </Link>
            ))}
          </div>
        </section>

        {/* Events: Simbang Gabi and Christmas events on FENM */}
        <section id="events" className="scroll-mt-24 relative overflow-hidden rounded-3xl text-white p-6 md:p-10" style={{ background: `linear-gradient(135deg,#0B1D4D,${BLUE})` }}>
          <StarField className="absolute inset-0 w-full h-full" />
          <div className="relative grid md:grid-cols-[1fr_220px] gap-6 items-center mb-6">
            <div>
              <p className="uppercase tracking-widest text-xs font-bold mb-2" style={{ color: GOLD }}>From Filipino Events Near Me</p>
              <h2 className="text-3xl md:text-4xl font-bold mb-3">Simbang Gabi and Christmas events</h2>
              <p className="text-white/85 max-w-2xl">
                Simbang Gabi runs nine nights, December 16 to 24, and many parishes serve bibingka and puto bumbong
                afterward. Find masses, parol festivals and Christmas parties near you.
              </p>
            </div>
            <Belen className="hidden md:block w-full h-auto" />
          </div>
          {upcoming.length > 0 ? (
            <ul className="relative grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
              {upcoming.map((e) => (
                <EventRow key={e.id} event={e} />
              ))}
            </ul>
          ) : null}
          <a
            href={`${FENM_ORIGIN}/pasko`}
            className="relative inline-block font-bold px-6 py-3 rounded-lg shadow hover:opacity-90"
            style={{ background: GOLD, color: '#0B1D4D' }}
          >
            See every Christmas event on Pasko →
          </a>
        </section>

        {foodSections.map((s) => (
          <section key={s.id} id={s.id} className="scroll-mt-24">
            <h2 className="text-3xl font-bold text-gray-900 mb-3 flex items-center gap-3">
              <Parol size={28} glow={false} color={s.id === 'bakeries' ? BLUE : RED} />
              {s.title}
            </h2>
            <p className="text-gray-700 mb-6 max-w-3xl">{s.blurb}</p>
            {s.rows.length > 0 ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {s.rows.map((spot) => (
                  <SpotCard key={spot.id} spot={spot} />
                ))}
              </div>
            ) : (
              <p className="text-gray-600">Nothing listed here yet.</p>
            )}
            <Link
              href={`/directory/?search=${encodeURIComponent(s.search)}`}
              className="inline-block mt-5 text-red-700 font-semibold hover:underline"
            >
              Find {s.search === 'bakery' ? 'bakeries' : s.search} near you →
            </Link>
          </section>
        ))}

        <div className="bg-white rounded-2xl border border-gray-200 p-6 md:p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Own a Filipino restaurant or bakery?</h2>
          <p className="text-gray-700 mb-4">
            Make sure holiday customers can find you. Listing is free, and you can claim your page to update your
            hours and holiday ordering details.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/add-business/" className="text-white font-semibold px-5 py-2.5 rounded-lg" style={{ background: RED }}>Add your business</Link>
            <Link href="/advertise#sponsorships" className="border border-gray-300 hover:border-red-400 text-gray-800 font-semibold px-5 py-2.5 rounded-lg">Sponsor Pasko</Link>
          </div>
        </div>

        <p className="text-xs text-gray-500">
          Listings and events come from Filipino Food Near Me and Filipino Events Near Me and refresh daily. Ratings
          are from Google. Always confirm dates, hours and holiday ordering with the business or parish.
        </p>
      </div>
    </div>
  )
}
