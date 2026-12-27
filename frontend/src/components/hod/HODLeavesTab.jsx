import { useState, useEffect, useCallback } from 'react'
import API from '../../services/api'
import ServiceRequestsAdminPanel from '../services/ServiceRequestsAdminPanel'
import { CheckCircle, XCircle, AlertCircle } from 'lucide-react'

export default function HODLeavesTab() {
  const [view, setView] = useState('faculty')
  const [leaves, setLeaves] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [banner, setBanner] = useState('')
  const [remarksMap, setRemarksMap] = useState({})
  const [actingId, setActingId] = useState(null)

  const loadLeaves = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = statusFilter ? { status: statusFilter } : {}
      const res = await API.get('/hod/leaves', { params })
      setLeaves(res.data?.leaves || [])
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load faculty leave requests')
    } finally {
      setLoading(false)
    }
  }, [statusFilter])

  useEffect(() => {
    if (view === 'faculty') loadLeaves()
  }, [view, loadLeaves])

  const handleAction = async (id, status) => {
    setActingId(id)
    setError('')
    setBanner('')
    try {
      await API.patch(`/hod/leaves/${id}`, {
        status,
        review_remarks: remarksMap[id] || '',
      })
      setBanner(`Leave request ${status}.`)
      await loadLeaves()
    } catch (err) {
      setError(err.response?.data?.message || `Failed to ${status} leave request`)
    } finally {
      setActingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#142B4A]">Leave &amp; Approval Management</h1>
          <p className="text-sm text-gray-500">Review department faculty leave requests and student service requests.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setView('faculty')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${view === 'faculty' ? 'bg-[#142B4A] text-white' : 'bg-white text-gray-600 border border-gray-200'}`}
          >
            Faculty Leaves
          </button>
          <button
            type="button"
            onClick={() => setView('student_services')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${view === 'student_services' ? 'bg-[#142B4A] text-white' : 'bg-white text-gray-600 border border-gray-200'}`}
          >
            Student Service Requests
          </button>
        </div>
      </div>

      {view === 'student_services' ? (
        <ServiceRequestsAdminPanel />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <select
              aria-label="Filter leave status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-gray-200 rounded-lg px-3 py-2 text-xs bg-white"
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3.5 text-sm flex items-center gap-2"><AlertCircle size={16} />{error}</div>}
          {banner && <div className="bg-green-50 border border-green-200 text-green-700 rounded-xl p-3.5 text-sm flex items-center gap-2"><CheckCircle size={16} />{banner}</div>}

          {loading ? (
            <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">Loading leave requests...</div>
          ) : leaves.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-400 text-sm">No faculty leave requests found.</div>
          ) : (
            <div className="space-y-3">
              {leaves.map((l) => (
                <div key={l.id} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-[#142B4A]">{l.teacher_name}</h3>
                        <span className="text-xs px-2 py-0.5 rounded bg-gray-100 text-gray-600">{l.employee_id}</span>
                        <span className="text-xs px-2 py-0.5 rounded bg-[#14B8A6]/10 text-[#0F766E] capitalize">{l.leave_type}</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {String(l.from_date).slice(0, 10)} to {String(l.to_date).slice(0, 10)}
                      </p>
                    </div>
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize self-start ${
                      l.status === 'approved' ? 'bg-green-100 text-green-700' : l.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                      {l.status}
                    </span>
                  </div>

                  <p className="text-sm text-gray-700">{l.reason}</p>

                  {l.status === 'pending' ? (
                    <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-gray-100">
                      <input
                        type="text"
                        placeholder="Optional review remarks..."
                        value={remarksMap[l.id] || ''}
                        onChange={(e) => setRemarksMap((m) => ({ ...m, [l.id]: e.target.value }))}
                        className="flex-1 px-3 py-1.5 text-xs border border-gray-200 rounded-lg"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={actingId === l.id}
                          onClick={() => handleAction(l.id, 'approved')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white text-xs font-medium rounded-lg hover:bg-green-700 disabled:opacity-50"
                        >
                          <CheckCircle size={13} /> Approve
                        </button>
                        <button
                          type="button"
                          disabled={actingId === l.id}
                          onClick={() => handleAction(l.id, 'rejected')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-600 text-white text-xs font-medium rounded-lg hover:bg-red-700 disabled:opacity-50"
                        >
                          <XCircle size={13} /> Reject
                        </button>
                      </div>
                    </div>
                  ) : (
                    l.review_remarks && <p className="text-xs text-gray-500 border-t border-gray-100 pt-2">Remarks: {l.review_remarks}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
