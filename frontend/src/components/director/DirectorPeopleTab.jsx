import { useState, useEffect, useCallback } from 'react'
import API from '../../services/api'
import { Search, AlertCircle } from 'lucide-react'

export default function DirectorPeopleTab({ departments, mode }) {
  const [rows, setRows] = useState([])
  const [deptId, setDeptId] = useState('')
  const [semester, setSemester] = useState('')
  const [riskFilter, setRiskFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = {}
      if (deptId) params.department_id = deptId
      if (mode === 'students' && semester) params.semester = semester
      const res = await API.get(mode === 'faculty' ? '/director/faculty' : '/director/students', { params })
      setRows(mode === 'faculty' ? res.data?.faculty || [] : res.data?.students || [])
    } catch (err) {
      setError(err.response?.data?.message || `Failed to load ${mode}`)
    } finally {
      setLoading(false)
    }
  }, [deptId, semester, mode])

  useEffect(() => {
    load()
  }, [load])

  const filtered = rows.filter((r) => {
    if (mode === 'students') {
      if (riskFilter === 'below_75' && !r.below_75) return false
      if (riskFilter === 'at_risk' && !r.at_risk) return false
    }
    if (search.trim()) {
      const q = search.toLowerCase()
      return (
        (r.name || '').toLowerCase().includes(q) ||
        (r.roll_number || '').toLowerCase().includes(q) ||
        (r.employee_id || '').toLowerCase().includes(q)
      )
    }
    return true
  })

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#142B4A]">
            {mode === 'faculty' ? `Institution Faculty (${filtered.length})` : `Institution Students (${filtered.length})`}
          </h1>
          <p className="text-sm text-gray-500">
            {mode === 'faculty' ? 'Faculty directory, workload, and attendance activity.' : 'Enrollment, attendance, published marks, and risk monitoring.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Filter department" value={deptId} onChange={(e) => setDeptId(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-xs bg-white">
            <option value="">All Departments</option>
            {(departments || []).map((d) => <option key={d.id} value={d.id}>{d.code}</option>)}
          </select>
          {mode === 'students' && (
            <>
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
            </>
          )}
          <div className="relative w-full sm:w-48">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder={mode === 'faculty' ? 'Search name or ID...' : 'Search name or roll...'}
              className="w-full pl-8 pr-3 py-2 text-xs border border-gray-200 rounded-lg bg-white" />
          </div>
        </div>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm flex items-center gap-2"><AlertCircle size={16} />{error}</div>}
      {loading ? (
        <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">Loading {mode}...</div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F5F7FA] border-b border-gray-200 text-xs text-gray-500 uppercase">
              {mode === 'faculty' ? (
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Dept</th>
                  <th className="px-4 py-3">Designation</th>
                  <th className="px-4 py-3">Subjects</th>
                  <th className="px-4 py-3">Slots/Wk</th>
                  <th className="px-4 py-3">Classes Marked</th>
                </tr>
              ) : (
                <tr>
                  <th className="px-4 py-3">Roll No</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Dept / Sem</th>
                  <th className="px-4 py-3">Attendance</th>
                  <th className="px-4 py-3">Published Exams</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              )}
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((r) => mode === 'faculty' ? (
                <tr key={r.id} className="hover:bg-[#F5F7FA]">
                  <td className="px-4 py-3 font-medium text-[#142B4A]">{r.employee_id}</td>
                  <td className="px-4 py-3"><div className="font-medium text-gray-900">{r.name}</div><div className="text-xs text-gray-400">{r.email}</div></td>
                  <td className="px-4 py-3 text-xs font-semibold text-gray-700">{r.dept_code}</td>
                  <td className="px-4 py-3 text-xs text-gray-600">{r.designation}</td>
                  <td className="px-4 py-3 text-xs text-gray-700">{r.subject_count}</td>
                  <td className="px-4 py-3 text-xs text-gray-700">{r.weekly_slots}</td>
                  <td className="px-4 py-3 text-xs text-gray-700">{r.classes_marked}</td>
                </tr>
              ) : (
                <tr key={r.id} className="hover:bg-[#F5F7FA]">
                  <td className="px-4 py-3 font-medium text-[#142B4A]">{r.roll_number}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{r.name}</td>
                  <td className="px-4 py-3 text-xs text-gray-600">{r.dept_code} · Sem {r.semester} ({r.section}{r.batch ? `-${r.batch}` : ''})</td>
                  <td className="px-4 py-3 text-xs">
                    {r.attendance_pct !== null ? (
                      <span className={`px-2 py-0.5 rounded-full font-medium ${r.attendance_pct >= 75 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {r.attendance_pct}% ({r.present_classes}/{r.total_classes})
                      </span>
                    ) : <span className="text-gray-400">No records</span>}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-700">{r.published_exams_count > 0 ? `${r.published_avg_pct}% (${r.published_exams_count})` : 'No published'}</td>
                  <td className="px-4 py-3">
                    {r.at_risk ? <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-red-100 text-red-700">At Risk</span> : <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-green-100 text-green-700">Normal</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <p className="text-center text-gray-400 py-10 text-sm">No records found.</p>}
        </div>
      )}
    </div>
  )
}
