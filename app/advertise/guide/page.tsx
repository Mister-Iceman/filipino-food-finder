import type { Metadata } from 'next'
import AdvertiseGuide from '../../components/advertising/AdvertiseGuide'
import { FFNM_THEME } from '../../components/advertising/theme'

const description =
  'Every Filipino Food Near Me advertising package explained: prices, founding rates, coverage, where ads appear, approval, reporting, renewal and country availability.'

export const metadata: Metadata = {
  title: 'Advertising Guide — Filipino Food Near Me',
  description,
  alternates: { canonical: '/advertise/guide' },
  openGraph: { title: 'Advertising Guide — Filipino Food Near Me', description, siteName: 'Filipino Food Near Me', locale: 'en_US', type: 'website' },
}

export default function AdvertiseGuidePage() {
  return <AdvertiseGuide theme={FFNM_THEME} />
}
