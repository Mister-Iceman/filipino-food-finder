import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { createClient } from '@supabase/supabase-js'

// Admin-only listing writes. The admin pages used to write the listings table
// from the browser with the public key, which meant the database had to let
// anyone write it. These writes now run here, on the server, with the server
// key, behind the admin sign-in (middleware gates every /api/admin route).

function db() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  )
}

// Fields the admin "Add restaurant" form sends. Anything else is ignored.
const TEXT_FIELDS = [
  'name', 'address_street', 'city', 'state', 'zip', 'country', 'phone',
  'website', 'google_maps_url', 'category_primary', 'category_secondary',
  'hours', 'instagram_url', 'facebook_url', 'tiktok_url', 'x_url',
] as const

function revalidateDirectory() {
  for (const p of ['/', '/directory', '/restaurants', '/bakeries', '/grocery-stores', '/food-trucks', '/quick-bites']) {
    revalidatePath(p)
  }
}

// Create a listing from the admin form.
export async function POST(request: NextRequest) {
  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const row: Record<string, unknown> = {}
  for (const key of TEXT_FIELDS) {
    const v = body[key]
    if (typeof v === 'string') row[key] = v
  }
  if (!row.name || !row.city || !row.state) {
    return NextResponse.json({ error: 'Name, city and state are required' }, { status: 400 })
  }

  const rating = body.google_rating
  const reviews = body.google_reviews_count
  row.google_rating = rating === null || rating === '' || rating === undefined ? null : Number(rating)
  row.google_reviews_count = reviews === null || reviews === '' || reviews === undefined ? 0 : parseInt(String(reviews), 10) || 0
  if (row.google_rating !== null && !Number.isFinite(row.google_rating as number)) row.google_rating = null

  const { data, error } = await db().from('listings').insert([row]).select('id, slug').single()
  if (error) {
    console.error('[admin/listings] insert failed:', error.message)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  revalidateDirectory()
  return NextResponse.json({ success: true, id: data?.id, slug: data?.slug })
}

// Turn the "show on FENM" sponsor flag on or off for one listing.
export async function PATCH(request: NextRequest) {
  let body: { id?: unknown; show_on_fenm?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const id = Number(body.id)
  if (!Number.isInteger(id) || id <= 0 || typeof body.show_on_fenm !== 'boolean') {
    return NextResponse.json({ error: 'id and show_on_fenm (true or false) are required' }, { status: 400 })
  }

  const { error } = await db().from('listings').update({ show_on_fenm: body.show_on_fenm }).eq('id', id)
  if (error) {
    console.error('[admin/listings] update failed:', error.message)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
