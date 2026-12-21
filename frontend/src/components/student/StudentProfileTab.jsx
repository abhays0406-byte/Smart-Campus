import { useState, useEffect, useCallback } from 'react'
import API from '../../services/api'
import {
  User, GraduationCap, Users, FileText, Award, Upload, Download,
  Trash2, Pencil, Plus, X, Camera, CheckCircle2, AlertCircle
} from 'lucide-react'

export default function StudentProfileTab() {
  const [profile, setProfile] = useState(null)
  const [photoUrl, setPhotoUrl] = useState(null)
  const [documents, setDocuments] = useState([])
  const [achievements, setAchievements] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Personal edit state
  const [editingPersonal, setEditingPersonal] = useState(false)
  const [personalForm, setPersonalForm] = useState({
    phone: '', address: '', dob: '', gender: '',
    emergency_contact: '', father_name: '', mother_name: ''
  })

  // Document upload state
  const [docTitle, setDocTitle] = useState('')
  const [docType, setDocType] = useState('certificate')
  const [docFile, setDocFile] = useState(null)
  const [uploadingDoc, setUploadingDoc] = useState(false)
  const [deleteDocTarget, setDeleteDocTarget] = useState(null)

  // Achievement modal state
  const [showAchModal, setShowAchModal] = useState(false)
  const [editingAchId, setEditingAchId] = useState(null)
  const [achForm, setAchForm] = useState({ title: '', category: 'academic', description: '', achieved_on: '' })

  const loadAll = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [pRes, dRes, aRes] = await Promise.all([
        API.get('/students/me'),
        API.get('/students/me/documents'),
        API.get('/students/me/achievements'),
      ])
      const p = pRes.data
      setProfile(p)
      setPersonalForm({
        phone: p.phone || '',
        address: p.address || '',
        dob: p.dob ? String(p.dob).slice(0, 10) : '',
        gender: p.gender || '',
        emergency_contact: p.emergency_contact || '',
        father_name: p.father_name || '',
        mother_name: p.mother_name || '',
      })
      setDocuments(dRes.data || [])
      setAchievements(aRes.data || [])
      if (p.has_photo) {
        try {
          const ph = await API.get('/students/me/photo', { responseType: 'blob' })
          setPhotoUrl(URL.createObjectURL(ph.data))
        } catch {
          setPhotoUrl(null)
        }
      } else {
        setPhotoUrl(null)
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load student profile')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const handleSavePersonal = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    try {
      await API.patch('/students/me', {
        phone: personalForm.phone || null,
        address: personalForm.address || null,
        dob: personalForm.dob || null,
        gender: personalForm.gender || null,
        emergency_contact: personalForm.emergency_contact || null,
        father_name: personalForm.father_name || null,
        mother_name: personalForm.mother_name || null,
      })
      setEditingPersonal(false)
      setSuccess('Personal information updated')
      loadAll()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile')
    }
  }

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setError('')
    setSuccess('')
    const fd = new FormData()
    fd.append('files', file)
    try {
      await API.post('/students/me/photo', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      setSuccess('Profile photo updated')
      loadAll()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload photo')
    }
  }

  const handleRemovePhoto = async () => {
    setError('')
    setSuccess('')
    try {
      await API.delete('/students/me/photo')
      setPhotoUrl(null)
      setSuccess('Profile photo removed')
      loadAll()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove photo')
    }
  }

  const handleDocUpload = async (e) => {
    e.preventDefault()
    if (!docFile || !docTitle.trim()) return
    setUploadingDoc(true)
    setError('')
    setSuccess('')
    const fd = new FormData()
    fd.append('title', docTitle.trim())
    fd.append('doc_type', docType)
    fd.append('files', docFile)
    try {
      await API.post('/students/me/documents', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      setDocTitle('')
      setDocFile(null)
      setSuccess('Document uploaded')
      loadAll()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload document')
    } finally {
      setUploadingDoc(false)
    }
  }

  const handleDocDownload = async (doc) => {
    try {
      const res = await API.get(`/students/me/documents/${doc.id}/download`, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = doc.file_name || 'document'
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      setError('Failed to download document')
    }
  }

  const confirmDeleteDoc = async () => {
    if (!deleteDocTarget) return
    try {
      await API.delete(`/students/me/documents/${deleteDocTarget.id}`)
      setDeleteDocTarget(null)
      setSuccess('Document deleted')
      loadAll()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete document')
      setDeleteDocTarget(null)
    }
  }

  const handleSaveAchievement = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    try {
      const payload = {
        title: achForm.title,
        category: achForm.category,
        description: achForm.description || null,
        achieved_on: achForm.achieved_on || null,
      }
      if (editingAchId) {
        await API.patch(`/students/me/achievements/${editingAchId}`, payload)
        setSuccess('Achievement updated')
      } else {
        await API.post('/students/me/achievements', payload)
        setSuccess('Achievement added')
      }
      setShowAchModal(false)
      setEditingAchId(null)
      setAchForm({ title: '', category: 'academic', description: '', achieved_on: '' })
      loadAll()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save achievement')
    }
  }

  const handleDeleteAchievement = async (id) => {
    setError('')
    setSuccess('')
    try {
      await API.delete(`/students/me/achievements/${id}`)
      setSuccess('Achievement deleted')
      loadAll()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete achievement')
    }
  }

  if (loading) return <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-400">Loading profile...</div>
  if (!profile) return <div className="bg-white rounded-xl shadow-sm p-10 text-center text-red-500">{error || 'Profile unavailable'}</div>

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 rounded-xl p-3.5 text-sm">
          <AlertCircle size={16} /> {error}
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl p-3.5 text-sm">
          <CheckCircle2 size={16} /> {success}
        </div>
      )}

      {/* 1. Personal Information */}
      <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
          <div className="flex items-center gap-4">
            <div className="relative w-16 h-16 rounded-full bg-[#7B1113]/10 flex items-center justify-center overflow-hidden flex-shrink-0 border border-[#7B1113]/20">
              {photoUrl ? (
                <img src={photoUrl} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <User size={28} className="text-[#7B1113]" />
              )}
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#7B1113]">{profile.name}</h2>
              <p className="text-xs text-gray-500">{profile.email}</p>
              <div className="flex items-center gap-3 mt-1.5">
                <label className="inline-flex items-center gap-1 text-xs font-medium text-[#B5541A] hover:underline cursor-pointer">
                  <Camera size={13} /> Upload Photo
                  <input type="file" accept="image/png,image/jpeg" onChange={handlePhotoUpload} className="hidden" />
                </label>
                {photoUrl && (
                  <button onClick={handleRemovePhoto} className="text-xs text-red-600 hover:underline">Remove</button>
                )}
              </div>
            </div>
          </div>
          <button
            onClick={() => setEditingPersonal(!editingPersonal)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#7B1113] text-[#7B1113] hover:bg-[#7B1113] hover:text-white text-xs font-medium transition-colors self-start"
          >
            <Pencil size={14} /> {editingPersonal ? 'Cancel' : 'Edit Personal Info'}
          </button>
        </div>

        {editingPersonal ? (
          <form onSubmit={handleSavePersonal} className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-gray-100">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Phone</label>
              <input value={personalForm.phone} onChange={e => setPersonalForm({ ...personalForm, phone: e.target.value })}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Emergency Contact</label>
              <input value={personalForm.emergency_contact} onChange={e => setPersonalForm({ ...personalForm, emergency_contact: e.target.value })}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Date of Birth</label>
              <input type="date" value={personalForm.dob} onChange={e => setPersonalForm({ ...personalForm, dob: e.target.value })}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Gender</label>
              <select value={personalForm.gender} onChange={e => setPersonalForm({ ...personalForm, gender: e.target.value })}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]">
                <option value="">Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Father's Name</label>
              <input value={personalForm.father_name} onChange={e => setPersonalForm({ ...personalForm, father_name: e.target.value })}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Mother's Name</label>
              <input value={personalForm.mother_name} onChange={e => setPersonalForm({ ...personalForm, mother_name: e.target.value })}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-gray-600 mb-1">Address</label>
              <textarea rows={2} value={personalForm.address} onChange={e => setPersonalForm({ ...personalForm, address: e.target.value })}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A] resize-none" />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#7B1113] hover:bg-[#5f0d0f] text-white text-sm font-medium">
                Save Changes
              </button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-gray-100 text-sm">
            <div><p className="text-xs text-gray-400">Phone</p><p className="font-medium text-[#142B4A]">{profile.phone || '—'}</p></div>
            <div><p className="text-xs text-gray-400">Date of Birth</p><p className="font-medium text-[#142B4A]">{profile.dob ? String(profile.dob).slice(0, 10) : '—'}</p></div>
            <div><p className="text-xs text-gray-400">Gender</p><p className="font-medium text-[#142B4A]">{profile.gender || '—'}</p></div>
            <div><p className="text-xs text-gray-400">Emergency Contact</p><p className="font-medium text-[#142B4A]">{profile.emergency_contact || '—'}</p></div>
            <div className="sm:col-span-2"><p className="text-xs text-gray-400">Address</p><p className="font-medium text-[#142B4A]">{profile.address || '—'}</p></div>
          </div>
        )}
      </div>

      {/* 2. Academic Information (Read-only) & 3. Guardian Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
          <div className="flex items-center gap-2 mb-4">
            <GraduationCap size={18} className="text-[#7B1113]" />
            <h3 className="font-bold text-[#142B4A]">Academic Information</h3>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div><p className="text-xs text-gray-400">Roll Number</p><p className="font-medium text-[#142B4A]">{profile.roll_number}</p></div>
            <div><p className="text-xs text-gray-400">Registration No.</p><p className="font-medium text-[#142B4A]">{profile.registration_number || '—'}</p></div>
            <div><p className="text-xs text-gray-400">Department</p><p className="font-medium text-[#142B4A]">{profile.department} ({profile.dept_code})</p></div>
            <div><p className="text-xs text-gray-400">Semester / Section</p><p className="font-medium text-[#142B4A]">Sem {profile.semester} · {profile.section || '—'}</p></div>
            <div><p className="text-xs text-gray-400">Batch</p><p className="font-medium text-[#142B4A]">{profile.batch || '—'}</p></div>
            <div><p className="text-xs text-gray-400">Admission Year</p><p className="font-medium text-[#142B4A]">{profile.admission_year}</p></div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
          <div className="flex items-center gap-2 mb-4">
            <Users size={18} className="text-[#B5541A]" />
            <h3 className="font-bold text-[#142B4A]">Guardian Information</h3>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div><p className="text-xs text-gray-400">Father's Name</p><p className="font-medium text-[#142B4A]">{profile.father_name || '—'}</p></div>
            <div><p className="text-xs text-gray-400">Mother's Name</p><p className="font-medium text-[#142B4A]">{profile.mother_name || '—'}</p></div>
            <div><p className="text-xs text-gray-400">Guardian Name</p><p className="font-medium text-[#142B4A]">{profile.guardian_name || '—'}</p></div>
            <div><p className="text-xs text-gray-400">Guardian Phone</p><p className="font-medium text-[#142B4A]">{profile.guardian_phone || '—'}</p></div>
            <div className="col-span-2"><p className="text-xs text-gray-400">Guardian Email</p><p className="font-medium text-[#142B4A]">{profile.guardian_email || '—'}</p></div>
          </div>
        </div>
      </div>

      {/* 4. Documents */}
      <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
        <div className="flex items-center gap-2 mb-4">
          <FileText size={18} className="text-[#7B1113]" />
          <h3 className="font-bold text-[#142B4A]">Documents</h3>
        </div>
        <form onSubmit={handleDocUpload} className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-4">
          <input required value={docTitle} onChange={e => setDocTitle(e.target.value)} placeholder="Document title"
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]" />
          <select value={docType} onChange={e => setDocType(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]">
            <option value="certificate">Certificate</option>
            <option value="identity">Identity Document</option>
            <option value="marksheet">Marksheet</option>
            <option value="other">Other</option>
          </select>
          <input required type="file" onChange={e => setDocFile(e.target.files?.[0] || null)}
            className="text-xs text-gray-600 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#7B1113]/10 file:text-[#7B1113]" />
          <button type="submit" disabled={uploadingDoc}
            className="inline-flex items-center justify-center gap-1.5 bg-[#7B1113] hover:bg-[#5f0d0f] text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50">
            <Upload size={15} /> {uploadingDoc ? 'Uploading...' : 'Upload'}
          </button>
        </form>
        {documents.length === 0 ? (
          <p className="text-sm text-gray-400 py-4 text-center">No documents uploaded yet</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {documents.map(doc => (
              <div key={doc.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#142B4A] truncate">{doc.title}</p>
                  <p className="text-xs text-gray-400 capitalize">{doc.doc_type} · {doc.file_name} · {new Date(doc.created_at).toLocaleDateString()}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button onClick={() => handleDocDownload(doc)} title="Download" className="p-1.5 text-gray-500 hover:text-[#142B4A]">
                    <Download size={16} />
                  </button>
                  <button onClick={() => setDeleteDocTarget(doc)} title="Delete" className="p-1.5 text-gray-400 hover:text-red-500">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 5. Achievements */}
      <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Award size={18} className="text-[#B5541A]" />
            <h3 className="font-bold text-[#142B4A]">Achievements</h3>
          </div>
          <button
            onClick={() => { setEditingAchId(null); setAchForm({ title: '', category: 'academic', description: '', achieved_on: '' }); setShowAchModal(true) }}
            className="inline-flex items-center gap-1.5 bg-[#B5541A] hover:bg-[#964313] text-white px-3 py-1.5 rounded-lg text-xs font-medium"
          >
            <Plus size={14} /> Add Achievement
          </button>
        </div>
        {achievements.length === 0 ? (
          <p className="text-sm text-gray-400 py-4 text-center">No achievements added yet</p>
        ) : (
          <div className="space-y-3">
            {achievements.map(a => (
              <div key={a.id} className="p-3.5 rounded-lg border border-gray-100 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-[#142B4A]">{a.title}</p>
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium capitalize bg-[#7B1113]/10 text-[#7B1113]">{a.category}</span>
                  </div>
                  {a.description && <p className="text-xs text-gray-600 mt-1">{a.description}</p>}
                  {a.achieved_on && <p className="text-xs text-gray-400 mt-1">{new Date(a.achieved_on).toLocaleDateString()}</p>}
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => {
                      setEditingAchId(a.id)
                      setAchForm({ title: a.title, category: a.category, description: a.description || '', achieved_on: a.achieved_on ? String(a.achieved_on).slice(0, 10) : '' })
                      setShowAchModal(true)
                    }}
                    className="p-1 text-gray-400 hover:text-[#142B4A]"
                  >
                    <Pencil size={15} />
                  </button>
                  <button onClick={() => handleDeleteAchievement(a.id)} className="p-1 text-gray-400 hover:text-red-500">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete Document Confirmation */}
      {deleteDocTarget && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-sm">
            <h3 className="text-base font-bold text-[#142B4A] mb-2">Delete Document?</h3>
            <p className="text-sm text-gray-600 mb-5">Are you sure you want to delete "{deleteDocTarget.title}"?</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setDeleteDocTarget(null)} className="px-4 py-2 rounded-lg border border-gray-200 text-sm">Cancel</button>
              <button onClick={confirmDeleteDoc} className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-medium">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Achievement Modal */}
      {showAchModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[#7B1113]">{editingAchId ? 'Edit Achievement' : 'Add Achievement'}</h3>
              <button onClick={() => setShowAchModal(false)} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveAchievement} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Title</label>
                <input required value={achForm.title} onChange={e => setAchForm({ ...achForm, title: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Category</label>
                  <select value={achForm.category} onChange={e => setAchForm({ ...achForm, category: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]">
                    <option value="academic">Academic</option>
                    <option value="extracurricular">Extracurricular</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Date</label>
                  <input type="date" value={achForm.achieved_on} onChange={e => setAchForm({ ...achForm, achieved_on: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
                <textarea rows={3} value={achForm.description} onChange={e => setAchForm({ ...achForm, description: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A] resize-none" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowAchModal(false)} className="px-4 py-2 rounded-lg border border-gray-200 text-sm">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#7B1113] hover:bg-[#5f0d0f] text-white text-sm font-medium">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
