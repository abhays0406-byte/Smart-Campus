import { useState, useEffect } from 'react'
import API from '../../services/api'
import { User, Phone, Mail, Briefcase, Building2, Save, CheckCircle, AlertCircle } from 'lucide-react'

export default function TeacherProfileTab() {
  const [profile, setProfile] = useState(null)
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    setLoading(true)
    API.get('/teacher/profile')
      .then((res) => {
        const p = res.data?.profile
        setProfile(p)
        setPhone(p?.phone || '')
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Failed to load profile')
      })
      .finally(() => setLoading(false))
  }, [])

  const handleSave = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setSaving(true)
    try {
      const res = await API.patch('/teacher/profile', { phone })
      setProfile((prev) => ({ ...prev, phone: res.data?.profile?.phone || phone }))
      setSuccess('Phone number updated successfully.')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update phone number')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">Loading profile...</div>
  }

  if (!profile) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-5 flex items-center gap-2 text-sm">
        <AlertCircle size={18} />
        <span>{error || 'Profile not found'}</span>
      </div>
    )
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#7B1113]">My Profile</h1>
        <p className="text-gray-500 text-sm mt-0.5">
          View your institutional details. Only your contact phone number can be updated here.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3.5 flex items-center gap-2 text-sm">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 rounded-xl p-3.5 flex items-center gap-2 text-sm">
          <CheckCircle size={16} />
          <span>{success}</span>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-3.5 bg-gray-50 rounded-lg">
            <p className="text-xs text-gray-500 flex items-center gap-1.5"><User size={13} /> Full Name</p>
            <p className="font-semibold text-gray-900 mt-1">{profile.name}</p>
          </div>
          <div className="p-3.5 bg-gray-50 rounded-lg min-w-0">
            <p className="text-xs text-gray-500 flex items-center gap-1.5"><Mail size={13} /> Email</p>
            <p className="font-semibold text-gray-900 mt-1 break-all">{profile.email}</p>
          </div>
          <div className="p-3.5 bg-gray-50 rounded-lg">
            <p className="text-xs text-gray-500 flex items-center gap-1.5"><Briefcase size={13} /> Employee ID (Read-Only)</p>
            <p className="font-semibold text-gray-900 mt-1">{profile.employee_id || '—'}</p>
          </div>
          <div className="p-3.5 bg-gray-50 rounded-lg">
            <p className="text-xs text-gray-500 flex items-center gap-1.5"><Briefcase size={13} /> Designation (Read-Only)</p>
            <p className="font-semibold text-gray-900 mt-1">{profile.designation || '—'}</p>
          </div>
          <div className="p-3.5 bg-gray-50 rounded-lg sm:col-span-2">
            <p className="text-xs text-gray-500 flex items-center gap-1.5"><Building2 size={13} /> Department (Read-Only)</p>
            <p className="font-semibold text-gray-900 mt-1">{profile.department_name || '—'}</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="pt-4 border-t border-gray-100 space-y-3">
          <div>
            <label htmlFor="teacher-phone" className="block text-xs font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5">
              <Phone size={13} /> Contact Phone Number
            </label>
            <input
              id="teacher-phone"
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Enter phone number"
              className="w-full sm:w-80 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-[#7B1113]"
              required
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#7B1113] text-white text-sm font-medium rounded-lg hover:bg-[#5e0d0e] disabled:opacity-50"
          >
            <Save size={15} />
            {saving ? 'Saving...' : 'Update Phone'}
          </button>
        </form>
      </div>
    </div>
  )
}
