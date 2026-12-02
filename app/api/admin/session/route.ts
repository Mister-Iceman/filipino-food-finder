import { NextRequest, NextResponse } from 'next/server'
import { adminConfigured, isAdminRequest } from '@/lib/adminAuth'

export async function GET(request: NextRequest) {
  return NextResponse.json({ ok: await isAdminRequest(request), configured: adminConfigured() })
}
