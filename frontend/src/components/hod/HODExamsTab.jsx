import { useState, useEffect } from 'react'
import API from '../../services/api'
import Examinations from '../../pages/Examinations'
import { AlertCircle } from 'lucide-react'

export default function HODExamsTab() {
  const [analytics, setAnalytics] = useState(null)
  const [error, setError] = useState('')
  const [view, setView] = useState('manage')

  useEffect(() => {
    API.get('/hod/exams/analytics')
      .then((res) => setAnalytics(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load exam analytics'))
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#142B4A]">Examinations &amp; Results</h1>
          <p className="text-sm text-gray-500">Schedule exams, enter/publish marks, and review published department performance.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setView('manage')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${view === 'manage' ? 'bg-[#142B4A] text-white' : 'bg-white text-gray-600 border border-gray-200'}`}
          >
            Schedule &amp; Marks
          </button>
          <button
            type="button"
            onClick={() => setView('analytics')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${view === 'analytics' ? 'bg-[#142B4A] text-white' : 'bg-white text-gray-600 border border-gray-200'}`}
          >
            Result Analytics
          </button>
        </div>
      </div>

      {view === 'manage' ? (
        <Examinations />
      ) : (
        <div className="space-y-5">
          {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm flex items-center gap-2"><AlertCircle size={16} />{error}</div>}
          {analytics && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-xl shadow-sm p-4">
                  <p className="text-xs text-gray-500">Total Department Exams</p>
                  <p className="text-2xl font-bold text-[#142B4A] mt-1">{analytics.exams?.length || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-4">
                  <p className="text-xs text-gray-500">Published Results</p>
                  <p className="text-2xl font-bold text-green-600 mt-1">{analytics.published_count || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-4">
                  <p className="text-xs text-gray-500">Unpublished (Hidden)</p>
                  <p className="text-2xl font-bold text-amber-600 mt-1">{analytics.unpublished_count || 0}</p>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
                <div className="px-5 py-3.5 border-b border-gray-100">
                  <h2 className="font-semibold text-[#142B4A] text-sm">Published Subject Performance</h2>
                </div>
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#F5F7FA] text-xs text-gray-500 uppercase">
                    <tr>
                      <th className="px-4 py-2.5">Subject</th>
                      <th className="px-4 py-2.5">Sem</th>
                      <th className="px-4 py-2.5">Graded</th>
                      <th className="px-4 py-2.5">Pass %</th>
                      <th className="px-4 py-2.5">Avg %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {(analytics.subject_performance || []).map((sp, i) => (
                      <tr key={i} className="hover:bg-[#F5F7FA]">
                        <td className="px-4 py-2.5 font-medium text-[#142B4A]">{sp.subject}</td>
                        <td className="px-4 py-2.5 text-gray-600">Sem {sp.semester}</td>
                        <td className="px-4 py-2.5 text-gray-600">{sp.graded_students}</td>
                        <td className="px-4 py-2.5 text-gray-600">
                          {sp.graded_students > 0 ? `${Math.round((sp.passed_students / sp.graded_students) * 100)}%` : '—'}
                        </td>
                        <td className="px-4 py-2.5 font-semibold text-[#14B8A6]">{sp.avg_percentage ?? '—'}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {(!analytics.subject_performance || analytics.subject_performance.length === 0) && (
                  <p className="text-center text-gray-400 py-8 text-sm">No published examination results available yet.</p>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
