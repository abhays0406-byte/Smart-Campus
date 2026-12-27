import { useState, useEffect } from 'react'
import API from '../../services/api'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { AlertCircle, AlertTriangle } from 'lucide-react'

export default function DirectorAttendanceTab() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    API.get('/director/attendance')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load attendance analytics'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">Loading attendance analytics...</div>
  if (error) return <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm flex items-center gap-2"><AlertCircle size={16} />{error}</div>

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-[#142B4A]">Institutional Attendance Analytics</h1>
          <p className="text-sm text-gray-500">Department-wise, semester-wise, monthly trend, and 75% shortage tracking.</p>
        </div>
        <div className="bg-red-50 border border-red-200 text-red-700 px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5">
          <AlertTriangle size={14} /> {data?.below_75_count || 0} student(s) below 75%
        </div>
      </div>

      {data?.monthly_trend?.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="font-semibold text-[#142B4A] text-sm mb-3">Monthly Attendance Trend</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data.monthly_trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => `${v}%`} />
              <Bar dataKey="avg_pct" fill="#14B8A6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
          <div className="px-5 py-3.5 border-b border-gray-100"><h2 className="font-semibold text-[#142B4A] text-sm">By Department</h2></div>
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F5F7FA] text-xs text-gray-500 uppercase"><tr><th className="px-4 py-2.5">Dept</th><th className="px-4 py-2.5">Records</th><th className="px-4 py-2.5">Avg %</th></tr></thead>
            <tbody className="divide-y divide-gray-100">
              {(data?.by_department || []).map((d) => (
                <tr key={d.dept_code}><td className="px-4 py-2.5 font-medium text-[#142B4A]">{d.department_name} ({d.dept_code})</td><td className="px-4 py-2.5">{d.total_records}</td><td className="px-4 py-2.5 font-semibold">{d.avg_pct !== null ? `${d.avg_pct}%` : 'No data'}</td></tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
          <div className="px-5 py-3.5 border-b border-gray-100"><h2 className="font-semibold text-[#142B4A] text-sm">By Semester</h2></div>
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F5F7FA] text-xs text-gray-500 uppercase"><tr><th className="px-4 py-2.5">Semester</th><th className="px-4 py-2.5">Records</th><th className="px-4 py-2.5">Avg %</th></tr></thead>
            <tbody className="divide-y divide-gray-100">
              {(data?.by_semester || []).map((s) => (
                <tr key={s.semester}><td className="px-4 py-2.5 font-medium text-[#142B4A]">Sem {s.semester}</td><td className="px-4 py-2.5">{s.total_records}</td><td className="px-4 py-2.5 font-semibold">{s.avg_pct ?? 0}%</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
