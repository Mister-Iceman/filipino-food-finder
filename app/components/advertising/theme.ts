import type { Site } from '@/lib/advertising/packages'

export type AdTheme = {
  site: Site
  siteName: string
  domain: string
  otherSiteName: string
  otherDomain: string
  primary: string // main brand color (buttons, headings)
  ink: string // dark text / hero background
  accent: string // flag red
  gold: string // sun gold
  surface: string // light section background
  tint: string // very light primary tint
  privacyPath: string // this site's privacy policy page
}

export const FFNM_THEME: AdTheme = {
  site: 'ffnm',
  siteName: 'Filipino Food Near Me',
  domain: 'filipinofoodnearme.org',
  otherSiteName: 'Filipino Events Near Me',
  otherDomain: 'www.filipinoeventsnearme.org',
  primary: '#0038A8',
  ink: '#0B1D4D',
  accent: '#CE1126',
  gold: '#FCD116',
  surface: '#FFF8EE',
  tint: '#EEF3FC',
  privacyPath: '/privacy',
}

export const FENM_THEME: AdTheme = {
  site: 'fenm',
  siteName: 'Filipino Events Near Me',
  domain: 'www.filipinoeventsnearme.org',
  otherSiteName: 'Filipino Food Near Me',
  otherDomain: 'filipinofoodnearme.org',
  primary: '#1B3A6B',
  ink: '#142D54',
  accent: '#CE1126',
  gold: '#D4A017',
  surface: '#F8F6F2',
  tint: '#EEF2F8',
  privacyPath: '/privacy-policy',
}
