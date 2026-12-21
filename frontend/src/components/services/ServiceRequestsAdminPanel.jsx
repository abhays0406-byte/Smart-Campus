import { useState, useEffect, useCallback } from 'react'
import API from '../../services/api'
import { CheckCircle2, XCircle, AlertCircle } from 'lucide-react'

export default function ServiceRequestsAdminPanel() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [error, setError] = useState('')
  const [remarksMap, setRemarksMap] = useState({})

  const fetchRequests = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = {}
      if (statusFilter) params.status = statusFilter
      if (typeFilter) params.service_type = typeFilter
      const res = await API.get('/services/requests', { params })
      setRequests(res.data || [])
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load service requests')
    } finally {
      setLoading(false)
    }
  }, [statusFilter, typeFilter])

  useEffect(() => {
    fetchRequests()
  }, [fetchRequests])

  const handleReview = async (id, status) => {
    setError('')
    try {
      await API.patch(`/services/requests/${id}/review`, {
        status,
        review_remarks: remarksMap[id] || '',
      })
      fetchRequests()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to review request')
    }
  }

  return (
    <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h3 className="font-bold text-[#7B1113] text-base">Student Service Requests</h3>
        <div className="flex flex-wrap gap-2">
          <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm">
            <option value="">All Types</option>
            <option value="leave">Leave</option>
            <option value="complaint">Complaint</option>
            <option value="bonafide">Bonafide</option>
            <option value="id_card">ID Card</option>
          </select>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm">
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-sm">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {loading ? <p className="text-sm text-gray-400">Loading...</p> : requests.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-6">No service requests found</p>
      ) : (
        <div className="divide-y divide-gray-100">
          {requests.map(r => (
            <div key={r.id} className="py-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-sm text-[#142B4A]">{r.title}</span>
                  <span className="ml-2 text-xs text-gray-500">by {r.student_name} ({r.roll_number || 'N/A'})</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-xs bg-gray-100 capitalize">{r.service_type} · {r.status}</span>
              </div>
              <p className="text-xs text-gray-600">{r.description}</p>
              {['pending', 'in_review'].includes(r.status) && (
                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <input
                    value={remarksMap[r.id] || ''}
                    onChange={e => setRemarksMap({ ...remarksMap, [r.id]: e.target.value })}
                    placeholder="Review remarks (optional)"
                    className="flex-1 border border-gray-200 rounded-lg px-3 py-1.5 text-xs"
                  />
                  <div className="flex gap-2">
                    <button onClick={() => handleReview(r.id, r.service_type === 'complaint' ? 'resolved' : 'approved')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium">
                      <CheckCircle2 size={13} /> {r.service_type === 'complaint' ? 'Resolve' : 'Approve'}
                    </button>
                    <button onClick={() => handleReview(r.id, 'rejected')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-medium">
                      <XCircle size={13} /> Reject
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
