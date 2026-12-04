'use client'

import { adminLogin } from '@/lib/adminClient'
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'


const CATEGORIES = [
  'Restaurant',
  'Bakery, Dessert & Cafe',
  'Supermarket & Grocery',
  'Food Truck & Pop-Up',
  'Quick Bites & Turo-Turo',
]

const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA',
  'KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ',
  'NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT',
  'VA','WA','WV','WI','WY',
]

interface DuplicateWarning {
  name: string
  address_street: string | null
}

export default function AddBusinessPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [isAuthenticated, setIsAuthenticated] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [duplicateWarning, setDuplicateWarning] = useState<DuplicateWarning | null>(null)
  const [confirmedDifferent, setConfirmedDifferent] = useState(false)
  const duplicateTimerRef = useRef<NodeJS.Timeout | null>(null)

  const [form, setForm] = useState({
    name: '',
    category_primary: 'Restaurant',
    address_street: '',
    city: '',
    state: 'CA',
    zip: '',
    phone: '',
    website: '',
    google_maps_url: '',
    description: '',
    hours: '',
    google_rating: '',
    google_reviews_count: '',
  })

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  // Debounced duplicate check: triggers when name + address_street are both filled
  useEffect(() => {
    if (!isAuthenticated) return
    if (!form.name.trim() || !form.address_street.trim()) {
      setDuplicateWarning(null)
      return
    }

    if (duplicateTimerRef.current) clearTimeout(duplicateTimerRef.current)
    duplicateTimerRef.current = setTimeout(async () => {
      const { data } = await supabase
        .from('listings')
        .select('name, address_street')
        .ilike('name', `%${form.name.trim()}%`)
        .ilike('city', form.city.trim())
        .ilike('state', form.state)
        .limit(1)

      if (data && data.length > 0) {
        setDuplicateWarning(data[0])
        setConfirmedDifferent(false)
      } else {
        setDuplicateWarning(null)
      }
    }, 500)

    return () => { if (duplicateTimerRef.current) clearTimeout(duplicateTimerRef.current) }
  }, [form.name, form.address_street, form.city, form.state, isAuthenticated])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (await adminLogin(password)) {
      setIsAuthenticated(true)
    } else {
      alert('Incorrect password')
    }
  }

  const set = (field: string, value: string) =>
    setForm(prev => ({ ...prev, [field]: value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!form.name || !form.address_street || !form.city || !form.state || !form.zip) {
      setError('Please fill in all required fields.')
      return
    }

    if (duplicateWarning && !confirmedDifferent) {
      setError('A similar listing was found in this city. Please confirm this is a different location by checking the checkbox above.')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/admin/add-listing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Failed to add listing.')
        setLoading(false)
        return
      }
      router.push('/admin/submissions?added=1')
    } catch (err) {
      setError('Network error. Please try again.')
      setLoading(false)
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
        <div className="max-w-md w-full">
          <div className="bg-white rounded-xl shadow-lg p-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-6 text-center">Admin Login</h1>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Enter admin password"
                />
              </div>
              <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg">
                Login
              </button>
            </form>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-3xl mx-auto px-4">
        <div className="flex justify-between items-center mb-8">
          <div>
            <a href="/admin/submissions" className="text-blue-600 hover:underline text-sm inline-block mb-2">
              ← Back to Submissions
            </a>
            <h1 className="text-4xl font-bold text-gray-900">Add Business Listing</h1>
            <p className="text-gray-600 mt-1">Manually insert a listing directly into the database</p>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-8">
          {error && (
            <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-lg mb-6 text-sm">
              {error}
            </div>
          )}

          {/* Duplicate warning banner */}
          {duplicateWarning && (
            <div className="bg-yellow-50 border border-yellow-300 px-4 py-4 rounded-lg mb-6">
              <p className="text-yellow-800 text-sm font-medium mb-3">
                ⚠️ A listing with a similar name already exists in this city:{' '}
                <strong>{duplicateWarning.name}</strong>
                {duplicateWarning.address_street ? ` at ${duplicateWarning.address_street}` : ''}.
                Are you sure this is a different location?
              </p>
              <label className="flex items-center gap-2 text-sm text-yellow-900 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={confirmedDifferent}
                  onChange={e => setConfirmedDifferent(e.target.checked)}
                  className="w-4 h-4 accent-yellow-600"
                />
                Yes, this is a different location
              </label>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Business Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Business Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.name}
                onChange={e => set('name', e.target.value)}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="e.g. Jollibee Los Angeles"
              />
            </div>

            {/* Category */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category <span className="text-red-500">*</span>
              </label>
              <select
                value={form.category_primary}
                onChange={e => set('category_primary', e.target.value)}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
              >
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {/* Address */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Street Address <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.address_street}
                onChange={e => set('address_street', e.target.value)}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="e.g. 123 Main St"
              />
            </div>

            {/* City / State / Zip */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  City <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.city}
                  onChange={e => set('city', e.target.value)}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Los Angeles"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  State <span className="text-red-500">*</span>
                </label>
                <select
                  value={form.state}
                  onChange={e => set('state', e.target.value)}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                >
                  {US_STATES.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Zip <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.zip}
                  onChange={e => set('zip', e.target.value)}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="90001"
                />
              </div>
            </div>

            {/* Phone */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
              <input
                type="text"
                value={form.phone}
                onChange={e => set('phone', e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="(213) 555-0123"
              />
            </div>

            {/* Website */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Website URL</label>
              <input
                type="url"
                value={form.website}
                onChange={e => set('website', e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="https://example.com"
              />
            </div>

            {/* Google Maps URL */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Google Maps URL</label>
              <input
                type="url"
                value={form.google_maps_url}
                onChange={e => set('google_maps_url', e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="https://maps.google.com/..."
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                value={form.description}
                onChange={e => set('description', e.target.value)}
                rows={4}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                placeholder="Brief description of the business..."
              />
            </div>

            {/* Hours */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Hours of Operation</label>
              <textarea
                value={form.hours}
                onChange={e => set('hours', e.target.value)}
                rows={3}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                placeholder={"Mon–Fri: 10am–9pm\nSat–Sun: 11am–8pm"}
              />
            </div>

            {/* Google Rating + Reviews */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Google Rating</label>
                <input
                  type="number"
                  min="0"
                  max="5"
                  step="0.1"
                  value={form.google_rating}
                  onChange={e => set('google_rating', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="e.g. 4.5"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Google Reviews Count</label>
                <input
                  type="number"
                  min="0"
                  value={form.google_reviews_count}
                  onChange={e => set('google_reviews_count', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="e.g. 124"
                />
              </div>
            </div>

            {/* Slug preview */}
            {form.name && form.city && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Generated Slug <span className="text-gray-400 font-normal">(read-only — uniqueness checked on submit)</span>
                </label>
                <input
                  type="text"
                  readOnly
                  value={[form.name, form.city, form.state]
                    .map(s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''))
                    .join('-')}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg bg-gray-50 text-gray-600 font-mono text-sm cursor-default"
                />
              </div>
            )}

            <div className="flex gap-4 pt-2">
              <button
                type="submit"
                disabled={loading || (!!duplicateWarning && !confirmedDifferent)}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-lg disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {loading ? 'Adding...' : 'Add Business Listing'}
              </button>
              <a
                href="/admin/submissions"
                className="px-8 bg-gray-200 hover:bg-gray-300 text-gray-900 font-bold py-3 rounded-lg text-center"
              >
                Cancel
              </a>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
