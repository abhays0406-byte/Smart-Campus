import { useState, useEffect } from 'react'
import API from '../../services/api'
import { AlertCircle } from 'lucide-react'

export default function DirectorAcademicsExamsTab() {
  const [academics, setAcademics] = useState([])
  const [examsData, setExamsData] = useState(null)
  const [view, setView] = useState('academics')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([API.get('/director/academics'), API.get('/director/exams')])
      .then(([aRes, eRes]) => {
        setAcademics(aRes.data?.academics || [])
        setExamsData(eRes.data)
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load academic & exam data'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">Loading academics &amp; examinations...</div>
  if (error) return <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm flex items-center gap-2"><AlertCircle size={16} />{error}</div>

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#142B4A]">Academics &amp; Examinations</h1>
          <p className="text-sm text-gray-500">Department syllabus progress, resources, exam schedules, and published results.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setView('academics')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${view === 'academics' ? 'bg-[#142B4A] text-white' : 'bg-white text-gray-600 border border-gray-200'}`}>
            Academic Monitoring
          </button>
          <button type="button" onClick={() => setView('exams')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${view === 'exams' ? 'bg-[#142B4A] text-white' : 'bg-white text-gray-600 border border-gray-200'}`}>
            Examinations
          </button>
        </div>
      </div>

      {view === 'academics' ? (
        <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F5F7FA] border-b border-gray-200 text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Courses</th>
                <th className="px-4 py-3">Syllabus Units</th>
                <th className="px-4 py-3">Completion</th>
                <th className="px-4 py-3">Assignments</th>
                <th className="px-4 py-3">Materials</th>
                <th className="px-4 py-3">Papers</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {academics.map((a) => (
                <tr key={a.department_id} className="hover:bg-[#F5F7FA]">
                  <td className="px-4 py-3 font-medium text-[#142B4A]">{a.department_name} ({a.dept_code})</td>
                  <td className="px-4 py-3 text-gray-700">{a.courses_count}</td>
                  <td className="px-4 py-3 text-gray-700">{a.completed_units} / {a.total_units}</td>
                  <td className="px-4 py-3"><span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[#14B8A6]/10 text-[#0F766E]">{a.syllabus_pct !== null ? `${a.syllabus_pct}%` : 'No units'}</span></td>
                  <td className="px-4 py-3 text-gray-700">{a.assignments_count}</td>
                  <td className="px-4 py-3 text-gray-700">{a.materials_count}</td>
                  <td className="px-4 py-3 text-gray-700">{a.papers_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl shadow-sm p-4"><p className="text-xs text-gray-500">Total Exams</p><p className="text-2xl font-bold text-[#142B4A] mt-1">{examsData?.exams?.length || 0}</p></div>
            <div className="bg-white rounded-xl shadow-sm p-4"><p className="text-xs text-gray-500">Published Results</p><p className="text-2xl font-bold text-green-600 mt-1">{examsData?.published_count || 0}</p></div>
            <div className="bg-white rounded-xl shadow-sm p-4"><p className="text-xs text-gray-500">Unpublished (Hidden)</p><p className="text-2xl font-bold text-amber-600 mt-1">{examsData?.unpublished_count || 0}</p></div>
          </div>
          <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F5F7FA] border-b border-gray-200 text-xs text-gray-500 uppercase">
                <tr>
                  <th className="px-4 py-2.5">Dept</th>
                  <th className="px-4 py-2.5">Title</th>
                  <th className="px-4 py-2.5">Subject</th>
                  <th className="px-4 py-2.5">Sem</th>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(examsData?.exams || []).map((e) => (
                  <tr key={e.id} className="hover:bg-[#F5F7FA]">
                    <td className="px-4 py-2.5 font-medium text-[#142B4A]">{e.dept_code}</td>
                    <td className="px-4 py-2.5 font-medium text-gray-900">{e.title}</td>
                    <td className="px-4 py-2.5 text-gray-600">{e.subject}</td>
                    <td className="px-4 py-2.5 text-gray-600">Sem {e.semester}</td>
                    <td className="px-4 py-2.5 text-gray-600">{new Date(e.exam_date).toLocaleDateString()}</td>
                    <td className="px-4 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${e.results_published ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                        {e.results_published ? 'Published' : 'Unpublished'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {(!examsData?.exams || examsData.exams.length === 0) && <p className="text-center text-gray-400 py-8 text-sm">No examinations scheduled.</p>}
          </div>
        </div>
      )}
    </div>
  )
}
