import { useState, useEffect, useCallback } from 'react'
import API from '../../services/api'
import { CheckCircle, XCircle, AlertCircle } from 'lucide-react'

export default function DirectorApprovalsTab() {
  const [data, setData] = useState({ leaves: [], audit_history: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [banner, setBanner] = useState('')
  const [remarksMap, setRemarksMap] = useState({})
  const [actingId, setActingId] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await API.get('/director/approvals')
      setData(res.data || { leaves: [], audit_history: [] })
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load approvals')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleAction = async (id, status) => {
    setActingId(id)
    setError('')
    setBanner('')
    try {
      await API.patch(`/director/approvals/leaves/${id}`, { status, review_remarks: remarksMap[id] || '' })
      setBanner(`Leave request ${status}.`)
      await load()
    } catch (err) {
      setError(err.response?.data?.message || `Failed to ${status} leave request`)
    } finally {
      setActingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#142B4A]">Leaves, Approvals &amp; Governance</h1>
        <p className="text-sm text-gray-500">Institutional faculty leave oversight and Dean/HOD/Director audit history.</p>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3.5 text-sm flex items-center gap-2"><AlertCircle size={16} />{error}</div>}
      {banner && <div className="bg-green-50 border border-green-200 text-green-700 rounded-xl p-3.5 text-sm flex items-center gap-2"><CheckCircle size={16} />{banner}</div>}

      {loading ? (
        <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">Loading approvals...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-xl shadow-sm p-5 space-y-3">
            <h2 className="font-semibold text-[#142B4A] text-sm">Faculty Leave Requests ({data.leaves?.length || 0})</h2>
            {(!data.leaves || data.leaves.length === 0) ? (
              <p className="text-gray-400 text-sm py-6 text-center">No faculty leave requests found.</p>
            ) : (
              data.leaves.map((l) => (
                <div key={l.id} className="border border-gray-100 rounded-lg p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#142B4A]/10 text-[#142B4A] mr-2">{l.dept_code}</span>
                      <span className="font-medium text-sm text-gray-900">{l.teacher_name}</span>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${
                      l.status === 'approved' ? 'bg-green-100 text-green-700' : l.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                    }`}>{l.status}</span>
                  </div>
                  <p className="text-xs text-gray-500">{String(l.from_date).slice(0, 10)} to {String(l.to_date).slice(0, 10)} · {l.leave_type}</p>
                  <p className="text-xs text-gray-700">{l.reason}</p>
                  {l.status === 'pending' && (
                    <div className="flex gap-2 pt-1">
                      <input type="text" placeholder="Remarks..." value={remarksMap[l.id] || ''}
                        onChange={(e) => setRemarksMap((m) => ({ ...m, [l.id]: e.target.value }))}
                        className="flex-1 px-2.5 py-1 text-xs border border-gray-200 rounded" />
                      <button type="button" disabled={actingId === l.id} onClick={() => handleAction(l.id, 'approved')}
                        className="px-2.5 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700 flex items-center gap-1"><CheckCircle size={12} /> Approve</button>
                      <button type="button" disabled={actingId === l.id} onClick={() => handleAction(l.id, 'rejected')}
                        className="px-2.5 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700 flex items-center gap-1"><XCircle size={12} /> Reject</button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="bg-white rounded-xl shadow-sm p-5 space-y-3">
            <h2 className="font-semibold text-[#142B4A] text-sm">Governance Audit Log ({data.audit_history?.length || 0})</h2>
            {(!data.audit_history || data.audit_history.length === 0) ? (
              <p className="text-gray-400 text-sm py-6 text-center">No audit actions recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {data.audit_history.map((a, i) => (
                  <div key={i} className="text-xs border-b border-gray-100 pb-2 flex items-center justify-between gap-2">
                    <div>
                      <span className="uppercase font-semibold px-1.5 py-0.5 rounded bg-gray-100 text-gray-700 mr-1.5">{a.actor_role}</span>
                      <span className="font-medium text-gray-900">{a.actor_name}</span> — {a.action} ({a.target_type} #{a.target_id})
                    </div>
                    <span className="text-gray-400 whitespace-nowrap">{new Date(a.created_at).toLocaleDateString()}</span>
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
