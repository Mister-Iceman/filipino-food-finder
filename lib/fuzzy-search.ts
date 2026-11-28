// Search helpers shared by the site search boxes.
//
// Goals: a name typed with different punctuation ("LA Chibugan" for
// "L.A. Chibugan", "maxs" for "Max's", "jolli-bee") or a small typo
// ("chibogan", "jolibee") still finds the place, ranked by how close it is.

const STOP_WORDS = new Set([
  'the', 'and', 'of', 'at', 'in', 'a', 'an', 'on', 'near', 'me', 'for',
  'filipino', 'pinoy', 'restaurant', 'restaurants', 'food', 'event', 'events',
])

/** Lowercase, drop accents, apostrophes and periods ("L.A." -> "la", "Max's" -> "maxs"),
 *  turn "&" into "and", and turn every other punctuation mark into a space. */
export function normalizeText(text: string | null | undefined): string {
  return (text || '')
    .normalize('NFKD')
    .toLowerCase()
    .replace(/\p{M}/gu, '')
    .replace(/['’‘`´.]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\b(saint|mount|fort)\b/g, (w) => SHORT_FORMS[w])
}

// Spelled-out and short forms count as the same word ("Saint Patrick" = "St. Patrick").
const SHORT_FORMS: Record<string, string> = { saint: 'st', mount: 'mt', fort: 'ft' }

/** The normalized text with no spaces at all, so "jolli bee" matches "jollibee". */
export function compactText(text: string | null | undefined): string {
  return normalizeText(text).replace(/ /g, '')
}

/** Pulls a 5-digit zip out of a query: "lechon 90026" -> { zip: '90026', rest: 'lechon' }. */
export function extractZip(query: string): { zip: string | null; rest: string } {
  const m = /(?:^|\s)(\d{5})(?:-\d{4})?(?=\s|$)/.exec(query.trim())
  if (!m) return { zip: null, rest: query.trim() }
  return { zip: m[1], rest: (query.slice(0, m.index) + ' ' + query.slice(m.index + m[0].length)).trim() }
}

/** Edit distance (swapped neighbours count as one edit), giving up early once it is above max. */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  const rows: number[][] = [Array.from({ length: b.length + 1 }, (_, j) => j)]
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    let rowMin = i
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(rows[i - 1][j] + 1, cur[j - 1] + 1, rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, rows[i - 2][j - 2] + 1)
      cur[j] = v
      rowMin = Math.min(rowMin, v)
    }
    if (rowMin > max) return max + 1
    rows.push(cur)
  }
  return rows[a.length][b.length]
}

function trigrams(text: string): Set<string> {
  const set = new Set<string>()
  for (const word of text.split(' ')) {
    if (!word) continue
    const padded = `  ${word} `
    for (let i = 0; i < padded.length - 2; i++) set.add(padded.slice(i, i + 3))
  }
  return set
}

/** Trigram similarity from 0 to 1, the same idea as Postgres pg_trgm. */
export function similarity(a: string, b: string): number {
  const A = trigrams(a)
  const B = trigrams(b)
  if (!A.size || !B.size) return 0
  let shared = 0
  A.forEach((g) => { if (B.has(g)) shared++ })
  return shared / (A.size + B.size - shared)
}

function allowedEdits(term: string): number {
  if (term.length >= 8) return 2
  if (term.length >= 4) return 1
  return 0
}

/** How close a word list comes to one search term: 1 for a hit, less for a typo, 0 for none. */
function termCloseness(term: string, text: string, words: string[]): number {
  if (text.includes(term)) return 1
  const max = allowedEdits(term)
  if (!max) return 0
  let best = 0
  for (const w of words) {
    if (w.length < 3) continue
    const d = editDistance(term, w, max)
    if (d <= max) best = Math.max(best, 1 - d / (term.length + 1))
    // A typo at the start of a longer word: "chibog" in "chibogan".
    else if (w.length > term.length) {
      const d2 = editDistance(term, w.slice(0, term.length), max)
      if (d2 <= max) best = Math.max(best, 0.9 - d2 / (term.length + 1))
    }
  }
  return best
}

