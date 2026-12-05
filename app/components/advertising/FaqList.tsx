import { buildFaq } from '@/lib/advertising/faq'
import type { AdTheme } from './theme'

export default function FaqList({ theme }: { theme: AdTheme }) {
  const faq = buildFaq(theme.site)
  return (
    <div className="divide-y divide-gray-200 rounded-2xl bg-white shadow-sm" style={{ border: '1px solid #E5E7EB' }}>
      {faq.map((f) => (
        <details key={f.id} id={`faq-${f.id}`} className="group px-5 py-4">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-4 font-semibold text-gray-900 focus:outline-none focus-visible:ring-4">
            <span>{f.q}</span>
            <span aria-hidden="true" className="text-xl leading-none transition-transform group-open:rotate-45" style={{ color: theme.primary }}>+</span>
          </summary>
          <p className="mt-2 text-sm leading-relaxed text-gray-700">{f.a}</p>
        </details>
      ))}
    </div>
  )
}
