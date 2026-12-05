import { handleInterest } from '../../../../lib/advertising/interest'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  return handleInterest(req, 'ffnm')
}
