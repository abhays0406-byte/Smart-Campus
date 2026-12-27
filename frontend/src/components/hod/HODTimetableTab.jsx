import { useState, useEffect } from 'react'
import API from '../../services/api'
import { AlertTriangle, Clock } from 'lucide-react'

export default function HODTimetableTab() {
  const [entries, setEntries] = useState([])
  const [workloadData, setWorkloadData] = useState({ workload: [], conflicts: [] })
  const [ttFilter, setTtFilter] = useState({ semester: '', section: '', day: '', class_type: '' })

  useEffect(() => {
    const params = {}
    if (ttFilter.semester) params.semester = ttFilter.semester
    if (ttFilter.section) params.section = ttFilter.section
    if (ttFilter.day) params.day = ttFilter.day
    if (ttFilter.class_type) params.class_type = ttFilter.class_type
    API.get('/timetable/hod', { params }).then((r) => setEntries(r.data.entries || [])).catch(() => {})
  }, [ttFilter])

  useEffect(() => {
    API.get('/hod/timetable/workload').then((r) => setWorkloadData(r.data || { workload: [], conflicts: [] })).catch(() => {})
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#142B4A]">Department Timetable &amp; Workload</h1>
        <p className="text-sm text-gray-500">Semester/section schedule, B1/B2 batches, faculty workload, and conflict detection.</p>
      </div>

      {workloadData.conflicts?.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 space-y-1.5">
          <h2 className="text-sm font-semibold text-red-800 flex items-center gap-1.5">
            <AlertTriangle size={15} /> Timetable Conflicts Detected ({workloadData.conflicts.length})
          </h2>
          {workloadData.conflicts.map((c, idx) => (
            <p key={idx} className="text-xs text-red-700">
              • {c.teacher_name} on {c.day}: {c.a_subject} ({String(c.a_start).slice(0, 5)}–{String(c.a_end).slice(0, 5)}) overlaps {c.b_subject} ({String(c.b_start).slice(0, 5)}–{String(c.b_end).slice(0, 5)})
            </p>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4 flex flex-wrap gap-3">
        <select value={ttFilter.semester} onChange={(e) => setTtFilter((f) => ({ ...f, semester: e.target.value }))}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm">
          <option value="">All Semesters</option>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={s}>Sem {s}</option>)}
        </select>
        <select value={ttFilter.section} onChange={(e) => setTtFilter((f) => ({ ...f, section: e.target.value }))}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm">
          <option value="">All Sections</option>
          {['A', 'A-B1', 'A-B2', 'B', 'B-B1', 'B-B2'].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={ttFilter.day} onChange={(e) => setTtFilter((f) => ({ ...f, day: e.target.value }))}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm">
          <option value="">All Days</option>
          {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <select value={ttFilter.class_type} onChange={(e) => setTtFilter((f) => ({ ...f, class_type: e.target.value }))}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm">
          <option value="">All Types</option>
          <option value="theory">Theory</option>
          <option value="practical">Practical</option>
        </select>
      </div>

      {/* Timetable Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#F5F7FA] border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 text-gray-500 font-medium">Day</th>
              <th className="text-left px-4 py-3 text-gray-500 font-medium">Time</th>
              <th className="text-left px-4 py-3 text-gray-500 font-medium">Subject</th>
              <th className="text-left px-4 py-3 text-gray-500 font-medium">Cohort</th>
              <th className="text-left px-4 py-3 text-gray-500 font-medium">Type</th>
              <th className="text-left px-4 py-3 text-gray-500 font-medium">Faculty</th>
              <th className="text-left px-4 py-3 text-gray-500 font-medium">Room</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {entries.map((e) => (
              <tr key={e.id} className="hover:bg-[#F5F7FA]">
                <td className="px-4 py-3 font-medium text-[#142B4A]">{e.day}</td>
                <td className="px-4 py-3 text-[#14B8A6] font-medium whitespace-nowrap">{e.start_time?.slice(0, 5)} – {e.end_time?.slice(0, 5)}</td>
                <td className="px-4 py-3 font-medium text-[#142B4A]">{e.subject}</td>
                <td className="px-4 py-3 text-gray-600">Sem {e.semester} • {e.section}</td>
                <td className="px-4 py-3 capitalize">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${e.class_type === 'practical' ? 'bg-purple-100 text-purple-800' : 'bg-[#142B4A]/10 text-[#142B4A]'}`}>
                    {e.class_type}{e.batch ? ` (${e.batch})` : ''}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-600">{e.teacher_name || '—'}</td>
                <td className="px-4 py-3 text-gray-600">{e.room || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {entries.length === 0 && <p className="text-center text-gray-400 py-10">No timetable entries found</p>}
      </div>

      {/* Faculty Workload */}
      <div className="bg-white rounded-xl shadow-sm p-5">
        <h2 className="font-semibold text-[#142B4A] text-sm mb-3 flex items-center gap-1.5">
          <Clock size={15} className="text-[#14B8A6]" /> Faculty Weekly Workload
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {(workloadData.workload || []).map((w) => (
            <div key={w.teacher_id} className="border border-gray-100 rounded-lg p-3 flex items-center justify-between">
              <div>
                <p className="font-medium text-sm text-[#142B4A]">{w.teacher_name}</p>
                <p className="text-xs text-gray-500">{w.employee_id} · {w.subjects_count} subject(s)</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-[#14B8A6]">{w.total_slots} slots</p>
                <p className="text-[11px] text-gray-400">{Number(w.weekly_hours || 0).toFixed(1)} hrs/wk</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
