import { useState, useEffect } from 'react'
import API from '../../services/api'
import { BarChart3, AlertTriangle, Users, Search, AlertCircle, TrendingUp } from 'lucide-react'

export default function TeacherPerformanceTab() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [subjectFilter, setSubjectFilter] = useState('')
  const [flagFilter, setFlagFilter] = useState('all')
  const [search, setSearch] = useState('')

  useEffect(() => {
    setLoading(true)
    API.get('/teacher/performance')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load performance analytics'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">Loading performance analytics...</div>
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-5 flex items-center gap-2 text-sm">
        <AlertCircle size={18} />
        <span>{error}</span>
      </div>
    )
  }

  const subjects = data?.subjects || []
  const students = data?.students || []
  const summary = data?.summary || {}
  const uniqueSubjects = [...new Set(subjects.map((s) => s.subject))]

  const filteredStudents = students.filter((s) => {
    if (subjectFilter && s.subject !== subjectFilter) return false
    if (flagFilter === 'below_75' && !s.below_75) return false
    if (flagFilter === 'weak_academic' && !s.weak_academic) return false
    if (search.trim()) {
      const q = search.toLowerCase()
      return (
        (s.name || '').toLowerCase().includes(q) ||
        (s.roll_number || '').toLowerCase().includes(q) ||
        (s.subject || '').toLowerCase().includes(q)
      )
    }
    return true
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#7B1113]">Student Performance Analytics</h1>
        <p className="text-gray-500 text-sm mt-0.5">
          Attendance trends and published examination performance across your assigned classes. Unpublished marks are excluded.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-xs text-gray-500 flex items-center gap-1.5"><Users size={13} /> Enrolled Records</p>
          <p className="text-2xl font-bold text-[#7B1113] mt-1">{summary.total_records || 0}</p>
          <p className="text-[11px] text-gray-400 mt-0.5">Actual across {summary.total_cohorts || 0} cohort(s)</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-xs text-gray-500 flex items-center gap-1.5"><TrendingUp size={13} /> Avg Attendance</p>
          <p className="text-2xl font-bold text-[#16A34A] mt-1">
            {summary.avg_attendance !== null && summary.avg_attendance !== undefined ? `${summary.avg_attendance}%` : 'No data'}
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">Calculated from recorded classes</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-xs text-gray-500 flex items-center gap-1.5"><AlertTriangle size={13} /> Below 75% Attendance</p>
          <p className="text-2xl font-bold text-[#B5541A] mt-1">{summary.below_75_count || 0}</p>
          <p className="text-[11px] text-gray-400 mt-0.5">Calculated indicator (recorded only)</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-xs text-gray-500 flex items-center gap-1.5"><BarChart3 size={13} /> Avg Published Marks</p>
          <p className="text-2xl font-bold text-[#7B1113] mt-1">
            {summary.avg_published_marks !== null && summary.avg_published_marks !== undefined ? `${summary.avg_published_marks}%` : 'No published'}
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">
            {summary.weak_performance_count || 0} below 40% (published only)
          </p>
        </div>
      </div>

      {/* Subject-wise Cohort Comparison */}
      {subjects.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm p-5 space-y-4">
          <h2 className="text-base font-bold text-[#7B1113]">Class &amp; Subject Overview</h2>
          <div className="space-y-3">
            {subjects.map((sub) => (
              <div key={`${sub.department_id}-${sub.semester}-${sub.section}-${sub.subject}`} className="border border-gray-100 rounded-lg p-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                  <div>
                    <p className="font-semibold text-sm text-gray-900">{sub.subject}</p>
                    <p className="text-xs text-gray-500">
                      Sem {sub.semester} · Sec {sub.section || 'All'} · {sub.student_count} students
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-700">
                      Below 75%: {sub.below_75_count}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-700">
                      Weak (&lt;40%): {sub.weak_performance_count}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="flex justify-between text-gray-600 mb-1">
                      <span>Attendance Avg</span>
                      <span className="font-medium">{sub.avg_attendance !== null ? `${sub.avg_attendance}%` : 'No data'}</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#16A34A] rounded-full"
                        style={{ width: `${Math.min(100, sub.avg_attendance || 0)}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-gray-600 mb-1">
                      <span>Published Marks Avg</span>
                      <span className="font-medium">{sub.avg_published_marks !== null ? `${sub.avg_published_marks}%` : 'No published'}</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#7B1113] rounded-full"
                        style={{ width: `${Math.min(100, sub.avg_published_marks || 0)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Student-wise Table */}
      <div className="bg-white rounded-xl shadow-sm p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#7B1113]">Student Progress</h2>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by subject"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="px-3 py-1.5 text-xs border border-gray-200 rounded-lg bg-white"
            >
              <option value="">All Subjects</option>
              {uniqueSubjects.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select
              aria-label="Filter by risk status"
              value={flagFilter}
              onChange={(e) => setFlagFilter(e.target.value)}
              className="px-3 py-1.5 text-xs border border-gray-200 rounded-lg bg-white"
            >
              <option value="all">All Students</option>
              <option value="below_75">Below 75% Attendance</option>
              <option value="weak_academic">Weak Published Marks (&lt;40%)</option>
            </select>
            <div className="relative w-full sm:w-56">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student or roll..."
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg"
              />
            </div>
          </div>
        </div>

        {filteredStudents.length === 0 ? (
          <div className="text-center py-8 text-gray-400 text-sm">No matching student performance records.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-xs text-gray-500 uppercase">
                  <th className="py-2.5 px-3">Roll No</th>
                  <th className="py-2.5 px-3">Student</th>
                  <th className="py-2.5 px-3">Subject / Sec</th>
                  <th className="py-2.5 px-3">Attendance</th>
                  <th className="py-2.5 px-3">Published Marks</th>
                  <th className="py-2.5 px-3">Indicator</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredStudents.map((st, i) => (
                  <tr key={`${st.student_id}-${st.subject}-${st.cohort_section}-${i}`} className="hover:bg-gray-50">
                    <td className="py-2.5 px-3 font-medium text-gray-800">{st.roll_number || '—'}</td>
                    <td className="py-2.5 px-3 font-medium text-gray-900">{st.name}</td>
                    <td className="py-2.5 px-3 text-xs text-gray-600">
                      {st.subject} · {st.cohort_section || st.section || '—'}
                    </td>
                    <td className="py-2.5 px-3 text-xs">
                      {st.attendance_percentage !== null
                        ? `${st.attendance_percentage}% (${st.present_classes}/${st.total_classes})`
                        : 'No records'}
                    </td>
                    <td className="py-2.5 px-3 text-xs">
                      {st.published_avg_percentage !== null
                        ? `${st.published_avg_percentage}% (${st.published_exams_count} exam${st.published_exams_count === 1 ? '' : 's'})`
                        : 'No published'}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex flex-wrap gap-1">
                        {st.below_75 && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-red-100 text-red-700">
                            &lt;75% Att
                          </span>
                        )}
                        {st.weak_academic && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-100 text-amber-700">
                            Weak Marks
                          </span>
                        )}
                        {!st.below_75 && !st.weak_academic && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-gray-100 text-gray-600">
                            {st.attendance_percentage === null && st.published_avg_percentage === null ? 'No data' : 'On Track'}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
