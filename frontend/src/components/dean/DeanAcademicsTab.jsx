import { useState, useEffect } from 'react'
import API from '../../services/api'
import { AlertCircle } from 'lucide-react'

export default function DeanAcademicsTab() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    API.get('/dean/academics')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load academic monitoring'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">Loading academic monitoring...</div>
  if (error) return <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm flex items-center gap-2"><AlertCircle size={16} />{error}</div>

  const findRes = (code, key) => {
    const r = (data?.resources_by_dept || []).find((x) => x.dept_code === code)
    return r ? r[key] : 0
  }
  const findAsg = (code) => {
    const a = (data?.assignments_by_dept || []).find((x) => x.dept_code === code)
    return a ? a.assignments_count : 0
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#7B1113]">Academic Monitoring</h1>
        <p className="text-sm text-gray-500">Department-wise syllabus progress, courses, assignments, and academic resources.</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F5F7FA] border-b border-gray-200 text-xs text-gray-500 uppercase">
            <tr>
              <th className="px-4 py-3">Department</th>
              <th className="px-4 py-3">Courses</th>
              <th className="px-4 py-3">Syllabus Units</th>
              <th className="px-4 py-3">Completion %</th>
              <th className="px-4 py-3">Assignments</th>
              <th className="px-4 py-3">Materials</th>
              <th className="px-4 py-3">Papers</th>
              <th className="px-4 py-3">Questions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {(data?.department_progress || []).map((d) => (
              <tr key={d.department_id} className="hover:bg-[#F5F7FA]">
                <td className="px-4 py-3 font-medium text-[#7B1113]">{d.department_name} ({d.dept_code})</td>
                <td className="px-4 py-3 text-gray-700">{d.courses_count}</td>
                <td className="px-4 py-3 text-gray-700">{d.completed_units} / {d.total_units}</td>
                <td className="px-4 py-3">
                  <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[#7B1113]/10 text-[#7B1113]">
                    {d.syllabus_pct !== null ? `${d.syllabus_pct}%` : 'No units'}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-700">{findAsg(d.dept_code)}</td>
                <td className="px-4 py-3 text-gray-700">{findRes(d.dept_code, 'materials_count')}</td>
                <td className="px-4 py-3 text-gray-700">{findRes(d.dept_code, 'papers_count')}</td>
                <td className="px-4 py-3 text-gray-700">{findRes(d.dept_code, 'questions_count')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
