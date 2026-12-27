import { useState, useEffect, useCallback } from 'react'
import API from '../../services/api'
import { AlertTriangle, AlertCircle } from 'lucide-react'

export default function DeanTimetableTab({ departments }) {
  const [data, setData] = useState(null)
  const [deptId, setDeptId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadTimetable = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = deptId ? { department_id: deptId } : {}
      const res = await API.get('/dean/timetable', { params })
      setData(res.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load timetable')
    } finally {
      setLoading(false)
    }
  }, [deptId])

  useEffect(() => {
    loadTimetable()
  }, [loadTimetable])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#7B1113]">Timetable &amp; Workload</h1>
          <p className="text-sm text-gray-500">Department schedules, faculty workload comparison, and conflict monitoring.</p>
        </div>
        <select aria-label="Filter department" value={deptId} onChange={(e) => setDeptId(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-xs bg-white w-full sm:w-56">
          <option value="">All Authorized Departments</option>
          {(departments || []).map((d) => <option key={d.id} value={d.id}>{d.code} — {d.name}</option>)}
        </select>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm flex items-center gap-2"><AlertCircle size={16} />{error}</div>}
      {loading ? (
        <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">Loading timetable...</div>
      ) : data && (
        <>
          {data.conflicts?.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 space-y-1">
              <h2 className="text-sm font-semibold text-red-800 flex items-center gap-1.5">
                <AlertTriangle size={15} /> Timetable Conflicts ({data.conflicts.length})
              </h2>
              {data.conflicts.map((c, idx) => (
                <p key={idx} className="text-xs text-red-700">
                  • [{c.dept_code}] {c.teacher_name} on {c.day}: {c.a_subject} overlaps {c.b_subject}
                </p>
              ))}
            </div>
          )}

          <div className="bg-white rounded-xl shadow-sm p-5">
            <h2 className="font-semibold text-[#7B1113] text-sm mb-3">Faculty Workload Comparison</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {(data.workload || []).slice(0, 12).map((w) => (
                <div key={w.teacher_id} className="border border-gray-100 rounded-lg p-3 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm text-gray-900">{w.teacher_name}</p>
                    <p className="text-xs text-gray-500">{w.dept_code}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-[#7B1113]">{w.total_slots} slots</p>
                    <p className="text-[11px] text-gray-400">{Number(w.weekly_hours || 0).toFixed(1)} hrs/wk</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
            <div className="px-5 py-3.5 border-b border-gray-100">
              <h2 className="font-semibold text-[#7B1113] text-sm">Schedule Overview ({data.entries?.length || 0})</h2>
            </div>
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F5F7FA] text-xs text-gray-500 uppercase">
                <tr>
                  <th className="px-4 py-2.5">Dept</th>
                  <th className="px-4 py-2.5">Day</th>
                  <th className="px-4 py-2.5">Time</th>
                  <th className="px-4 py-2.5">Subject</th>
                  <th className="px-4 py-2.5">Cohort</th>
                  <th className="px-4 py-2.5">Faculty</th>
                  <th className="px-4 py-2.5">Room</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(data.entries || []).slice(0, 50).map((e) => (
                  <tr key={e.id} className="hover:bg-[#F5F7FA]">
                    <td className="px-4 py-2.5 font-medium text-[#7B1113]">{e.dept_code}</td>
                    <td className="px-4 py-2.5 text-gray-700">{e.day}</td>
                    <td className="px-4 py-2.5 text-[#B5541A] whitespace-nowrap">{e.start_time?.slice(0, 5)}–{e.end_time?.slice(0, 5)}</td>
                    <td className="px-4 py-2.5 font-medium text-gray-900">{e.subject}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-600">Sem {e.semester} · {e.section}</td>
                    <td className="px-4 py-2.5 text-gray-600">{e.teacher_name || '—'}</td>
                    <td className="px-4 py-2.5 text-gray-600">{e.room || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {(!data.entries || data.entries.length === 0) && <p className="text-center text-gray-400 py-8 text-sm">No timetable entries found.</p>}
          </div>
        </>
      )}
    </div>
  )
}
