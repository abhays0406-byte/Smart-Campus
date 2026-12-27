import { useState, useEffect, useCallback } from 'react'
import API from '../../services/api'
import { AlertCircle } from 'lucide-react'

export default function DeanExamsTab({ departments }) {
  const [data, setData] = useState(null)
  const [deptId, setDeptId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadExams = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = deptId ? { department_id: deptId } : {}
      const res = await API.get('/dean/exams', { params })
      setData(res.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load examinations')
    } finally {
      setLoading(false)
    }
  }, [deptId])

  useEffect(() => {
    loadExams()
  }, [loadExams])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#7B1113]">Examinations &amp; Results</h1>
          <p className="text-sm text-gray-500">Department schedules, publication status, and published performance analytics.</p>
        </div>
        <select aria-label="Filter department" value={deptId} onChange={(e) => setDeptId(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-xs bg-white w-full sm:w-56">
          <option value="">All Authorized Departments</option>
          {(departments || []).map((d) => <option key={d.id} value={d.id}>{d.code} — {d.name}</option>)}
        </select>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm flex items-center gap-2"><AlertCircle size={16} />{error}</div>}
      {loading ? (
        <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">Loading examinations...</div>
      ) : data && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl shadow-sm p-4">
              <p className="text-xs text-gray-500">Total Exams</p>
              <p className="text-2xl font-bold text-[#7B1113] mt-1">{data.exams?.length || 0}</p>
            </div>
            <div className="bg-white rounded-xl shadow-sm p-4">
              <p className="text-xs text-gray-500">Published Results</p>
              <p className="text-2xl font-bold text-green-600 mt-1">{data.published_count || 0}</p>
            </div>
            <div className="bg-white rounded-xl shadow-sm p-4">
              <p className="text-xs text-gray-500">Pending Publication (Hidden)</p>
              <p className="text-2xl font-bold text-amber-600 mt-1">{data.unpublished_count || 0}</p>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
            <div className="px-5 py-3.5 border-b border-gray-100">
              <h2 className="font-semibold text-[#7B1113] text-sm">Examination Schedule</h2>
            </div>
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F5F7FA] text-xs text-gray-500 uppercase">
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
                {(data.exams || []).map((e) => (
                  <tr key={e.id} className="hover:bg-[#F5F7FA]">
                    <td className="px-4 py-2.5 font-medium text-[#7B1113]">{e.dept_code}</td>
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
            {(!data.exams || data.exams.length === 0) && <p className="text-center text-gray-400 py-8 text-sm">No examinations found.</p>}
          </div>
        </>
      )}
    </div>
  )
}
