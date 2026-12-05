'use client'

import {
  createContext, useContext, useEffect, useRef, useCallback, ReactNode,
} from 'react'
import { usePathname } from 'next/navigation'
import { enqueueTracking, flushTracking } from '../../../lib/track-queue'

// All writes go to /api/track (validated and written server-side); the
// browser key can't write, change or delete analytics rows.

// ─── Types ────────────────────────────────────────────────────────────────────

interface TrackerContextValue {
  sessionId: string
  visitorId: string
  trackInteraction: (params: InteractionParams) => void
  trackSearch: (params: SearchParams) => void
  trackOutbound: (params: OutboundParams) => void
}

interface InteractionParams {
  interaction_type: string
  listing_id?: string | number
  listing_name?: string
  listing_category?: string
  listing_city?: string
  metadata?: Record<string, unknown>
}

interface SearchParams {
  query: string
  results_count?: number
  clicked_result_id?: string
  clicked_result_name?: string
  filters_used?: Record<string, unknown>
}

interface OutboundParams {
  destination_url: string
  link_type?: string
  source_page?: string
  listing_id?: string | number
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getOrCreate(storage: Storage, key: string, factory: () => string): string {
  let val = storage.getItem(key)
  if (!val) {
    val = factory()
    storage.setItem(key, val)
  }
  return val
}

function uuid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

function getUTMParams(): Record<string, string | null> {
  if (typeof window === 'undefined') return {}
  const p = new URLSearchParams(window.location.search)
  return {
    utm_source: p.get('utm_source'),
    utm_medium: p.get('utm_medium'),
    utm_campaign: p.get('utm_campaign'),
  }
}

// ─── Context ──────────────────────────────────────────────────────────────────

const TrackerContext = createContext<TrackerContextValue | null>(null)

// Kept outside the component so a remount during the same page load (which
// resets refs) can't count the same session or page view a second time.
let sessionSent = false
let lastPv: { path: string; at: number; step: number } | null = null
const SAME_VIEW_MS = 3000

export function useTracker(): TrackerContextValue {
  const ctx = useContext(TrackerContext)
  if (!ctx) throw new Error('useTracker must be used inside <FFNMTracker>')
  return ctx
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function FFNMTracker({ children }: { children: ReactNode }) {
  const pathname = usePathname()

  // IDs initialised lazily on first render (client only)
  const visitorIdRef = useRef<string>('')
  const sessionIdRef = useRef<string>('')
  const sessionStartedRef = useRef(false)

  // Page-level tracking state
  const pageStartRef = useRef<number>(Date.now())
  const maxScrollRef = useRef<number>(0)
  const pagePathRef = useRef<string>('')
  const stepRef = useRef<number>(0)

  // ── Init visitor + session IDs once on mount ──────────────────────────────
  useEffect(() => {
    try {
      visitorIdRef.current = getOrCreate(localStorage, 'ffnm_vid', uuid)
      sessionIdRef.current = getOrCreate(sessionStorage, 'ffnm_sid', uuid)
    } catch {
      visitorIdRef.current = uuid()
      sessionIdRef.current = uuid()
    }

    if (!sessionStartedRef.current && !sessionSent) {
      sessionStartedRef.current = true
      sessionSent = true
      const utm = getUTMParams()
      enqueueTracking({
        k: 'session',
        session_id: sessionIdRef.current,
        visitor_id: visitorIdRef.current,
        entry_page: window.location.pathname,
        referrer: document.referrer || null,
        utm_source: utm.utm_source ?? null,
        utm_medium: utm.utm_medium ?? null,
        utm_campaign: utm.utm_campaign ?? null,
      })
    }

    // End session on tab/window close — keepalive survives unload
    const handleUnload = () => {
      enqueueTracking({
        k: 'session_exit',
        session_id: sessionIdRef.current,
        visitor_id: visitorIdRef.current,
        exit_page: pagePathRef.current,
        page_count: stepRef.current,
        ended: true,
      })
      flushTracking(true)
    }

    window.addEventListener('pagehide', handleUnload)
    return () => window.removeEventListener('pagehide', handleUnload)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── Scroll depth tracker ──────────────────────────────────────────────────
  useEffect(() => {
    const handleScroll = () => {
      const el = document.documentElement
      const scrolled = el.scrollTop + el.clientHeight
      const total = el.scrollHeight
      if (total <= 0) return
      const pct = Math.round((scrolled / total) * 100)
      if (pct > maxScrollRef.current) maxScrollRef.current = pct
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // ── Page view tracking (fires on every pathname change) ───────────────────
  useEffect(() => {
    if (!visitorIdRef.current || !sessionIdRef.current) return

    // Same page already counted moments ago (tracker remounted): pick up its
    // state instead of recording it again
    if (!pagePathRef.current && lastPv && lastPv.path === pathname && Date.now() - lastPv.at < SAME_VIEW_MS) {
      pagePathRef.current = pathname
      pageStartRef.current = lastPv.at
      stepRef.current = lastPv.step
      return
    }

    // On page navigation, flush exit data for the previous page
    if (pagePathRef.current && pagePathRef.current !== pathname) {
      const elapsed = Math.round((Date.now() - pageStartRef.current) / 1000)
      const prevPath = pagePathRef.current

      enqueueTracking({
        k: 'pv_exit',
        session_id: sessionIdRef.current,
        visitor_id: visitorIdRef.current,
        page_path: prevPath,
        step_number: stepRef.current,
        duration_seconds: elapsed,
        scroll_depth: maxScrollRef.current,
        is_bounce: elapsed < 10 && stepRef.current <= 1,
      })
      enqueueTracking({
        k: 'session_exit',
        session_id: sessionIdRef.current,
        visitor_id: visitorIdRef.current,
        exit_page: pathname,
        page_count: stepRef.current + 1,
      })
    }

    // Reset per-page state
    pageStartRef.current = Date.now()
    maxScrollRef.current = 0
    pagePathRef.current = pathname
    stepRef.current += 1

    const utm = getUTMParams()
    const currentStep = stepRef.current
    lastPv = { path: pathname, at: pageStartRef.current, step: currentStep }

    // One item writes the page view and the journey step server-side
    enqueueTracking({
      k: 'pv',
      session_id: sessionIdRef.current,
      visitor_id: visitorIdRef.current,
      page_path: pathname,
      page_title: document.title || null,
      referrer: document.referrer || null,
      utm_source: utm.utm_source ?? null,
      utm_medium: utm.utm_medium ?? null,
      utm_campaign: utm.utm_campaign ?? null,
      screen_width: window.screen.width,
      screen_height: window.screen.height,
      step_number: currentStep,
    })
    // Send the page view (and, on first load, the session) right away rather
    // than waiting on the batch timer, so a visit is counted even if the timer
    // is delayed or the visitor leaves quickly.
    flushTracking()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  // ── Tracking helpers ──────────────────────────────────────────────────────

  const ids = () => ({ session_id: sessionIdRef.current, visitor_id: visitorIdRef.current })

  const trackInteraction = useCallback((params: InteractionParams) => {
    enqueueTracking({
      k: 'interaction',
      ...params,
      ...ids(),
      listing_id: params.listing_id != null ? String(params.listing_id) : null,
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const trackSearch = useCallback((params: SearchParams) => {
    enqueueTracking({ k: 'search', ...params, ...ids() })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const trackOutbound = useCallback((params: OutboundParams) => {
    // The user is leaving the page, so send right away
    enqueueTracking({
      k: 'outbound',
      ...params,
      ...ids(),
      listing_id: params.listing_id != null ? String(params.listing_id) : null,
    })
    flushTracking(true)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const value: TrackerContextValue = {
    sessionId: sessionIdRef.current,
    visitorId: visitorIdRef.current,
    trackInteraction,
    trackSearch,
    trackOutbound,
  }

  return (
    <TrackerContext.Provider value={value}>
      {children}
    </TrackerContext.Provider>
  )
}
