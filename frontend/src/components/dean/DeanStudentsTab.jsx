import { useState, useEffect, useCallback } from 'react'
import API from '../../services/api'
import { Search, AlertCircle } from 'lucide-react'

export default function DeanStudentsTab({ departments }) {
  const [students, setStudents] = useState([])
  const [deptId, setDeptId] = useState('')
  const [semester, setSemester] = useState('')
  const [riskFilter, setRiskFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadStudents = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = {}
      if (deptId) params.department_id = deptId
      if (semester) params.semester = semester
      const res = await API.get('/dean/students', { params })
      setStudents(res.data?.students || [])
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load students')
    } finally {
      setLoading(false)
    }
  }, [deptId, semester])

  useEffect(() => {
    loadStudents()
  }, [loadStudents])

  const filtered = students.filter((s) => {
    if (riskFilter === 'below_75' && !s.below_75) return false
    if (riskFilter === 'at_risk' && !s.at_risk) return false
    if (search.trim()) {
      const q = search.toLowerCase()
      return (s.name || '').toLowerCase().includes(q) || (s.roll_number || '').toLowerCase().includes(q)
    }
    return true
  })

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#7B1113]">Students ({filtered.length})</h1>
          <p className="text-sm text-gray-500">Attendance shortage tracking, published performance, and at-risk identification.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Filter department" value={deptId} onChange={(e) => setDeptId(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-xs bg-white">
            <option value="">All Departments</option>
            {(departments || []).map((d) => <option key={d.id} value={d.id}>{d.code}</option>)}
          </select>
          <select aria-label="Filter semester" value={semester} onChange={(e) => setSemester(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-xs bg-white">
            <option value="">All Semesters</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={s}>Sem {s}</option>)}
          </select>
          <select aria-label="Filter risk" value={riskFilter} onChange={(e) => setRiskFilter(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-xs bg-white">
            <option value="all">All Students</option>
            <option value="below_75">Below 75% Attendance</option>
            <option value="at_risk">At Risk</option>
          </select>
          <div className="relative w-full sm:w-48">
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

      {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm flex items-center gap-2"><AlertCircle size={16} />{error}</div>}
      {loading ? (
        <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">Loading students...</div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F5F7FA] border-b border-gray-200 text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-4 py-3">Roll No</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Dept / Sem</th>
                <th className="px-4 py-3">Attendance</th>
                <th className="px-4 py-3">Published Exams</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-[#F5F7FA]">
                  <td className="px-4 py-3 font-medium text-[#7B1113]">{s.roll_number}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{s.name}</td>
                  <td className="px-4 py-3 text-xs text-gray-600">
                    {s.dept_code} · Sem {s.semester} ({s.section}{s.batch ? `-${s.batch}` : ''})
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
                  <td className="px-4 py-3 text-xs text-gray-700">
                    {s.published_exams_count > 0 ? `${s.published_avg_pct}% (${s.published_exams_count})` : 'No published'}
                  </td>
                  <td className="px-4 py-3">
                    {s.at_risk ? (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-red-100 text-red-700">At Risk</span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-green-100 text-green-700">Normal</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <p className="text-center text-gray-400 py-10 text-sm">No students match the selected filters.</p>}
        </div>
      )}
    </div>
  )
}
