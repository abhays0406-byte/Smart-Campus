import { useState, useEffect } from 'react'
import API from '../../services/api'
import { Building2, AlertCircle } from 'lucide-react'

export default function DeanDepartmentsTab() {
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    API.get('/dean/departments')
      .then((res) => setDepartments(res.data?.departments || []))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load departments'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">Loading departments...</div>
  if (error) return <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm flex items-center gap-2"><AlertCircle size={16} />{error}</div>

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#7B1113]">Authorized Departments ({departments.length})</h1>
        <p className="text-sm text-gray-500">Department-wise student/faculty strength, HOD assignment, attendance, and published performance.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {departments.map((d) => (
          <div key={d.id} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-semibold text-[#7B1113] flex items-center gap-1.5">
                  <Building2 size={16} /> {d.name}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  HOD: {d.hod_name ? `${d.hod_name} (${d.hod_email})` : 'Not assigned'}
                </p>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#7B1113]/10 text-[#7B1113]">{d.code}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-2 border-t border-gray-100">
              <div>
                <p className="text-gray-400">Students</p>
                <p className="font-bold text-gray-900 text-sm">{d.students_count}</p>
              </div>
              <div>
                <p className="text-gray-400">Faculty</p>
                <p className="font-bold text-gray-900 text-sm">{d.faculty_count}</p>
              </div>
              <div>
                <p className="text-gray-400">Attendance</p>
                <p className={`font-bold text-sm ${(d.attendance_pct ?? 0) >= 75 ? 'text-green-600' : 'text-red-500'}`}>
                  {d.attendance_pct !== null ? `${d.attendance_pct}%` : 'No data'}
                </p>
              </div>
              <div>
                <p className="text-gray-400">Published Avg</p>
                <p className="font-bold text-[#B5541A] text-sm">
                  {d.published_exam_avg_pct !== null ? `${d.published_exam_avg_pct}%` : 'No published'}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
