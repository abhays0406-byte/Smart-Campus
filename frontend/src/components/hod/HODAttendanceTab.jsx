import { useState, useEffect, useCallback } from 'react'
import API from '../../services/api'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Download, AlertCircle, AlertTriangle } from 'lucide-react'

export default function HODAttendanceTab() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState({ semester: '', section: '', subject: '', month: '' })

  const loadAttendance = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = {}
      if (filters.semester) params.semester = filters.semester
      if (filters.section) params.section = filters.section
      if (filters.subject) params.subject = filters.subject
      if (filters.month) params.month = filters.month
      const res = await API.get('/hod/attendance', { params })
      setData(res.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load department attendance')
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    loadAttendance()
  }, [loadAttendance])

  const exportCsv = () => {
    const rows = data?.student_summary || []
    if (!rows.length) return
    const header = 'Roll Number,Name,Semester,Section,Present,Total,Percentage\n'
    const body = rows
      .map((r) => `"${r.roll_number}","${r.name}",${r.semester},"${r.section}",${r.present},${r.total},${r.percentage ?? 0}`)
      .join('\n')
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `hod-attendance-report.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#142B4A]">Department Attendance</h1>
          <p className="text-sm text-gray-500">Subject-wise, monthly trend, and 75% shortage monitoring (read-only).</p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={!data?.student_summary?.length}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#142B4A] text-white text-xs font-medium rounded-lg hover:bg-[#1e3d68] disabled:opacity-50"
        >
          <Download size={14} /> Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4 flex flex-wrap gap-3">
        <select
          aria-label="Filter semester"
          value={filters.semester}
          onChange={(e) => setFilters((f) => ({ ...f, semester: e.target.value }))}
          className="border border-gray-200 rounded-lg px-3 py-2 text-xs bg-white"
        >
          <option value="">All Semesters</option>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={s}>Sem {s}</option>)}
        </select>
        <select
          aria-label="Filter section"
          value={filters.section}
          onChange={(e) => setFilters((f) => ({ ...f, section: e.target.value }))}
          className="border border-gray-200 rounded-lg px-3 py-2 text-xs bg-white"
        >
          <option value="">All Sections</option>
          {['A', 'B', 'C'].map((sec) => <option key={sec} value={sec}>Sec {sec}</option>)}
        </select>
        <input
          type="text"
          placeholder="Subject filter..."
          value={filters.subject}
          onChange={(e) => setFilters((f) => ({ ...f, subject: e.target.value }))}
          className="border border-gray-200 rounded-lg px-3 py-2 text-xs bg-white w-44"
        />
        <input
          type="month"
          aria-label="Filter month"
          value={filters.month}
          onChange={(e) => setFilters((f) => ({ ...f, month: e.target.value }))}
          className="border border-gray-200 rounded-lg px-3 py-2 text-xs bg-white"
        />
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm flex items-center gap-2"><AlertCircle size={16} />{error}</div>}
      {loading && <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">Loading attendance...</div>}

      {!loading && data && (
        <>
          {/* Monthly Trend */}
          {data.monthly_trend?.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm p-5">
              <h2 className="font-semibold text-[#142B4A] mb-3 text-sm">Monthly Attendance Trend</h2>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={data.monthly_trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => `${v}%`} />
                  <Bar dataKey="percentage" fill="#14B8A6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Subject Breakdown */}
          <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
            <div className="px-5 py-3.5 border-b border-gray-100">
              <h2 className="font-semibold text-[#142B4A] text-sm">Subject-wise Attendance ({data.subject_summary?.length || 0})</h2>
            </div>
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F5F7FA] text-xs text-gray-500 uppercase">
                <tr>
                  <th className="px-4 py-2.5">Subject</th>
                  <th className="px-4 py-2.5">Sem</th>
                  <th className="px-4 py-2.5">Type</th>
                  <th className="px-4 py-2.5">Present / Total</th>
                  <th className="px-4 py-2.5">Percentage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(data.subject_summary || []).map((s, i) => (
                  <tr key={i} className="hover:bg-[#F5F7FA]">
                    <td className="px-4 py-2.5 font-medium text-[#142B4A]">{s.subject}</td>
                    <td className="px-4 py-2.5 text-gray-600">Sem {s.semester}</td>
                    <td className="px-4 py-2.5 capitalize text-gray-600">{s.class_type}</td>
                    <td className="px-4 py-2.5 text-gray-600">{s.present} / {s.total}</td>
                    <td className="px-4 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${(s.percentage || 0) >= 75 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {s.percentage ?? 0}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {(!data.subject_summary || data.subject_summary.length === 0) && (
              <p className="text-center text-gray-400 py-8 text-sm">No attendance records found.</p>
            )}
          </div>

          {/* 75% Shortage List */}
          <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
            <div className="px-5 py-3.5 border-b border-gray-100 flex items-center gap-2">
              <AlertTriangle size={16} className="text-red-500" />
              <h2 className="font-semibold text-[#142B4A] text-sm">
                Attendance Shortage (&lt;75%) — {data.shortage_students?.length || 0} student(s)
              </h2>
            </div>
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F5F7FA] text-xs text-gray-500 uppercase">
                <tr>
                  <th className="px-4 py-2.5">Roll No</th>
                  <th className="px-4 py-2.5">Student</th>
                  <th className="px-4 py-2.5">Sem / Sec</th>
                  <th className="px-4 py-2.5">Classes</th>
                  <th className="px-4 py-2.5">Attendance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(data.shortage_students || []).map((st) => (
                  <tr key={st.student_id} className="hover:bg-red-50/40">
                    <td className="px-4 py-2.5 font-medium text-[#142B4A]">{st.roll_number}</td>
                    <td className="px-4 py-2.5 text-gray-800">{st.name}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-600">Sem {st.semester} · {st.section}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-600">{st.present} / {st.total}</td>
                    <td className="px-4 py-2.5">
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700">{st.percentage}%</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {(!data.shortage_students || data.shortage_students.length === 0) && (
              <p className="text-center text-gray-400 py-8 text-sm">No students below 75% attendance.</p>
            )}
          </div>
        </>
      )}
    </div>
  )
}
