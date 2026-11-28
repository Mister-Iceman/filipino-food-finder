// Server-side only: the zip table is about 1 MB, so keep it out of browser code.
import centroids from './data/zip-centroids.json'

const table = centroids as unknown as Record<string, [number, number]>

/** Approximate center of a US zip code, or null when the zip is unknown. */
export function zipCenter(zip: string | null | undefined): [number, number] | null {
  const z = (zip || '').trim().slice(0, 5)
  if (!/^\d{5}$/.test(z)) return null
  return table[z] ?? null
}
