import { useState, useEffect } from 'react'
import API from '../../services/api'
import { Search, Users, BookOpen, Calendar, AlertCircle } from 'lucide-react'

export default function HODFacultyTab() {
  const [faculty, setFaculty] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [designation, setDesignation] = useState('')

  useEffect(() => {
    API.get('/hod/faculty')
      .then((res) => setFaculty(res.data?.faculty || []))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load department faculty'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">Loading faculty...</div>
  if (error) return <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm flex items-center gap-2"><AlertCircle size={16} />{error}</div>

  const designations = [...new Set(faculty.map((f) => f.designation).filter(Boolean))]
  const filtered = faculty.filter((f) => {
    if (designation && f.designation !== designation) return false
    if (search.trim()) {
      const q = search.toLowerCase()
      return (
        (f.name || '').toLowerCase().includes(q) ||
        (f.employee_id || '').toLowerCase().includes(q) ||
        (f.email || '').toLowerCase().includes(q)
      )
    }
    return true
  })

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#142B4A]">Department Faculty ({filtered.length})</h1>
          <p className="text-sm text-gray-500">Faculty directory, subject allocations, weekly workload, and activity.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Filter by designation"
            value={designation}
            onChange={(e) => setDesignation(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-xs bg-white"
          >
            <option value="">All Designations</option>
            {designations.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <div className="relative w-full sm:w-56">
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

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-400 text-sm">No faculty found.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((f) => (
            <div key={f.id} className="bg-white rounded-xl shadow-sm p-5 space-y-3 border border-gray-100">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-semibold text-[#142B4A]">{f.name}</h3>
                  <p className="text-xs text-gray-500 break-all">{f.email}</p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#142B4A]/10 text-[#142B4A] flex-shrink-0">
                  {f.employee_id}
                </span>
              </div>

              <div className="flex flex-wrap gap-2 text-xs text-gray-600">
                <span className="px-2 py-0.5 bg-gray-100 rounded">{f.designation || 'Faculty'}</span>
                <span className="px-2 py-0.5 bg-gray-100 rounded flex items-center gap-1"><Calendar size={11} /> {f.weekly_slots} slots/wk</span>
                <span className="px-2 py-0.5 bg-gray-100 rounded flex items-center gap-1"><Users size={11} /> {f.classes_marked} classes marked</span>
                <span className="px-2 py-0.5 bg-gray-100 rounded flex items-center gap-1"><BookOpen size={11} /> {f.assignments_created} assignments</span>
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-500 mb-1.5">Subject Allocations</p>
                {f.allocations.length === 0 ? (
                  <p className="text-xs text-gray-400">No timetable subjects assigned</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {f.allocations.map((a, idx) => (
                      <span key={idx} className="text-[11px] px-2 py-0.5 rounded bg-[#14B8A6]/10 text-[#0F766E]">
                        {a.subject} (Sem {a.semester}-{a.section} · {a.weekly_slots}h)
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
