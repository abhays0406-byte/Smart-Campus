import { useState, useEffect } from 'react'
import API from '../../services/api'
import { FileCheck, History } from 'lucide-react'

export default function SuperAdminApprovalsTab() {
  const [leaves, setLeaves] = useState([])
  const [auditLogs, setAuditLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const res = await API.get('/super-admin/approvals')
        setLeaves(res.data.leaves || [])
        setAuditLogs(res.data.audit_logs || [])
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load approvals and audit logs')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const filteredLeaves = leaves.filter((l) => !statusFilter || l.status === statusFilter)

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#142B4A]">Approvals & Governance Audit</h1>
        <p className="text-sm text-gray-500">Faculty leave oversight and immutable Super Admin action trail</p>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}

      {loading ? (
        <div className="bg-white rounded-xl shadow-sm p-8 text-center text-xs text-gray-500">Loading approvals & logs...</div>
      ) : (
        <>
          <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#142B4A] flex items-center gap-1.5">
                <FileCheck size={15} className="text-[#7B1113]" /> Faculty Leave Requests
              </h2>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 text-xs border rounded-lg bg-white w-full sm:w-44"
              >
                <option value="">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-gray-50 text-gray-600 uppercase">
                  <tr>
                    <th className="py-2 px-3">Teacher</th>
                    <th className="py-2 px-3">Dept</th>
                    <th className="py-2 px-3">Type</th>
                    <th className="py-2 px-3">Dates</th>
                    <th className="py-2 px-3">Status</th>
                    <th className="py-2 px-3">Reviewer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredLeaves.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2 px-3 font-medium">{l.teacher_name}</td>
                      <td className="py-2 px-3 text-[#7B1113] font-semibold">{l.dept_code}</td>
                      <td className="py-2 px-3">{l.leave_type}</td>
                      <td className="py-2 px-3">
                        {l.from_date ? new Date(l.from_date).toLocaleDateString() : '-'} to {l.to_date ? new Date(l.to_date).toLocaleDateString() : '-'}
                      </td>
                      <td className="py-2 px-3">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          l.status === 'approved' ? 'bg-emerald-50 text-emerald-700' :
                          l.status === 'rejected' ? 'bg-red-50 text-red-700' :
                          'bg-amber-50 text-amber-700'
                        }`}>
                          {l.status}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-gray-500">{l.reviewer_name || '-'}</td>
                    </tr>
                  ))}
                  {filteredLeaves.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-gray-400">No leave requests found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-3">
            <h2 className="text-sm font-semibold text-[#142B4A] flex items-center gap-1.5">
              <History size={15} className="text-[#142B4A]" /> Super Admin Audit Trail
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-gray-50 text-gray-600 uppercase">
                  <tr>
                    <th className="py-2 px-3">Action</th>
                    <th className="py-2 px-3">Target</th>
                    <th className="py-2 px-3">Actor</th>
                    <th className="py-2 px-3">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {auditLogs.map((a) => (
                    <tr key={a.id}>
                      <td className="py-2 px-3 font-medium text-gray-800">{a.action}</td>
                      <td className="py-2 px-3 text-gray-600">{a.target_type} #{a.target_id ?? '-'}</td>
                      <td className="py-2 px-3">{a.actor_name}</td>
                      <td className="py-2 px-3 text-gray-500">{a.created_at ? new Date(a.created_at).toLocaleString() : '-'}</td>
                    </tr>
                  ))}
                  {auditLogs.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-gray-400">No audit entries yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
