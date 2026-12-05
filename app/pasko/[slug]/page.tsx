import Link from 'next/link'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { SITE_URL } from '@/lib/listing-url'
import { PASKO_ARTICLES, getPaskoArticle } from '@/lib/pasko-articles'
import { FOOD_ART, Parol, StarField } from '../../components/pasko/ChristmasArt'

export const dynamicParams = false

export function generateStaticParams() {
  return PASKO_ARTICLES.map((a) => ({ slug: a.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const a = getPaskoArticle(slug)
  if (!a) return {}
  const url = `${SITE_URL}/pasko/${a.slug}/`
  return {
    title: `${a.title} | Filipino Food Near Me`,
    description: a.description,
    alternates: { canonical: url },
    openGraph: { title: a.title, description: a.description, type: 'article', url },
  }
}

export default async function PaskoArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const a = getPaskoArticle(slug)
  if (!a) notFound()
  const Art = FOOD_ART[a.art]
  const others = PASKO_ARTICLES.filter((x) => x.slug !== a.slug)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: a.title,
    description: a.description,
    mainEntityOfPage: `${SITE_URL}/pasko/${a.slug}/`,
    publisher: { '@type': 'Organization', name: 'Filipino Food Near Me', url: SITE_URL },
  }

  return (
    <div className="min-h-screen bg-[#FFF8F0]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="relative overflow-hidden text-white" style={{ background: 'linear-gradient(160deg,#0B1D4D 0%,#0038A8 50%,#7A0A17 100%)' }}>
        <StarField className="absolute inset-0 w-full h-full" />
        <div className="relative max-w-4xl mx-auto px-4 py-12 md:py-16 grid md:grid-cols-[1fr_220px] gap-8 items-center">
          <div>
            <nav aria-label="Breadcrumb" className="mb-5 text-sm text-white/70">
              <Link href="/" className="hover:text-white">Home</Link>
              <span className="mx-2">/</span>
              <Link href="/pasko/" className="hover:text-white">Pasko</Link>
            </nav>
            <p className="uppercase tracking-widest text-xs font-bold mb-3 text-[#FCD116]">{a.kicker} · {a.readMinutes} min read</p>
            <h1 className="text-3xl md:text-5xl font-extrabold leading-tight">{a.title}</h1>
          </div>
          <div className="rounded-3xl bg-white/10 p-4">
            <Art className="w-full h-auto" />
          </div>
        </div>
        <div className="relative flex h-2">
          <div className="flex-1 bg-[#0038A8]" />
          <div className="flex-1 bg-[#FCD116]" />
          <div className="flex-1 bg-[#CE1126]" />
        </div>
      </div>

      <article className="max-w-3xl mx-auto px-4 py-10">
        <div className="mb-8 flex items-center gap-3 rounded-xl border border-dashed border-[#FCD116] bg-[#FFFBEA] px-4 py-3 text-sm">
          <Parol size={26} glow={false} />
          <p className="text-gray-700">
            Pasko is presented by <Link href="/advertise#sponsorships" className="font-semibold text-[#CE1126] hover:underline">your business here</Link>.
          </p>
        </div>

        {a.sections.map((s, i) => (
          <section key={i} className="mb-7">
            {s.heading ? <h2 className="text-2xl font-bold text-gray-900 mb-3">{s.heading}</h2> : null}
            {s.paragraphs.map((p, j) => (
              <p key={j} className={`text-gray-800 leading-relaxed mb-4 ${i === 0 && j === 0 ? 'text-lg' : ''}`}>{p}</p>
            ))}
          </section>
        ))}

        <div className="mt-10 rounded-2xl bg-white border border-gray-200 p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-3">Keep exploring</h2>
          <ul className="grid sm:grid-cols-2 gap-2">
            {a.related.map((r) => (
              <li key={r.href}>
                <a href={r.href} className="text-[#CE1126] font-semibold hover:underline">{r.label} →</a>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-10">
          <h2 className="text-lg font-bold text-gray-900 mb-4">More Pasko stories</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {others.map((o) => {
              const OArt = FOOD_ART[o.art]
              return (
                <Link key={o.slug} href={`/pasko/${o.slug}/`} className="group flex items-center gap-4 bg-white rounded-xl border border-gray-200 p-3 hover:shadow-lg">
                  <div className="w-20 h-16 shrink-0 rounded-lg bg-[#FFF4E5] flex items-center justify-center">
                    <OArt className="w-16 h-12" />
                  </div>
                  <span className="text-sm font-bold text-gray-900 group-hover:text-[#CE1126] leading-snug">{o.title}</span>
                </Link>
              )
            })}
          </div>
          <Link href="/pasko/" className="inline-block mt-6 font-semibold text-[#0038A8] hover:underline">← Back to the Pasko guide</Link>
        </div>
      </article>
    </div>
  )
}
