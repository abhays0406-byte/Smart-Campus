import { useState, useEffect } from 'react'
import API from '../../services/api'
import { Users, BookOpen, Clock, AlertCircle, Search } from 'lucide-react'

export default function TeacherClassesTab() {
  const [classes, setClasses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedKey, setSelectedKey] = useState(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    setLoading(true)
    API.get('/teacher/classes')
      .then((res) => {
        const list = res.data?.classes || []
        setClasses(list)
        if (list.length > 0) setSelectedKey(list[0].key)
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Failed to load assigned classes')
      })
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">
        Loading assigned classes...
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-5 flex items-center gap-2 text-sm">
        <AlertCircle size={18} />
        <span>{error}</span>
      </div>
    )
  }

  if (classes.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-400">
        <BookOpen size={32} className="mx-auto mb-2 opacity-40" />
        <p className="font-medium">No classes assigned yet</p>
        <p className="text-xs mt-1">Assigned timetable classes and student rosters will appear here.</p>
      </div>
    )
  }

  const activeClass = classes.find((c) => c.key === selectedKey) || classes[0]
  const filteredStudents = (activeClass?.students || []).filter((s) => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      (s.name || '').toLowerCase().includes(q) ||
      (s.roll_number || '').toLowerCase().includes(q) ||
      (s.email || '').toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#7B1113]">Classes &amp; Students</h1>
        <p className="text-gray-500 text-sm mt-0.5">
          View your assigned subjects, schedules, student rosters, attendance, and published exam summaries.
        </p>
      </div>

      {/* Class selector cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {classes.map((cls) => {
          const isSelected = cls.key === activeClass.key
          return (
            <button
              key={cls.key}
              type="button"
              onClick={() => setSelectedKey(cls.key)}
              className={`text-left rounded-xl p-4 border transition-all ${
                isSelected
                  ? 'bg-[#7B1113] text-white border-[#7B1113] shadow-md'
                  : 'bg-white text-gray-800 border-gray-200 hover:border-[#7B1113]/50 shadow-sm'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-sm leading-snug">{cls.subject}</h3>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full flex-shrink-0 ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-[#B5541A]/10 text-[#B5541A]'
                  }`}
                >
                  {cls.class_type}
                </span>
              </div>
              <p className={`text-xs mt-1 ${isSelected ? 'text-white/80' : 'text-gray-500'}`}>
                Sem {cls.semester} · Sec {cls.section || 'All'}
                {cls.batch ? ` · Batch ${cls.batch}` : ''}
              </p>
              <div className={`flex items-center gap-3 mt-3 text-xs ${isSelected ? 'text-white/90' : 'text-gray-600'}`}>
                <span className="flex items-center gap-1">
                  <Users size={12} /> {cls.students.length} students
                </span>
                <span className="flex items-center gap-1">
                  <Clock size={12} /> {cls.schedules.length} slot{cls.schedules.length === 1 ? '' : 's'}
                </span>
              </div>
            </button>
          )
        })}
      </div>

      {/* Active class roster */}
      {activeClass && (
        <div className="bg-white rounded-xl shadow-sm p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-bold text-[#7B1113]">{activeClass.subject} — Student Roster</h2>
              <p className="text-xs text-gray-500">
                {activeClass.department_name || 'Department'} · Semester {activeClass.semester} · Section {activeClass.section || 'All'}
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student or roll no..."
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-[#7B1113]"
              />
            </div>
          </div>

          {filteredStudents.length === 0 ? (
            <div className="text-center py-8 text-gray-400 text-sm">No students found in this cohort.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-xs text-gray-500 uppercase">
                    <th className="py-2.5 px-3">Roll No</th>
                    <th className="py-2.5 px-3">Student Name</th>
                    <th className="py-2.5 px-3">Section / Batch</th>
                    <th className="py-2.5 px-3">Attendance</th>
                    <th className="py-2.5 px-3">Published Exams</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredStudents.map((st) => {
                    const attPct = Number(st.attendance_percentage || 0)
                    return (
                      <tr key={st.student_id} className="hover:bg-gray-50">
                        <td className="py-2.5 px-3 font-medium text-gray-800">{st.roll_number || '—'}</td>
                        <td className="py-2.5 px-3">
                          <div className="font-medium text-gray-900">{st.name}</div>
                          <div className="text-xs text-gray-400">{st.email}</div>
                        </td>
                        <td className="py-2.5 px-3 text-xs text-gray-600">
                          {st.section || '—'} {st.batch ? `(${st.batch})` : ''}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                              st.total_classes === 0
                                ? 'bg-gray-100 text-gray-500'
                                : attPct >= 75
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {st.total_classes === 0 ? 'No records' : `${attPct}% (${st.present_classes}/${st.total_classes})`}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-xs text-gray-700">
                          {st.published_exams_count > 0
                            ? `${st.published_avg_percentage}% (${st.published_exams_count} exam${st.published_exams_count === 1 ? '' : 's'})`
                            : 'No published marks'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
