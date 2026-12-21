import { useState, useEffect, useCallback } from 'react'
import API from '../../services/api'
import {
  FileText, BookOpen, Calendar, Briefcase, Search, Plus, CheckCircle2, AlertCircle
} from 'lucide-react'

const SUBTABS = [
  { key: 'requests', label: 'Requests (Leave/Bonafide/ID/Complaint)', icon: FileText },
  { key: 'library', label: 'Library', icon: BookOpen },
  { key: 'events', label: 'Events & Clubs', icon: Calendar },
  { key: 'placements', label: 'Placements', icon: Briefcase },
  { key: 'lost_found', label: 'Lost & Found', icon: Search },
]

const STATUS_BADGE = {
  pending: 'bg-amber-100 text-amber-700',
  in_review: 'bg-blue-100 text-blue-700',
  approved: 'bg-emerald-100 text-emerald-700',
  resolved: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-red-100 text-red-700',
  cancelled: 'bg-gray-100 text-gray-600',
  open: 'bg-amber-100 text-amber-700',
  claimed: 'bg-blue-100 text-blue-700',
  closed: 'bg-gray-100 text-gray-600',
}

export default function StudentServicesTab() {
  const [subTab, setSubTab] = useState('requests')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Data states
  const [requests, setRequests] = useState([])
  const [books, setBooks] = useState([])
  const [bookSearch, setBookSearch] = useState('')
  const [events, setEvents] = useState([])
  const [clubs, setClubs] = useState([])
  const [drives, setDrives] = useState([])
  const [lostItems, setLostItems] = useState([])

  // Forms
  const [reqForm, setReqForm] = useState({ service_type: 'leave', title: '', description: '' })
  const [submittingReq, setSubmittingReq] = useState(false)
  const [lfForm, setLfForm] = useState({ item_type: 'lost', title: '', description: '', location: '', incident_date: '' })

  const loadTab = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      if (subTab === 'requests') {
        const r = await API.get('/services/requests')
        setRequests(r.data || [])
      } else if (subTab === 'library') {
        const r = await API.get('/services/library', { params: bookSearch ? { search: bookSearch } : {} })
        setBooks(r.data || [])
      } else if (subTab === 'events') {
        const [eRes, cRes] = await Promise.all([API.get('/services/events'), API.get('/services/clubs')])
        setEvents(eRes.data || [])
        setClubs(cRes.data || [])
      } else if (subTab === 'placements') {
        const r = await API.get('/services/placements')
        setDrives(r.data || [])
      } else if (subTab === 'lost_found') {
        const r = await API.get('/services/lost-found')
        setLostItems(r.data || [])
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load services data')
    } finally {
      setLoading(false)
    }
  }, [subTab, bookSearch])

  useEffect(() => {
    loadTab()
  }, [loadTab])

  const submitRequest = async (e) => {
    e.preventDefault()
    if (submittingReq) return
    setError(''); setSuccess('')
    setSubmittingReq(true)
    try {
      await API.post('/services/requests', reqForm)
      setReqForm({ service_type: reqForm.service_type, title: '', description: '' })
      setSuccess('Service request submitted')
      loadTab()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit request')
    } finally {
      setSubmittingReq(false)
    }
  }

  const cancelRequest = async (id) => {
    setError(''); setSuccess('')
    try {
      await API.patch(`/services/requests/${id}/cancel`)
      setSuccess('Request cancelled')
      loadTab()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel')
    }
  }

  const toggleEventReg = async (ev) => {
    setError(''); setSuccess('')
    try {
      if (ev.is_registered) await API.delete(`/services/events/${ev.id}/register`)
      else await API.post(`/services/events/${ev.id}/register`)
      setSuccess(ev.is_registered ? 'Registration cancelled' : 'Registered for event')
      loadTab()
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed')
    }
  }

  const joinClub = async (id) => {
    setError(''); setSuccess('')
    try {
      await API.post(`/services/clubs/${id}/join`)
      setSuccess('Club membership requested')
      loadTab()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to join club')
    }
  }

  const applyDrive = async (id) => {
    setError(''); setSuccess('')
    try {
      await API.post(`/services/placements/${id}/apply`)
      setSuccess('Applied to placement drive')
      loadTab()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to apply')
    }
  }

  const submitLostFound = async (e) => {
    e.preventDefault()
    setError(''); setSuccess('')
    try {
      await API.post('/services/lost-found', lfForm)
      setLfForm({ item_type: 'lost', title: '', description: '', location: '', incident_date: '' })
      setSuccess('Report submitted')
      loadTab()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit report')
    }
  }

  const claimItem = async (id) => {
    setError(''); setSuccess('')
    try {
      await API.patch(`/services/lost-found/${id}/claim`)
      setSuccess('Item claimed')
      loadTab()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to claim item')
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {SUBTABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => { setSubTab(key); setSuccess(''); setError('') }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors ${
              subTab === key
                ? 'bg-[#7B1113] text-white'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm">
          <AlertCircle size={16} /> {error}
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl p-3 text-sm">
          <CheckCircle2 size={16} /> {success}
        </div>
      )}

      {subTab === 'requests' && (
        <div className="space-y-5">
          <form onSubmit={submitRequest} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-3">
            <h3 className="font-bold text-[#142B4A] text-sm">New Service Request</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={reqForm.service_type}
                onChange={e => setReqForm({ ...reqForm, service_type: e.target.value })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]"
              >
                <option value="leave">Leave Application</option>
                <option value="complaint">Complaint / Grievance</option>
                <option value="bonafide">Bonafide / Certificate</option>
                <option value="id_card">ID Card Request</option>
              </select>
              <input
                required
                value={reqForm.title}
                onChange={e => setReqForm({ ...reqForm, title: e.target.value })}
                placeholder="Subject / Title"
                className="sm:col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]"
              />
            </div>
            <textarea
              required
              rows={3}
              value={reqForm.description}
              onChange={e => setReqForm({ ...reqForm, description: e.target.value })}
              placeholder="Provide details..."
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A] resize-none"
            />
            <button type="submit" disabled={submittingReq} className="inline-flex items-center gap-1.5 bg-[#7B1113] hover:bg-[#5f0d0f] text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50">
              <Plus size={15} /> {submittingReq ? 'Submitting...' : 'Submit Request'}
            </button>
          </form>

          <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
            <h3 className="font-bold text-[#142B4A] text-sm mb-3">My Requests</h3>
            {loading ? <p className="text-sm text-gray-400">Loading...</p> : requests.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-6">No service requests submitted</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {requests.map(r => (
                  <div key={r.id} className="py-3 flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-[#142B4A]">{r.title}</span>
                        <span className="px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-700 capitalize">{r.service_type.replace('_', ' ')}</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs capitalize ${STATUS_BADGE[r.status] || 'bg-gray-100'}`}>{r.status}</span>
                      </div>
                      <p className="text-xs text-gray-600 mt-1">{r.description}</p>
                      {r.review_remarks && <p className="text-xs text-[#B5541A] mt-1">Remarks: {r.review_remarks}</p>}
                    </div>
                    {r.status === 'pending' && (
                      <button onClick={() => cancelRequest(r.id)} className="text-xs text-red-600 hover:underline flex-shrink-0">Cancel</button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'library' && (
        <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-4">
          <div className="flex items-center gap-2">
            <input
              value={bookSearch}
              onChange={e => setBookSearch(e.target.value)}
              placeholder="Search books by title, author, ISBN..."
              className="w-full sm:max-w-sm border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]"
            />
          </div>
          {loading ? <p className="text-sm text-gray-400">Loading...</p> : books.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">No books found</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {books.map(b => (
                <div key={b.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#142B4A]">{b.title}</p>
                    <p className="text-xs text-gray-500">{b.author} · {b.category} {b.isbn ? `· ISBN ${b.isbn}` : ''}</p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${b.available_copies > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                    {b.available_copies} / {b.total_copies} available
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'events' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
            <h3 className="font-bold text-[#142B4A] text-sm mb-3">Campus Events</h3>
            {events.length === 0 ? <p className="text-sm text-gray-400 text-center py-6">No active events</p> : (
              <div className="space-y-3">
                {events.map(ev => (
                  <div key={ev.id} className="p-3 rounded-lg border border-gray-100 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#142B4A]">{ev.title}</p>
                      <p className="text-xs text-gray-500">{new Date(ev.event_date).toLocaleString()} {ev.venue ? `· ${ev.venue}` : ''}</p>
                    </div>
                    <button onClick={() => toggleEventReg(ev)}
                      className={`px-3 py-1 rounded-lg text-xs font-medium ${ev.is_registered ? 'bg-gray-100 text-gray-700' : 'bg-[#7B1113] text-white'}`}>
                      {ev.is_registered ? 'Cancel' : 'Register'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
            <h3 className="font-bold text-[#142B4A] text-sm mb-3">Student Clubs</h3>
            {clubs.length === 0 ? <p className="text-sm text-gray-400 text-center py-6">No clubs listed</p> : (
              <div className="space-y-3">
                {clubs.map(c => (
                  <div key={c.id} className="p-3 rounded-lg border border-gray-100 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#142B4A]">{c.name}</p>
                      <p className="text-xs text-gray-500">{c.category}</p>
                    </div>
                    {c.membership_status ? (
                      <span className="px-2.5 py-1 rounded-full text-xs bg-amber-100 text-amber-700 capitalize">{c.membership_status}</span>
                    ) : (
                      <button onClick={() => joinClub(c.id)} className="px-3 py-1 rounded-lg text-xs font-medium bg-[#B5541A] text-white">Join</button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'placements' && (
        <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
          <h3 className="font-bold text-[#142B4A] text-sm mb-3">Placement Drives</h3>
          {drives.length === 0 ? <p className="text-sm text-gray-400 text-center py-6">No active placement drives</p> : (
            <div className="space-y-3">
              {drives.map(d => (
                <div key={d.id} className="p-3.5 rounded-lg border border-gray-100 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#142B4A]">{d.company_name} — {d.role_title}</p>
                    <p className="text-xs text-gray-500">
                      {d.package_lpa ? `${d.package_lpa} · ` : ''}Deadline: {new Date(d.deadline).toLocaleDateString()}
                    </p>
                  </div>
                  {d.application_status ? (
                    <span className="px-2.5 py-1 rounded-full text-xs bg-emerald-100 text-emerald-700 capitalize">{d.application_status}</span>
                  ) : (
                    <button onClick={() => applyDrive(d.id)} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#7B1113] text-white">Apply</button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'lost_found' && (
        <div className="space-y-5">
          <form onSubmit={submitLostFound} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-3">
            <h3 className="font-bold text-[#142B4A] text-sm">Report Lost or Found Item</h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <select value={lfForm.item_type} onChange={e => setLfForm({ ...lfForm, item_type: e.target.value })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm">
                <option value="lost">Lost</option>
                <option value="found">Found</option>
              </select>
              <input required value={lfForm.title} onChange={e => setLfForm({ ...lfForm, title: e.target.value })} placeholder="Item name"
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm" />
              <input value={lfForm.location} onChange={e => setLfForm({ ...lfForm, location: e.target.value })} placeholder="Location"
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm" />
              <input required type="date" value={lfForm.incident_date} onChange={e => setLfForm({ ...lfForm, incident_date: e.target.value })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm" />
            </div>
            <textarea required rows={2} value={lfForm.description} onChange={e => setLfForm({ ...lfForm, description: e.target.value })} placeholder="Description..."
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm resize-none" />
            <button type="submit" className="bg-[#7B1113] text-white px-4 py-2 rounded-lg text-sm font-medium">Submit Report</button>
          </form>

          <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
            <h3 className="font-bold text-[#142B4A] text-sm mb-3">Recent Reports</h3>
            {lostItems.length === 0 ? <p className="text-sm text-gray-400 text-center py-6">No reports</p> : (
              <div className="divide-y divide-gray-100">
                {lostItems.map(item => (
                  <div key={item.id} className="py-3 flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-[#142B4A]">{item.title}</span>
                        <span className="px-2 py-0.5 rounded-full text-xs bg-gray-100 capitalize">{item.item_type}</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs capitalize ${STATUS_BADGE[item.status] || 'bg-gray-100'}`}>{item.status}</span>
                      </div>
                      <p className="text-xs text-gray-600 mt-1">{item.description}</p>
                    </div>
                    {item.status === 'open' && (
                      <button onClick={() => claimItem(item.id)} className="px-3 py-1 rounded-lg text-xs font-medium bg-[#B5541A] text-white">Claim</button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
