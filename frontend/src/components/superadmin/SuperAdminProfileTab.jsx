import { useState, useEffect } from 'react'
import API from '../../services/api'
import { UserCircle, Save } from 'lucide-react'

export default function SuperAdminProfileTab() {
  const [profile, setProfile] = useState(null)
  const [phone, setPhone] = useState('')
  const [officeLocation, setOfficeLocation] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const res = await API.get('/super-admin/profile')
        const p = res.data.profile || {}
        setProfile(p)
        setPhone(p.phone || '')
        setOfficeLocation(p.office_location || '')
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load profile')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setMsg('')
    try {
      const res = await API.patch('/super-admin/profile', {
        phone,
        office_location: officeLocation,
      })
      setMsg(res.data.message || 'Profile updated')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="bg-white rounded-xl shadow-sm p-8 text-center text-xs text-gray-500">Loading profile...</div>
  }

  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-[#142B4A]">Super Admin Profile</h1>
        <p className="text-sm text-gray-500">Protected identity fields are read-only; contact details can be updated</p>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}
      {msg && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">{msg}</div>}

      <form onSubmit={handleSave} className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 space-y-4">
        <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
          <div className="p-3 rounded-full bg-red-50 text-[#7B1113]">
            <UserCircle size={28} />
          </div>
          <div>
            <div className="text-base font-bold text-[#142B4A]">{profile?.name}</div>
            <div className="text-xs text-gray-500">{profile?.designation} · {profile?.employee_id}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Full Name (Read-only)</label>
            <input type="text" readOnly value={profile?.name || ''} className="w-full px-3 py-2 text-xs border rounded-lg bg-gray-100 text-gray-600" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Email (Read-only)</label>
            <input type="text" readOnly value={profile?.email || ''} className="w-full px-3 py-2 text-xs border rounded-lg bg-gray-100 text-gray-600" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Employee ID (Read-only)</label>
            <input type="text" readOnly value={profile?.employee_id || ''} className="w-full px-3 py-2 text-xs border rounded-lg bg-gray-100 text-gray-600" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Role (Read-only)</label>
            <input type="text" readOnly value={profile?.role || ''} className="w-full px-3 py-2 text-xs border rounded-lg bg-gray-100 text-gray-600" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Phone</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 9876543210"
              className="w-full px-3 py-2 text-xs border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Office Location</label>
            <input
              type="text"
              value={officeLocation}
              onChange={(e) => setOfficeLocation(e.target.value)}
              placeholder="Admin Block, Room 101"
              className="w-full px-3 py-2 text-xs border rounded-lg"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-[#7B1113] text-white hover:opacity-90 disabled:opacity-50"
        >
          <Save size={14} /> {saving ? 'Saving...' : 'Save Contact Details'}
        </button>
      </form>
    </div>
  )
}
