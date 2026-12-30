import { useState, useEffect } from 'react'
import MainLayout from '../layouts/MainLayout'
import API from '../services/api'
import { Users, ClipboardList, FileText, IndianRupee, Bell, Calendar, BookOpen, Briefcase, Check, CheckCheck, Download, AlertTriangle, Sparkles, Layers } from 'lucide-react'
import SmartCampusAIHub from '../components/ai/SmartCampusAIHub'
import SmartCampusHubTab from '../components/campus/SmartCampusHubTab'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { useNavigate } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'

const tabs = [
  { key: 'dashboard', label: 'Dashboard', icon: Users },
  { key: 'attendance', label: 'Attendance', icon: ClipboardList },
  { key: 'timetable', label: 'Timetable', icon: Calendar },
  { key: 'assignments', label: 'Assignments', icon: BookOpen },
  { key: 'results', label: 'Results', icon: FileText },
  { key: 'fees', label: 'Fees', icon: IndianRupee },
  { key: 'services', label: 'Services', icon: Briefcase },
  { key: 'notices', label: 'Notices', icon: Bell },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'ai', label: 'AI Assistant', icon: Sparkles },
  { key: 'campus_hub', label: 'Campus Hub', icon: Layers },
]

export default function ParentPortal() {
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('dashboard')
  const [selectedChild, setSelectedChild] = useState(0)
  const [childExtra, setChildExtra] = useState({ timetable: [], assignments: [], services: [], exams: [], fees: { payments: [] }, loading: false, error: '' })
  const [overview, setOverview] = useState(null)
  const [notifications, setNotifications] = useState([])
  const unreadCount = notifications.filter(n => !n.is_read).length

  const fetchParentNotifs = () => {
    API.get('/notifications').then(r => setNotifications(Array.isArray(r.data) ? r.data : [])).catch(() => {})
  }
  const markAsRead = async (id) => {
    await API.patch(`/notifications/${id}/read`)
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
  }
  const markAllAsRead = async () => {
    await API.patch('/notifications/read-all')
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
  }

  useEffect(() => {
    API.get('/portal/parent').then(r => setData(r.data)).catch(() => {})
    fetchParentNotifs()
  }, [])

  const activeChildId = data?.children?.[selectedChild]?.id
  useEffect(() => {
    if (!activeChildId || tab !== 'dashboard') return
    let active = true
    setOverview(null)
    API.get(`/parent/children/${activeChildId}/overview`)
      .then(r => { if (active) setOverview(r.data) })
      .catch(() => { if (active) setOverview(null) })
    return () => { active = false }
  }, [activeChildId, tab])

  useEffect(() => {
    if (!activeChildId || !['timetable', 'assignments', 'services', 'results', 'fees'].includes(tab)) return
    const endpoint = tab === 'results' ? 'exams' : tab
    let active = true
    setChildExtra({ timetable: [], assignments: [], services: [], exams: [], fees: { payments: [] }, loading: true, error: '' })
    API.get(`/parent/children/${activeChildId}/${endpoint}`)
      .then(r => {
        if (!active) return
        setChildExtra(prev => ({ ...prev, [endpoint]: r.data || (endpoint === 'fees' ? { payments: [] } : []), loading: false }))
      })
      .catch(err => {
        if (!active) return
        setChildExtra(prev => ({ ...prev, loading: false, error: err.response?.data?.message || 'Failed to load data' }))
      })
    return () => { active = false }
  }, [activeChildId, tab])

  const logout = () => { localStorage.clear(); navigate('/login') }

  if (!data) return <div className="flex h-screen items-center justify-center bg-[#F5F7FA]"><div className="text-[#142B4A] font-medium">Loading...</div></div>

  if (!data.children.length) return (
    <div className="flex h-screen items-center justify-center bg-[#F5F7FA]">
      <div className="bg-white rounded-xl shadow-sm p-10 text-center">
        <p className="text-[#142B4A] font-semibold text-lg">No children linked</p>
        <p className="text-gray-500 text-sm mt-2">Contact admin to link your child's account</p>
        <button onClick={logout} className="mt-4 bg-[#142B4A] text-white px-6 py-2 rounded-lg text-sm">Logout</button>
      </div>
    </div>
  )

  const child = data.children[selectedChild]
  const overallAttendance = child.attendance.length > 0
    ? Math.round(child.attendance.reduce((a, b) => a + parseFloat(b.percentage || 0), 0) / child.attendance.length)
    : 0

  const theoryAttendance = child.attendance.filter(a => a.class_type !== 'practical')
  const practicalAttendance = child.attendance.filter(a => a.class_type === 'practical')

  const totalAttClasses = child.attendance.reduce((s, a) => s + Number(a.total || 0), 0)
  const totalPresentClasses = child.attendance.reduce((s, a) => s + Number(a.present || 0), 0)
  const classesNeeded75 = totalAttClasses > 0 ? Math.max(0, Math.ceil(3 * totalAttClasses - 4 * totalPresentClasses)) : 0
  const classesCanMiss75 = totalAttClasses > 0 ? Math.max(0, Math.floor((4 * totalPresentClasses - 3 * totalAttClasses) / 3)) : 0
  const pendingFeesTotal = child.fees.reduce((a, b) => a + parseFloat(b.pending || 0), 0)

  const riskAlerts = []
  if (totalAttClasses > 0 && overallAttendance < 75) {
    riskAlerts.push({ level: 'High', text: `Attendance is ${overallAttendance}% (below 75%). Need ${classesNeeded75} more classes.` })
  }
  if (pendingFeesTotal > 0) {
    riskAlerts.push({ level: 'Medium', text: `Pending fee balance of ₹${pendingFeesTotal.toLocaleString()}.` })
  }
  if (overview?.pending_assignments?.length > 0) {
    riskAlerts.push({ level: 'Medium', text: `${overview.pending_assignments.length} pending assignment(s).` })
  }
  if (overview?.upcoming_exams?.length > 0) {
    riskAlerts.push({ level: 'Info', text: `${overview.upcoming_exams.length} upcoming examination(s) scheduled.` })
  }

  const downloadParentReceipt = (p) => {
    const doc = new jsPDF()
    doc.setFontSize(16)
    doc.text('Smart Campus — Fee Receipt', 14, 20)
    doc.setFontSize(10)
    doc.text(`Receipt No: ${p.receipt_no}`, 14, 30)
    doc.text(`Student: ${child.name} (${child.roll_number})`, 14, 36)
    doc.text(`Date: ${new Date(p.payment_date).toLocaleDateString()}`, 14, 42)
    autoTable(doc, {
      startY: 50,
      head: [['Academic Year', 'Semester', 'Mode', 'Amount Paid']],
      body: [[p.academic_year || '—', `Sem ${p.semester || child.semester}`, String(p.payment_mode || '').toUpperCase(), `Rs. ${Number(p.amount_paid).toLocaleString()}`]],
    })
    doc.save(`fee-receipt-${p.receipt_no}.pdf`)
  }

  const attendanceChartData = child.attendance.map(a => ({
    subject: (a.subject.length > 8 ? a.subject.slice(0, 8) + '..' : a.subject)
      + (a.class_type === 'practical' ? ' (P)' : ' (T)'),
    percentage: parseFloat(a.percentage) || 0
  }))

  return (
    <MainLayout>
      <main className="p-6">
        {/* Child selector if multiple children */}
        {data.children.length > 1 && (
          <div className="flex gap-2 mb-4">
            {data.children.map((c, i) => (
              <button key={i} onClick={() => setSelectedChild(i)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${selectedChild === i ? 'bg-[#142B4A] text-white' : 'bg-white text-gray-500 hover:bg-gray-100'}`}>
                {c.name}
              </button>
            ))}
          </div>
        )}

        <div className="flex gap-1 mb-6 bg-white rounded-xl shadow-sm p-1.5 overflow-x-auto">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setTab(key)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors flex-shrink-0 ${tab === key ? 'bg-[#142B4A] text-white' : 'text-gray-500 hover:bg-gray-100'}`}>
              <Icon size={14} />{label}
            </button>
          ))}
        </div>

        {tab === 'dashboard' && (
          <>
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-[#142B4A]">{child.name}</h1>
              <p className="text-gray-500 text-sm mt-0.5">{child.dept_code} · Sem {child.semester} · Section {child.section} · {child.roll_number}</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-white rounded-xl shadow-sm p-4">
                <p className="text-gray-500 text-xs">Attendance</p>
                <p className={`text-2xl font-bold mt-1 ${overallAttendance >= 75 ? 'text-green-600' : 'text-red-500'}`}>{overallAttendance}%</p>
                <p className={`text-xs mt-1 font-medium ${overallAttendance >= 75 ? 'text-green-600' : 'text-red-500'}`}>
                  {overallAttendance >= 75 ? 'Eligible (≥75%)' : '⚠ Shortage (<75%)'}
                </p>
              </div>
              <div className="bg-white rounded-xl shadow-sm p-4">
                <p className="text-gray-500 text-xs">Subjects</p>
                <p className="text-2xl font-bold text-[#142B4A] mt-1">{child.attendance.length}</p>
              </div>
              <div className="bg-white rounded-xl shadow-sm p-4">
                <p className="text-gray-500 text-xs">Exams</p>
                <p className="text-2xl font-bold text-[#142B4A] mt-1">{child.exams.length}</p>
              </div>
              <div className="bg-white rounded-xl shadow-sm p-4">
                <p className="text-gray-500 text-xs">Pending Fees</p>
                <p className="text-2xl font-bold text-red-500 mt-1">₹{child.fees.reduce((a, b) => a + parseFloat(b.pending || 0), 0).toLocaleString()}</p>
              </div>
            </div>
            {riskAlerts.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-5 space-y-1.5">
                <div className="flex items-center gap-2 text-amber-800 font-semibold text-xs">
                  <AlertTriangle size={14} /> Academic & Fee Alerts
                </div>
                {riskAlerts.map((al, i) => (
                  <p key={i} className="text-xs text-amber-900">
                    <span className="font-semibold">[{al.level}]</span> {al.text}
                  </p>
                ))}
              </div>
            )}
            {overview && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
                <div className="bg-white rounded-xl shadow-sm p-5">
                  <h2 className="font-semibold text-[#142B4A] mb-3">Academic Performance (Published)</h2>
                  {overview.academic_performance.length === 0 ? (
                    <p className="text-xs text-gray-400">No published exam marks yet</p>
                  ) : (
                    <div className="space-y-2">
                      {overview.academic_performance.slice(0, 5).map((e, i) => (
                        <div key={i} className="flex justify-between text-xs border-b border-gray-50 pb-1.5">
                          <span className="font-medium text-[#142B4A]">{e.subject} ({e.title})</span>
                          <span className="font-semibold text-[#7B1113]">{e.marks_obtained}/{e.max_marks}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="bg-white rounded-xl shadow-sm p-5">
                  <h2 className="font-semibold text-[#142B4A] mb-3">Academic Activity</h2>
                  <p className="text-xs text-gray-500 mb-2">
                    Upcoming Exams: <span className="font-semibold text-[#142B4A]">{overview.upcoming_exams.length}</span> ·
                    Pending Assignments: <span className="font-semibold text-[#B5541A]">{overview.pending_assignments.length}</span>
                  </p>
                  {overview.pending_assignments.slice(0, 3).map(a => (
                    <div key={a.id} className="text-xs text-gray-600 py-1 border-t border-gray-50 flex justify-between">
                      <span>{a.title} ({a.subject})</span>
                      <span className="text-gray-400">Due {new Date(a.due_at).toLocaleDateString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {attendanceChartData.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm p-5 mb-5">
                <h2 className="font-semibold text-[#142B4A] mb-4">Subject-wise Attendance</h2>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={attendanceChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                    <Tooltip formatter={v => `${v}%`} />
                    <Bar dataKey="percentage" radius={[6,6,0,0]}>
                      {attendanceChartData.map((e, i) => <Cell key={i} fill={e.percentage >= 75 ? '#16A34A' : '#EF4444'} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
            <div className="bg-white rounded-xl shadow-sm p-5">
              <h2 className="font-semibold text-[#142B4A] mb-4">Recent Notices</h2>
              {child.notices.length === 0 ? <p className="text-gray-400 text-sm">No notices</p> : (
                <div className="space-y-3">
                  {child.notices.map(n => (
                    <div key={n.id} className="border-l-4 border-[#14B8A6] pl-4">
                      <p className="font-medium text-[#142B4A] text-sm">{n.title}</p>
                      <p className="text-gray-500 text-xs mt-0.5">{n.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {tab === 'attendance' && (
          <>
            <h1 className="text-2xl font-bold text-[#142B4A] mb-6">{child.name} — Attendance</h1>
            {[{ key: 'theory', label: 'Theory Attendance', rows: theoryAttendance },
              { key: 'practical', label: 'Practical Attendance', rows: practicalAttendance }].map(sec => (
              <div key={sec.key} className="bg-white rounded-xl shadow-sm overflow-hidden mb-6">
                <div className="px-5 py-3 bg-[#142B4A] text-white text-sm font-medium flex items-center justify-between">
                  <span>{sec.label}</span>
                  <span className="bg-white/15 px-2 py-0.5 rounded text-xs">{sec.rows.length} subjects</span>
                </div>
                <table className="w-full text-sm">
                  <thead className="bg-[#F5F7FA] border-b border-gray-200">
                    <tr>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Subject</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Present</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Total</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">%</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {sec.rows.map((a, i) => (
                      <tr key={i} className="hover:bg-[#F5F7FA]">
                        <td className="px-5 py-3 font-medium text-[#142B4A]">{a.subject}</td>
                        <td className="px-5 py-3 text-green-600">{a.present}</td>
                        <td className="px-5 py-3 text-gray-600">{a.total}</td>
                        <td className="px-5 py-3"><span className={`px-2.5 py-1 rounded-full text-xs font-medium ${a.percentage >= 75 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>{a.percentage}%</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {sec.rows.length === 0 && <p className="text-center text-gray-400 py-8">No {sec.key} records</p>}
              </div>
            ))}
          </>
        )}

        {tab === 'results' && (
          <>
            <h1 className="text-2xl font-bold text-[#142B4A] mb-6">{child.name} — Results</h1>
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-[#F5F7FA] border-b border-gray-200">
                  <tr>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Exam</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Subject</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Date</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Marks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {child.exams.map((e, i) => (
                    <tr key={i} className="hover:bg-[#F5F7FA]">
                      <td className="px-5 py-3 font-medium text-[#142B4A]">{e.title}</td>
                      <td className="px-5 py-3 text-gray-600">{e.subject}</td>
                      <td className="px-5 py-3 text-gray-600">{new Date(e.exam_date).toLocaleDateString()}</td>
                      <td className="px-5 py-3">{e.marks_obtained != null ? <span className="font-semibold text-[#142B4A]">{e.marks_obtained}/{e.max_marks}</span> : <span className="text-gray-400 text-xs">Pending</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {child.exams.length === 0 && <p className="text-center text-gray-400 py-10">No results</p>}
            </div>
          </>
        )}

        {tab === 'fees' && (
          <>
            <h1 className="text-2xl font-bold text-[#142B4A] mb-6">{child.name} — Fees</h1>
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-[#F5F7FA] border-b border-gray-200">
                  <tr>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Year</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Total</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Paid</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Pending</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {child.fees.map((f, i) => (
                    <tr key={i} className="hover:bg-[#F5F7FA]">
                      <td className="px-5 py-3 font-medium text-[#142B4A]">{f.academic_year}</td>
                      <td className="px-5 py-3">₹{Number(f.amount).toLocaleString()}</td>
                      <td className="px-5 py-3 text-green-600">₹{Number(f.paid).toLocaleString()}</td>
                      <td className="px-5 py-3 text-red-500">₹{Number(f.pending).toLocaleString()}</td>
                      <td className="px-5 py-3"><span className={`px-2.5 py-1 rounded-full text-xs font-medium ${f.pending <= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>{f.pending <= 0 ? 'Paid' : 'Pending'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {child.fees.length === 0 && <p className="text-center text-gray-400 py-10">No fee records</p>}
            </div>
            <div className="bg-white rounded-xl shadow-sm overflow-x-auto mt-6">
              <div className="px-5 py-4 border-b border-gray-100">
                <h2 className="font-semibold text-[#142B4A] text-sm">Payment History & Receipts</h2>
              </div>
              {childExtra.loading ? (
                <p className="text-center text-gray-400 py-8 text-sm">Loading payments...</p>
              ) : (childExtra.fees?.payments || []).length === 0 ? (
                <p className="text-center text-gray-400 py-8 text-sm">No payment receipts found</p>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-gray-500 text-xs">
                    <tr>
                      <th className="px-4 py-3 text-left">Receipt No</th>
                      <th className="px-4 py-3 text-left">Date</th>
                      <th className="px-4 py-3 text-left">Mode</th>
                      <th className="px-4 py-3 text-left">Amount</th>
                      <th className="px-4 py-3 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {childExtra.fees.payments.map(p => (
                      <tr key={p.id}>
                        <td className="px-4 py-3 font-medium text-[#142B4A]">{p.receipt_no}</td>
                        <td className="px-4 py-3 text-gray-600">{new Date(p.payment_date).toLocaleDateString()}</td>
                        <td className="px-4 py-3 uppercase text-xs">{p.payment_mode}</td>
                        <td className="px-4 py-3 text-emerald-700 font-medium">₹{Number(p.amount_paid).toLocaleString()}</td>
                        <td className="px-4 py-3 text-right">
                          <button onClick={() => downloadParentReceipt(p)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#7B1113] text-white text-xs">
                            <Download size={12} /> PDF
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}

        {tab === 'notices' && (
          <>
            <h1 className="text-2xl font-bold text-[#142B4A] mb-6">Notices</h1>
            <div className="space-y-4">
              {child.notices.map(n => (
                <div key={n.id} className="bg-white rounded-xl shadow-sm p-5 border-l-4 border-[#14B8A6]">
                  <h3 className="font-semibold text-[#142B4A]">{n.title}</h3>
                  <p className="text-gray-600 text-sm mt-1">{n.content}</p>
                  <p className="text-gray-400 text-xs mt-2">{new Date(n.created_at).toLocaleDateString()}</p>
                </div>
              ))}
              {child.notices.length === 0 && <div className="bg-white rounded-xl p-10 text-center text-gray-400">No notices</div>}
            </div>
          </>
        )}

        {tab === 'timetable' && (
          <div>
            <h1 className="text-2xl font-bold text-[#142B4A] mb-4">Timetable</h1>
            {childExtra.error && <p className="text-red-600 text-sm mb-3">{childExtra.error}</p>}
            {childExtra.loading ? <div className="bg-white rounded-xl p-10 text-center text-gray-400">Loading timetable...</div> : childExtra.timetable.length === 0 ? (
              <div className="bg-white rounded-xl p-10 text-center text-gray-400">No timetable entries</div>
            ) : (
              <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-gray-500 text-xs">
                    <tr>
                      <th className="px-4 py-3 text-left">Day</th>
                      <th className="px-4 py-3 text-left">Time</th>
                      <th className="px-4 py-3 text-left">Subject</th>
                      <th className="px-4 py-3 text-left">Type / Section</th>
                      <th className="px-4 py-3 text-left">Teacher</th>
                      <th className="px-4 py-3 text-left">Room</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {childExtra.timetable.map(t => (
                      <tr key={t.id}>
                        <td className="px-4 py-3 font-medium text-[#142B4A]">{t.day}</td>
                        <td className="px-4 py-3 text-gray-600">{String(t.start_time).slice(0, 5)}–{String(t.end_time).slice(0, 5)}</td>
                        <td className="px-4 py-3 font-medium">{t.subject}</td>
                        <td className="px-4 py-3 capitalize">{t.class_type} · {t.section}</td>
                        <td className="px-4 py-3 text-gray-600">{t.teacher_name || '—'}</td>
                        <td className="px-4 py-3 text-gray-600">{t.room || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === 'assignments' && (
          <div>
            <h1 className="text-2xl font-bold text-[#142B4A] mb-4">Assignments</h1>
            {childExtra.error && <p className="text-red-600 text-sm mb-3">{childExtra.error}</p>}
            {childExtra.loading ? <div className="bg-white rounded-xl p-10 text-center text-gray-400">Loading assignments...</div> : childExtra.assignments.length === 0 ? (
              <div className="bg-white rounded-xl p-10 text-center text-gray-400">No assignments found</div>
            ) : (
              <div className="space-y-3">
                {childExtra.assignments.map(a => (
                  <div key={a.id} className="bg-white rounded-xl shadow-sm p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-[#142B4A]">{a.title}</h3>
                      <p className="text-xs text-gray-500">{a.subject} · Due {new Date(a.due_at).toLocaleDateString()} · Max {a.max_marks}</p>
                      {a.feedback && <p className="text-xs text-[#B5541A] mt-1">Feedback: {a.feedback}</p>}
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700 capitalize self-start sm:self-center">
                      {a.submission_status || 'pending'}{a.marks_obtained !== null && a.marks_obtained !== undefined ? ` (${a.marks_obtained}/${a.max_marks})` : ''}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'services' && (
          <div>
            <h1 className="text-2xl font-bold text-[#142B4A] mb-4">Service Requests</h1>
            {childExtra.error && <p className="text-red-600 text-sm mb-3">{childExtra.error}</p>}
            {childExtra.loading ? <div className="bg-white rounded-xl p-10 text-center text-gray-400">Loading requests...</div> : childExtra.services.length === 0 ? (
              <div className="bg-white rounded-xl p-10 text-center text-gray-400">No service requests</div>
            ) : (
              <div className="space-y-3">
                {childExtra.services.map(s => (
                  <div key={s.id} className="bg-white rounded-xl shadow-sm p-4 flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-[#142B4A]">{s.title}</h3>
                      <p className="text-xs text-gray-500 capitalize">{s.service_type.replace('_', ' ')} · {new Date(s.created_at).toLocaleDateString()}</p>
                      {s.review_remarks && <p className="text-xs text-[#B5541A] mt-1">Remarks: {s.review_remarks}</p>}
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700 capitalize">{s.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'notifications' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-2xl font-bold text-[#142B4A]">Notifications ({unreadCount} unread)</h1>
              {unreadCount > 0 && (
                <button onClick={markAllAsRead} className="inline-flex items-center gap-1 text-xs font-medium text-[#7B1113] hover:underline">
                  <CheckCheck size={14} /> Mark all read
                </button>
              )}
            </div>
            {notifications.length === 0 ? (
              <div className="bg-white rounded-xl p-10 text-center text-gray-400">No notifications</div>
            ) : (
              <div className="space-y-2.5">
                {notifications.map(n => (
                  <div key={n.id} className={`bg-white rounded-xl p-4 shadow-sm flex items-start justify-between gap-3 ${n.is_read ? '' : 'border-l-4 border-[#B5541A]'}`}>
                    <div>
                      <h4 className="font-semibold text-sm text-[#142B4A]">{n.title}</h4>
                      <p className="text-xs text-gray-600 mt-0.5">{n.message}</p>
                      <p className="text-xs text-gray-400 mt-1">{new Date(n.created_at).toLocaleString()}</p>
                    </div>
                    {!n.is_read && (
                      <button onClick={() => markAsRead(n.id)} className="inline-flex items-center gap-1 text-xs text-[#7B1113] hover:underline flex-shrink-0">
                        <Check size={13} /> Mark read
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        {tab === 'ai' && <SmartCampusAIHub role="parent" studentId={activeChildId} />}
        {tab === 'campus_hub' && <SmartCampusHubTab role="parent" />}
      </main>
    </MainLayout>
  )
}
