import {
  FENM_MATRIX, FFNM_MATRIX, cadence, foundingCents, money, primaryProducts,
} from '@/lib/advertising/packages'
import type { AdTheme } from './theme'

/** Side-by-side comparison as a real table, readable by screen readers. */
export default function ComparisonTable({ theme }: { theme: AdTheme }) {
  const products = primaryProducts(theme.site)
  const matrix = theme.site === 'ffnm' ? FFNM_MATRIX : FENM_MATRIX
  return (
    <div className="relative max-w-full overflow-x-auto rounded-2xl bg-white shadow-sm" style={{ border: '1px solid #E5E7EB' }}>
      <table className="w-full min-w-[560px] text-left text-sm">
        <caption className="sr-only">Comparison of {theme.siteName} advertising packages</caption>
        <thead>
          <tr style={{ background: theme.ink, color: '#fff' }}>
            <th scope="col" className="px-4 py-3 font-semibold">What you get</th>
            {products.map((p) => (
              <th key={p.id} scope="col" className="px-4 py-3 text-center font-semibold">{p.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-gray-100">
            <th scope="row" className="px-4 py-3 font-semibold text-gray-900">Standard price (USD)</th>
            {products.map((p) => (
              <td key={p.id} className="px-4 py-3 text-center font-bold text-gray-900">{money(p.prices.USD)}{cadence(p)}</td>
            ))}
          </tr>
          <tr className="border-b border-gray-100" style={{ background: theme.tint }}>
            <th scope="row" className="px-4 py-3 font-semibold text-gray-900">Founding rate (USD, introductory)</th>
            {products.map((p) => (
              <td key={p.id} className="px-4 py-3 text-center font-bold" style={{ color: theme.primary }}>{money(foundingCents(p, 'USD'))}{cadence(p)}</td>
            ))}
          </tr>
          <tr className="border-b border-gray-100">
            <th scope="row" className="px-4 py-3 font-semibold text-gray-900">Canada (CAD, when available)</th>
            {products.map((p) => (
              <td key={p.id} className="px-4 py-3 text-center text-gray-700">{money(p.prices.CAD)}{cadence(p)}</td>
            ))}
          </tr>
          {matrix.map((row) => (
            <tr key={row.label} className="border-b border-gray-100">
              <th scope="row" className="px-4 py-2.5 font-normal text-gray-700">{row.label}</th>
              {products.map((p) => {
                const v = row.values[p.id]
                return (
                  <td key={p.id} className="px-4 py-2.5 text-center">
                    {v === true ? (
                      <span style={{ color: theme.primary }} className="font-bold">✓<span className="sr-only"> Included</span></span>
                    ) : v === false ? (
                      <span className="text-gray-300">–<span className="sr-only"> Not included</span></span>
                    ) : (
                      <span className="text-gray-700">{v}</span>
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
