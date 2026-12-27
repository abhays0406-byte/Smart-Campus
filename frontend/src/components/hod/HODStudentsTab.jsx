import { useState, useEffect } from 'react'
import API from '../../services/api'
import { Search, AlertCircle } from 'lucide-react'

export default function HODStudentsTab() {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [semFilter, setSemFilter] = useState('all')
  const [riskFilter, setRiskFilter] = useState('all')
  const [search, setSearch] = useState('')

  useEffect(() => {
    API.get('/hod/students')
      .then((res) => setStudents(res.data?.students || []))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load department students'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">Loading students...</div>
  if (error) return <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm flex items-center gap-2"><AlertCircle size={16} />{error}</div>

  const filtered = students.filter((s) => {
    if (semFilter !== 'all' && String(s.semester) !== semFilter) return false
    if (riskFilter === 'below_75' && !s.below_75) return false
    if (riskFilter === 'academic_risk' && !s.academic_risk) return false
    if (search.trim()) {
      const q = search.toLowerCase()
      return (
        (s.name || '').toLowerCase().includes(q) ||
        (s.roll_number || '').toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q)
      )
    }
    return true
  })

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#142B4A]">Department Students ({filtered.length})</h1>
          <p className="text-sm text-gray-500">Attendance, assignment submissions, published exam averages, and academic risk.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Filter by semester"
            value={semFilter}
            onChange={(e) => setSemFilter(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-xs bg-white"
          >
            <option value="all">All Semesters</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={String(s)}>Sem {s}</option>)}
          </select>
          <select
            aria-label="Filter by risk"
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-xs bg-white"
          >
            <option value="all">All Students</option>
            <option value="below_75">Below 75% Attendance</option>
            <option value="academic_risk">Academic Risk</option>
          </select>
          <div className="relative w-full sm:w-52">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or roll..."
              className="w-full pl-8 pr-3 py-2 text-xs border border-gray-200 rounded-lg bg-white"
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F5F7FA] border-b border-gray-200 text-xs text-gray-500 uppercase">
            <tr>
              <th className="px-4 py-3">Roll No</th>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">Sem / Sec</th>
              <th className="px-4 py-3">Attendance</th>
              <th className="px-4 py-3">Submissions</th>
              <th className="px-4 py-3">Published Exams</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map((s) => (
              <tr key={s.id} className="hover:bg-[#F5F7FA]">
                <td className="px-4 py-3 font-medium text-[#142B4A]">{s.roll_number}</td>
                <td className="px-4 py-3">
                  <div className="font-medium text-gray-900">{s.name}</div>
                  <div className="text-xs text-gray-400">{s.email}</div>
                </td>
                <td className="px-4 py-3 text-xs text-gray-600">
                  Sem {s.semester} · {s.section}{s.batch ? ` (${s.batch})` : ''}
                </td>
                <td className="px-4 py-3 text-xs">
                  {s.attendance_pct !== null ? (
                    <span className={`px-2 py-0.5 rounded-full font-medium ${s.attendance_pct >= 75 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {s.attendance_pct}% ({s.present_classes}/{s.total_classes})
                    </span>
                  ) : (
                    <span className="text-gray-400">No records</span>
                  )}
                </td>
                <td className="px-4 py-3 text-xs text-gray-700">{s.submitted_assignments}</td>
                <td className="px-4 py-3 text-xs text-gray-700">
                  {s.published_exams_count > 0 ? `${s.published_avg_pct}% (${s.published_exams_count})` : 'No published'}
                </td>
                <td className="px-4 py-3">
                  {s.academic_risk ? (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-red-100 text-red-700">At Risk</span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-green-100 text-green-700">Normal</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <p className="text-center text-gray-400 py-10 text-sm">No students match the current filters.</p>}
      </div>
    </div>
  )
}
