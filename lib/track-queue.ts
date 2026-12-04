// Browser-side queue for visit tracking.
// Every event goes to /api/track, which validates it, rate-limits by IP and
// writes it with the server key. The browser key can no longer write, change
// or delete analytics rows. Events are batched so a page view costs one
// request, and sendBeacon makes sure the last batch survives leaving the page.

export type TrackItem = Record<string, unknown> & { k: string }

const ENDPOINT = '/api/track'
const MAX_BATCH = 20
const FLUSH_MS = 1500

let queue: TrackItem[] = []
let timer: ReturnType<typeof setTimeout> | null = null
let listening = false

function send(items: TrackItem[]) {
  try {
    const body = JSON.stringify({ e: items })
    if (navigator.sendBeacon?.(ENDPOINT, new Blob([body], { type: 'text/plain' }))) return
    void fetch(ENDPOINT, { method: 'POST', body, keepalive: true }).catch(() => {})
  } catch {
    // never break the page
  }
}

export function flushTracking() {
  if (timer) { clearTimeout(timer); timer = null }
  while (queue.length) send(queue.splice(0, MAX_BATCH))
}

export function enqueueTracking(item: TrackItem) {
  if (typeof window === 'undefined') return
  if (!listening) {
    listening = true
    window.addEventListener('pagehide', flushTracking)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushTracking()
    })
  }
  queue.push(item)
  if (queue.length >= MAX_BATCH) flushTracking()
  else if (!timer) timer = setTimeout(flushTracking, FLUSH_MS)
}
