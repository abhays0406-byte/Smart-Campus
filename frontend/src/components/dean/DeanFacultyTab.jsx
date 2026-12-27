import { useState, useEffect, useCallback } from 'react'
import API from '../../services/api'
import { Search, AlertCircle } from 'lucide-react'

export default function DeanFacultyTab({ departments }) {
  const [faculty, setFaculty] = useState([])
  const [deptId, setDeptId] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadFaculty = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = deptId ? { department_id: deptId } : {}
      const res = await API.get('/dean/faculty', { params })
      setFaculty(res.data?.faculty || [])
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load faculty')
    } finally {
      setLoading(false)
    }
  }, [deptId])

  useEffect(() => {
    loadFaculty()
  }, [loadFaculty])

  const filtered = faculty.filter((f) => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      (f.name || '').toLowerCase().includes(q) ||
      (f.employee_id || '').toLowerCase().includes(q) ||
      (f.email || '').toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#7B1113]">Faculty Directory ({filtered.length})</h1>
          <p className="text-sm text-gray-500">Faculty across authorized departments, workload, and attendance activity.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Filter by department"
            value={deptId}
            onChange={(e) => setDeptId(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-xs bg-white"
          >
            <option value="">All Authorized Departments</option>
            {(departments || []).map((d) => <option key={d.id} value={d.id}>{d.code} — {d.name}</option>)}
          </select>
          <div className="relative w-full sm:w-52">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or ID..."
              className="w-full pl-8 pr-3 py-2 text-xs border border-gray-200 rounded-lg bg-white"
            />
          </div>
        </div>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm flex items-center gap-2"><AlertCircle size={16} />{error}</div>}
      {loading ? (
        <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">Loading faculty...</div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F5F7FA] border-b border-gray-200 text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Faculty</th>
                <th className="px-4 py-3">Dept</th>
                <th className="px-4 py-3">Designation</th>
                <th className="px-4 py-3">Subjects</th>
                <th className="px-4 py-3">Slots/Wk</th>
                <th className="px-4 py-3">Classes Marked</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((f) => (
                <tr key={f.id} className="hover:bg-[#F5F7FA]">
                  <td className="px-4 py-3 font-medium text-[#7B1113]">{f.employee_id}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-900">{f.name}</div>
                    <div className="text-xs text-gray-400">{f.email}</div>
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-gray-700">{f.dept_code}</td>
                  <td className="px-4 py-3 text-xs text-gray-600">{f.designation}</td>
                  <td className="px-4 py-3 text-xs text-gray-700">{f.subject_count}</td>
                  <td className="px-4 py-3 text-xs text-gray-700">{f.weekly_slots}</td>
                  <td className="px-4 py-3 text-xs text-gray-700">{f.classes_marked}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <p className="text-center text-gray-400 py-10 text-sm">No faculty found.</p>}
        </div>
      )}
    </div>
  )
}
