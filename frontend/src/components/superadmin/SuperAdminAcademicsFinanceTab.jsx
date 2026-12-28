import { useState, useEffect } from 'react'
import API from '../../services/api'
import { BookOpen, IndianRupee } from 'lucide-react'

export default function SuperAdminAcademicsFinanceTab({ mode = 'academics' }) {
  const [academics, setAcademics] = useState({ courses: [], exams: [], syllabus_by_dept: [] })
  const [finance, setFinance] = useState({ summary: {}, by_department: [], recent_payments: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        if (mode === 'academics') {
          const res = await API.get('/super-admin/academics')
          setAcademics(res.data || { courses: [], exams: [], syllabus_by_dept: [] })
        } else {
          const res = await API.get('/super-admin/finance')
          setFinance(res.data || { summary: {}, by_department: [], recent_payments: [] })
        }
      } catch (err) {
        setError(err.response?.data?.message || `Failed to load ${mode} data`)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [mode])

  if (loading) {
    return <div className="bg-white rounded-xl shadow-sm p-8 text-center text-xs text-gray-500">Loading {mode} data...</div>
  }
  if (error) {
    return <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
  }

  if (mode === 'finance') {
    const sum = finance.summary || {}
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-[#142B4A]">Institutional Finance Oversight</h1>
          <p className="text-sm text-gray-500">Read-only fee demand, collections, and recent payment receipts</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
            <div className="text-xs text-gray-500">Total Fee Demand</div>
            <div className="text-xl font-bold text-[#142B4A] mt-1 flex items-center gap-1">
              <IndianRupee size={16} /> {Number(sum.total_demand || 0).toLocaleString('en-IN')}
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
            <div className="text-xs text-gray-500">Total Collected</div>
            <div className="text-xl font-bold text-emerald-700 mt-1 flex items-center gap-1">
              <IndianRupee size={16} /> {Number(sum.total_collected || 0).toLocaleString('en-IN')}
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
            <div className="text-xs text-gray-500">Total Pending</div>
            <div className="text-xl font-bold text-[#7B1113] mt-1 flex items-center gap-1">
              <IndianRupee size={16} /> {Number(sum.total_pending || 0).toLocaleString('en-IN')}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
          <h2 className="text-sm font-semibold text-[#142B4A] mb-3">Department-wise Collection</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 text-gray-600 uppercase">
                <tr>
                  <th className="py-2 px-3">Dept</th>
                  <th className="py-2 px-3">Name</th>
                  <th className="py-2 px-3">Demand</th>
                  <th className="py-2 px-3">Collected</th>
                  <th className="py-2 px-3">Pending</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(finance.by_department || []).map((d) => (
                  <tr key={d.id}>
                    <td className="py-2 px-3 font-semibold text-[#7B1113]">{d.dept_code}</td>
                    <td className="py-2 px-3">{d.department_name}</td>
                    <td className="py-2 px-3">₹{Number(d.total_demand || 0).toLocaleString('en-IN')}</td>
                    <td className="py-2 px-3 text-emerald-700 font-medium">₹{Number(d.total_collected || 0).toLocaleString('en-IN')}</td>
                    <td className="py-2 px-3 text-[#7B1113]">₹{Number(d.pending || 0).toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
          <h2 className="text-sm font-semibold text-[#142B4A] mb-3">Recent Payments</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 text-gray-600 uppercase">
                <tr>
                  <th className="py-2 px-3">Receipt #</th>
                  <th className="py-2 px-3">Student</th>
                  <th className="py-2 px-3">Roll No</th>
                  <th className="py-2 px-3">Mode</th>
                  <th className="py-2 px-3">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(finance.recent_payments || []).map((p) => (
                  <tr key={p.id}>
                    <td className="py-2 px-3 font-mono text-[11px]">{p.receipt_number || '-'}</td>
                    <td className="py-2 px-3">{p.student_name}</td>
                    <td className="py-2 px-3">{p.roll_number || '-'}</td>
                    <td className="py-2 px-3">{p.payment_mode || '-'}</td>
                    <td className="py-2 px-3 font-semibold">₹{Number(p.amount_paid || 0).toLocaleString('en-IN')}</td>
                  </tr>
                ))}
                {(finance.recent_payments || []).length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-gray-400">No payments recorded.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#142B4A]">Institutional Academics & Examinations</h1>
        <p className="text-sm text-gray-500">Course catalog, syllabus completion progress, and examination schedules</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(academics.syllabus_by_dept || []).map((s) => (
          <div key={s.dept_code} className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#7B1113]">{s.dept_code} Syllabus</span>
              <BookOpen size={14} className="text-[#142B4A]" />
            </div>
            <div className="text-lg font-bold text-[#142B4A] mt-1">
              {s.completed_units} / {s.total_units} units
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
        <h2 className="text-sm font-semibold text-[#142B4A] mb-3">Courses ({academics.courses?.length || 0})</h2>
        <div className="overflow-x-auto max-h-80">
          <table className="w-full text-xs text-left">
            <thead className="bg-gray-50 text-gray-600 uppercase">
              <tr>
                <th className="py-2 px-3">Dept</th>
                <th className="py-2 px-3">Code</th>
                <th className="py-2 px-3">Course Name</th>
                <th className="py-2 px-3">Sem</th>
                <th className="py-2 px-3">Credits</th>
                <th className="py-2 px-3">Type</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(academics.courses || []).map((c, idx) => (
                <tr key={`${c.dept_code}-${c.code}-${idx}`}>
                  <td className="py-2 px-3 font-semibold text-[#7B1113]">{c.dept_code}</td>
                  <td className="py-2 px-3">{c.code}</td>
                  <td className="py-2 px-3 font-medium text-gray-800">{c.name}</td>
                  <td className="py-2 px-3">{c.semester}</td>
                  <td className="py-2 px-3">{c.credits}</td>
                  <td className="py-2 px-3">{c.course_type || '-'}</td>
                </tr>
              ))}
              {(academics.courses || []).length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-gray-400">No courses found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
        <h2 className="text-sm font-semibold text-[#142B4A] mb-3">Examinations</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-gray-50 text-gray-600 uppercase">
              <tr>
                <th className="py-2 px-3">Dept</th>
                <th className="py-2 px-3">Title</th>
                <th className="py-2 px-3">Subject</th>
                <th className="py-2 px-3">Sem</th>
                <th className="py-2 px-3">Date</th>
                <th className="py-2 px-3">Published</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(academics.exams || []).map((ex, idx) => (
                <tr key={`${ex.title}-${idx}`}>
                  <td className="py-2 px-3 font-semibold text-[#7B1113]">{ex.dept_code}</td>
                  <td className="py-2 px-3 font-medium">{ex.title}</td>
                  <td className="py-2 px-3">{ex.subject}</td>
                  <td className="py-2 px-3">{ex.semester}</td>
                  <td className="py-2 px-3">{ex.exam_date ? new Date(ex.exam_date).toLocaleDateString() : '-'}</td>
                  <td className="py-2 px-3">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] ${ex.results_published ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                      {ex.results_published ? 'Published' : 'Unpublished'}
                    </span>
                  </td>
                </tr>
              ))}
              {(academics.exams || []).length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-gray-400">No examinations scheduled.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
