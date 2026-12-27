import { useState, useEffect } from 'react'
import API from '../../services/api'
import { User, Mail, Briefcase, Phone, MapPin, Save, CheckCircle, AlertCircle } from 'lucide-react'

export default function DirectorProfileTab() {
  const [profile, setProfile] = useState(null)
  const [phone, setPhone] = useState('')
  const [officeLocation, setOfficeLocation] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    API.get('/director/profile')
      .then((res) => {
        const p = res.data?.profile
        setProfile(p)
        setPhone(p?.phone || '')
        setOfficeLocation(p?.office_location || '')
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load profile'))
      .finally(() => setLoading(false))
  }, [])

  const handleSave = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setSaving(true)
    try {
      const res = await API.patch('/director/profile', { phone, office_location: officeLocation })
      setProfile((prev) => ({
        ...prev,
        phone: res.data?.profile?.phone ?? phone,
        office_location: res.data?.profile?.office_location ?? officeLocation,
      }))
      setSuccess('Profile updated successfully.')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">Loading profile...</div>
  if (!profile) return <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm">{error || 'Profile not found'}</div>

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#142B4A]">Director Profile</h1>
        <p className="text-sm text-gray-500">Institutional details are read-only; you can update your phone and office location.</p>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3.5 text-sm flex items-center gap-2"><AlertCircle size={16} />{error}</div>}
      {success && <div className="bg-green-50 border border-green-200 text-green-700 rounded-xl p-3.5 text-sm flex items-center gap-2"><CheckCircle size={16} />{success}</div>}

      <div className="bg-white rounded-xl shadow-sm p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-3.5 bg-gray-50 rounded-lg min-w-0"><p className="text-xs text-gray-500 flex items-center gap-1.5"><User size={13} /> Full Name</p><p className="font-semibold text-[#142B4A] mt-1">{profile.name}</p></div>
          <div className="p-3.5 bg-gray-50 rounded-lg min-w-0"><p className="text-xs text-gray-500 flex items-center gap-1.5"><Mail size={13} /> Email</p><p className="font-semibold text-[#142B4A] mt-1 break-all">{profile.email}</p></div>
          <div className="p-3.5 bg-gray-50 rounded-lg"><p className="text-xs text-gray-500 flex items-center gap-1.5"><Briefcase size={13} /> Employee ID (Read-Only)</p><p className="font-semibold text-[#142B4A] mt-1">{profile.employee_id}</p></div>
          <div className="p-3.5 bg-gray-50 rounded-lg"><p className="text-xs text-gray-500 flex items-center gap-1.5"><Briefcase size={13} /> Designation (Read-Only)</p><p className="font-semibold text-[#142B4A] mt-1">{profile.designation}</p></div>
        </div>

        <form onSubmit={handleSave} className="pt-4 border-t border-gray-100 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="dir-phone" className="block text-xs font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5"><Phone size={13} /> Contact Phone</label>
              <input id="dir-phone" type="text" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Enter phone number"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-[#142B4A]" />
            </div>
            <div>
              <label htmlFor="dir-office" className="block text-xs font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5"><MapPin size={13} /> Office Location</label>
              <input id="dir-office" type="text" value={officeLocation} onChange={(e) => setOfficeLocation(e.target.value)} placeholder="e.g. Director Office, Block A"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-[#142B4A]" />
            </div>
          </div>
          <button type="submit" disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#142B4A] text-white text-sm font-medium rounded-lg hover:bg-[#1e3d68] disabled:opacity-50">
            <Save size={15} /> {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      </div>
    </div>
  )
}