export type SearchQuery = {
  text: string
  compact: string
  terms: string[]
  keyTerms: string[]
}

export function prepareQuery(raw: string): SearchQuery {
  const text = normalizeText(raw)
  const terms = text ? text.split(' ') : []
  const keyTerms = terms.filter((t) => !STOP_WORDS.has(t))
  return { text, compact: text.replace(/ /g, ''), terms, keyTerms: keyTerms.length ? keyTerms : terms }
}

export type SearchDoc = {
  name: string
  nameCompact: string
  nameWords: string[]
  all: string
  allCompact: string
  allWords: string[]
}

/** Pre-normalizes a record once: its name, plus the other fields worth searching. */
export function makeSearchDoc(name: string | null | undefined, others: (string | null | undefined)[]): SearchDoc {
  const n = normalizeText(name)
  const all = normalizeText([name, ...others].filter(Boolean).join(' '))
  return {
    name: n,
    nameCompact: n.replace(/ /g, ''),
    nameWords: n.split(' '),
    all,
    allCompact: all.replace(/ /g, ''),
    allWords: Array.from(new Set(all.split(' '))),
  }
}

/** Exact matches score 500 and up (higher when it is the name), close matches 1 to 499, no match 0. */
export function scoreDoc(q: SearchQuery, doc: SearchDoc): number {
  if (!q.terms.length) return 0
  if (doc.nameCompact === q.compact) return 1000
  if (q.compact.length >= 3 && doc.nameCompact.startsWith(q.compact)) return 900
  if (q.compact.length >= 3 && doc.nameCompact.includes(q.compact)) return 850
  if (q.terms.every((t) => doc.name.includes(t))) return 800
  if (q.keyTerms.every((t) => doc.name.includes(t))) return 750
  if (q.terms.every((t) => doc.all.includes(t) || (t.length >= 3 && doc.allCompact.includes(t)))) return 600
  if (q.keyTerms.every((t) => doc.all.includes(t))) return 550

  // Close matches: every key word nearly matches, or the whole name looks alike.
  let total = 0
  for (const t of q.keyTerms) {
    const inName = termCloseness(t, doc.name, doc.nameWords)
    const c = inName > 0 ? inName : termCloseness(t, doc.all, doc.allWords) * 0.8
    if (c <= 0) { total = -1; break }
    total += c
  }
  const termScore = total > 0 ? total / q.keyTerms.length : 0
  const nameSim = q.compact.length >= 4 ? similarity(q.text, doc.name) : 0
  const compactSim = q.compact.length >= 4 ? similarity(q.compact, doc.nameCompact) : 0
  const sim = Math.max(nameSim, compactSim)
  const best = Math.max(termScore * 0.9, sim >= 0.35 ? sim : 0)
  return best > 0 ? Math.round(best * 499) : 0
}

/** Scores every record and keeps the exact matches, or the close ones when nothing is exact.
 *  Returns them best first, with whether they are close matches only. */
export function rankBySearch<T>(items: T[], raw: string, docOf: (item: T) => SearchDoc): { results: T[]; scores: Map<T, number>; closeOnly: boolean } {
  const q = prepareQuery(raw)
  const scores = new Map<T, number>()
  if (!q.terms.length) return { results: items, scores, closeOnly: false }
  for (const item of items) {
    const s = scoreDoc(q, docOf(item))
    if (s > 0) scores.set(item, s)
  }
  const exact = items.filter((i) => (scores.get(i) ?? 0) >= 500)
  const pool = exact.length ? exact : items.filter((i) => scores.has(i))
  const results = [...pool].sort((a, b) => (scores.get(b) ?? 0) - (scores.get(a) ?? 0))
  return { results, scores, closeOnly: !exact.length && results.length > 0 }
}

export function milesBetween(a: [number, number], b: [number, number]): number {
  const R = 3958.8
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(b[0] - a[0])
  const dLng = toRad(b[1] - a[1])
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}
