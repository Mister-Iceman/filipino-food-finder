import type { Metadata } from 'next'
import AdvertiseLanding from '../components/advertising/AdvertiseLanding'
import { FFNM_THEME } from '../components/advertising/theme'
import { getNetworkStats } from '../../lib/site-stats'

export const revalidate = 3600 // hourly, so directory figures stay current

const description =
  'Simple monthly advertising for Filipino restaurants, bakeries, grocery stores and food trucks: Local Hero, Regional Spotlight and Regional + Food & Culture. Founding rates 30% off for your first 12 months. Enrollment opening soon.'

export const metadata: Metadata = {
  title: 'Advertise Your Filipino Food Business — Filipino Food Near Me',
  description,
  alternates: { canonical: '/advertise' },
  openGraph: {
    title: 'Advertise Your Filipino Food Business — Filipino Food Near Me',
    description,
    siteName: 'Filipino Food Near Me',
    locale: 'en_US',
    type: 'website',
  },
}

export default async function AdvertisePage() {
  const stats = await getNetworkStats().catch(() => null)
  return <AdvertiseLanding theme={FFNM_THEME} stats={stats} />
}
