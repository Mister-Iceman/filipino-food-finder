import { NextRequest, NextResponse } from 'next/server'
import { zipCenter } from '@/lib/zip-center'

// Center point of a zip code, for "Filipino food near 90026" searches.
export async function GET(request: NextRequest) {
  const zip = request.nextUrl.searchParams.get('zip') ?? ''
  const center = zipCenter(zip)
  return NextResponse.json(
    { zip: zip.slice(0, 5), center },
    { headers: { 'Cache-Control': 'public, s-maxage=31536000, max-age=86400' } },
  )
}
