import { useState, useEffect } from 'react'
import API from '../../services/api'
import HODAssignmentsMonitoring from '../assignments/HODAssignmentsMonitoring'
import { BookOpen, AlertCircle } from 'lucide-react'

export default function HODAcademicsTab() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [view, setView] = useState('syllabus')

  useEffect(() => {
    API.get('/hod/academics')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load academic overview'))
      .finally(() => setLoading(false))
  }, [])

  const findCount = (list, subj, sem, field) => {
    const row = (list || []).find((x) => x.subject === subj && x.semester === sem)
    return row ? row[field] : 0
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#142B4A]">Academic Management</h1>
          <p className="text-sm text-gray-500">Department courses, syllabus progress, study resources, and assignment monitoring.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setView('syllabus')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${view === 'syllabus' ? 'bg-[#142B4A] text-white' : 'bg-white text-gray-600 border border-gray-200'}`}
          >
            Syllabus &amp; Resources
          </button>
          <button
            type="button"
            onClick={() => setView('assignments')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${view === 'assignments' ? 'bg-[#142B4A] text-white' : 'bg-white text-gray-600 border border-gray-200'}`}
          >
            Assignment Monitoring
          </button>
        </div>
      </div>

      {view === 'assignments' ? (
        <HODAssignmentsMonitoring />
      ) : (
        <>
          {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm flex items-center gap-2"><AlertCircle size={16} />{error}</div>}
          {loading && <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">Loading academic data...</div>}

          {!loading && data && (
            <div className="space-y-5">
              {/* Syllabus Summary */}
              <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
                <div className="px-5 py-3.5 border-b border-gray-100 flex items-center gap-2">
                  <BookOpen size={16} className="text-[#14B8A6]" />
                  <h2 className="font-semibold text-[#142B4A] text-sm">Syllabus &amp; Resource Availability</h2>
                </div>
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#F5F7FA] text-xs text-gray-500 uppercase">
                    <tr>
                      <th className="px-4 py-2.5">Subject</th>
                      <th className="px-4 py-2.5">Sem</th>
                      <th className="px-4 py-2.5">Units (Done/Total)</th>
                      <th className="px-4 py-2.5">Completion</th>
                      <th className="px-4 py-2.5">Materials</th>
                      <th className="px-4 py-2.5">Papers</th>
                      <th className="px-4 py-2.5">Questions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {(data.syllabus_summary || []).map((s, idx) => (
                      <tr key={idx} className="hover:bg-[#F5F7FA]">
                        <td className="px-4 py-2.5 font-medium text-[#142B4A]">{s.subject}</td>
                        <td className="px-4 py-2.5 text-gray-600">Sem {s.semester}</td>
                        <td className="px-4 py-2.5 text-gray-600">{s.completed_units} / {s.total_units}</td>
                        <td className="px-4 py-2.5">
                          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[#14B8A6]/10 text-[#0F766E]">
                            {s.completion_pct ?? 0}%
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-gray-600">{findCount(data.materials_counts, s.subject, s.semester, 'materials_count')}</td>
                        <td className="px-4 py-2.5 text-gray-600">{findCount(data.papers_counts, s.subject, s.semester, 'papers_count')}</td>
                        <td className="px-4 py-2.5 text-gray-600">{findCount(data.questions_counts, s.subject, s.semester, 'questions_count')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {(!data.syllabus_summary || data.syllabus_summary.length === 0) && (
                  <p className="text-center text-gray-400 py-8 text-sm">No syllabus units recorded yet.</p>
                )}
              </div>

              {/* Department Courses */}
              <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
                <div className="px-5 py-3.5 border-b border-gray-100">
                  <h2 className="font-semibold text-[#142B4A] text-sm">Department Courses ({data.courses?.length || 0})</h2>
                </div>
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#F5F7FA] text-xs text-gray-500 uppercase">
                    <tr>
                      <th className="px-4 py-2.5">Code</th>
                      <th className="px-4 py-2.5">Course Name</th>
                      <th className="px-4 py-2.5">Semester</th>
                      <th className="px-4 py-2.5">Credits</th>
                      <th className="px-4 py-2.5">Type</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {(data.courses || []).map((c) => (
                      <tr key={c.id} className="hover:bg-[#F5F7FA]">
                        <td className="px-4 py-2.5 font-medium text-[#142B4A]">{c.code}</td>
                        <td className="px-4 py-2.5 text-gray-800">{c.name}</td>
                        <td className="px-4 py-2.5 text-gray-600">Sem {c.semester}</td>
                        <td className="px-4 py-2.5 text-gray-600">{c.credits}</td>
                        <td className="px-4 py-2.5 capitalize text-gray-600">{c.course_type}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {(!data.courses || data.courses.length === 0) && (
                  <p className="text-center text-gray-400 py-8 text-sm">No courses found.</p>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
