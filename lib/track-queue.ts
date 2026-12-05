// Small client-side queue for FFNM visit tracking.
// Items are batched and posted to /api/track/, which validates them and writes
// with the server key. While the page is open we post with a normal fetch;
// only when the page is being left do we use sendBeacon, which is what makes
// the last batch survive the page closing.

const ENDPOINT = '/api/track/' // trailing slash: the site redirects /api/track to it
const MAX_BATCH = 20
const FLUSH_MS = 1500

export type TrackItem = Record<string, unknown> & { k: string }

let queue: TrackItem[] = []
let timer: ReturnType<typeof setTimeout> | null = null
let listening = false

function send(items: TrackItem[], leaving: boolean) {
  try {
    const body = JSON.stringify({ e: items })
    if (leaving && navigator.sendBeacon?.(ENDPOINT, new Blob([body], { type: 'text/plain' }))) return
    void fetch(ENDPOINT, {
      method: 'POST',
      body,
      keepalive: true,
      headers: { 'Content-Type': 'text/plain' },
    }).catch(() => {})
  } catch {}
}

export function flushTracking(leaving = false) {
  if (timer) { clearTimeout(timer); timer = null }
  while (queue.length) send(queue.splice(0, MAX_BATCH), leaving)
}

export function enqueueTracking(item: TrackItem) {
  if (typeof window === 'undefined') return
  if (!listening) {
    listening = true
    window.addEventListener('pagehide', () => flushTracking(true))
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushTracking(true)
    })
  }
  queue.push(item)
  if (queue.length >= MAX_BATCH) flushTracking()
  else if (!timer) timer = setTimeout(() => flushTracking(), FLUSH_MS)
}
