import { useState, useEffect } from 'react'
import Sidebar from '../layouts/Sidebar'
import Navbar from '../layouts/Navbar'
import API from '../services/api'
import { Download, FileText } from 'lucide-react'

export default function Reports() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const [departments, setDepartments] = useState([])
  const [filter, setFilter] = useState({ department_id: '', semester: 1, section: 'A', subject: '' })
  const [attendanceData, setAttendanceData] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    API.get('/students/departments').then(r => {
      setDepartments(r.data)
      if (r.data.length > 0) setFilter(f => ({ ...f, department_id: r.data[0].id }))
    })
  }, [])

  const fetchReport = async () => {
    if (!filter.subject) return alert('Please enter subject')
    setLoading(true)
    try {
      const res = await API.get('/attendance/report', { params: filter })
      setAttendanceData(res.data)
    } finally {
      setLoading(false)
    }
  }

  const exportCSV = () => {
    if (!attendanceData.length) return
    const headers = ['Roll No', 'Name', 'Present', 'Absent', 'Leave', 'Total', 'Percentage']
    const rows = attendanceData.map(r => [r.roll_number, r.name, r.present, r.absent, r.leave, r.total, `${r.percentage}%`])
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `attendance_report_${filter.subject}_${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const exportPDF = async () => {
    if (!attendanceData.length) return
    const { jsPDF } = await import('jspdf')
    const { default: autoTable } = await import('jspdf-autotable')
    const doc = new jsPDF()
    doc.setFontSize(16)
    doc.text('SMART CAMPUS - Attendance Report', 14, 15)
    doc.setFontSize(10)
    doc.text(`Subject: ${filter.subject} | Generated: ${new Date().toLocaleDateString()}`, 14, 23)
    autoTable(doc, {
      startY: 30,
      head: [['Roll No', 'Name', 'Present', 'Absent', 'Leave', 'Total', '%']],
      body: attendanceData.map(r => [r.roll_number, r.name, r.present, r.absent, r.leave, r.total, `${r.percentage || 0}%`]),
      headStyles: { fillColor: [20, 43, 74] },
      alternateRowStyles: { fillColor: [245, 247, 250] }
    })
    doc.save(`attendance_report_${filter.subject}.pdf`)
  }

  return (
    <div className="flex h-screen bg-[#F5F7FA] overflow-hidden">
      <Sidebar open={sidebarOpen} />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Navbar onToggle={() => setSidebarOpen(!sidebarOpen)} user={user} />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-[#142B4A]">Reports</h1>
            <p className="text-gray-500 text-sm mt-0.5">Generate and export reports</p>
          </div>

          {/* Report Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
            <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-[#14B8A6]">
              <div className="flex items-center gap-3 mb-2">
                <FileText size={20} className="text-[#14B8A6]" />
                <h3 className="font-semibold text-[#142B4A]">Attendance Report</h3>
              </div>
              <p className="text-gray-500 text-sm">Subject-wise student attendance with percentage</p>
            </div>
            <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-[#F59E0B] opacity-60">
              <div className="flex items-center gap-3 mb-2">
                <FileText size={20} className="text-[#F59E0B]" />
                <h3 className="font-semibold text-[#142B4A]">Fee Report</h3>
              </div>
              <p className="text-gray-500 text-sm">Coming soon</p>
            </div>
          </div>

          {/* Filters */}
          <div className="bg-white rounded-xl shadow-sm p-5 mb-5">
            <h3 className="font-semibold text-[#142B4A] mb-4">Attendance Report</h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Department</label>
                <select value={filter.department_id} onChange={e => setFilter({ ...filter, department_id: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                  {departments.map(d => <option key={d.id} value={d.id}>{d.code}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Semester</label>
                <select value={filter.semester} onChange={e => setFilter({ ...filter, semester: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                  {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Sem {s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Section</label>
                <select value={filter.section} onChange={e => setFilter({ ...filter, section: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                  {['A','B','C','D'].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Subject</label>
                <input value={filter.subject} onChange={e => setFilter({ ...filter, subject: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" placeholder="e.g. DBMS" />
              </div>
              <div className="flex items-end">
                <button onClick={fetchReport} disabled={loading}
                  className="w-full bg-[#14B8A6] hover:bg-teal-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-60">
                  {loading ? 'Loading...' : 'Generate'}
                </button>
              </div>
            </div>
          </div>

          {/* Report Table */}
          {attendanceData.length > 0 && (
            <>
              <div className="flex gap-3 mb-4">
                <button onClick={exportCSV}
                  className="flex items-center gap-2 bg-[#16A34A] hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                  <Download size={15} /> Export CSV
                </button>
                <button onClick={exportPDF}
                  className="flex items-center gap-2 bg-[#142B4A] hover:bg-[#1a3a63] text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                  <Download size={15} /> Export PDF
                </button>
              </div>
              <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-[#F5F7FA] border-b border-gray-200">
                    <tr>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">#</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Roll No</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Name</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Present</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Absent</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Leave</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Total</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">%</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {attendanceData.map((r, i) => (
                      <tr key={i} className="hover:bg-[#F5F7FA]">
                        <td className="px-5 py-3 text-gray-400">{i + 1}</td>
                        <td className="px-5 py-3 font-mono text-[#14B8A6] font-medium">{r.roll_number}</td>
                        <td className="px-5 py-3 font-medium text-[#142B4A]">{r.name}</td>
                        <td className="px-5 py-3 text-green-600 font-medium">{r.present}</td>
                        <td className="px-5 py-3 text-red-500 font-medium">{r.absent}</td>
                        <td className="px-5 py-3 text-yellow-600 font-medium">{r.leave}</td>
                        <td className="px-5 py-3 text-gray-600">{r.total}</td>
                        <td className="px-5 py-3">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${r.percentage >= 75 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                            {r.percentage || 0}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  )
}
