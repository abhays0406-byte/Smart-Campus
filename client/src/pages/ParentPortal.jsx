import { useState, useEffect } from 'react'
import API from '../services/api'
import { Users, ClipboardList, FileText, IndianRupee, Bell, LogOut, Menu, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'

export default function ParentPortal() {
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [selectedChild, setSelectedChild] = useState(0)

  useEffect(() => {
    API.get('/portal/parent').then(r => setData(r.data)).catch(() => {})
  }, [])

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

  const attendanceChartData = child.attendance.map(a => ({
    subject: a.subject.length > 8 ? a.subject.slice(0, 8) + '..' : a.subject,
    percentage: parseFloat(a.percentage) || 0
  }))

  const tabs = [
    { key: 'dashboard', label: 'Dashboard', icon: Users },
    { key: 'attendance', label: 'Attendance', icon: ClipboardList },
    { key: 'results', label: 'Results', icon: FileText },
    { key: 'fees', label: 'Fees', icon: IndianRupee },
    { key: 'notices', label: 'Notices', icon: Bell },
  ]

  return (
    <div className="flex h-screen bg-[#F5F7FA] overflow-hidden">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-64' : 'w-0 overflow-hidden'} transition-all duration-300 bg-[#142B4A] flex flex-col flex-shrink-0`}>
        <div className="px-6 py-5 border-b border-white/10">
          <h1 className="text-white font-bold text-lg">SMART CAMPUS</h1>
          <p className="text-white/40 text-xs mt-0.5">Parent Portal</p>
        </div>
        <div className="px-4 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#14B8A6] flex items-center justify-center text-white font-bold">{user.name?.[0]}</div>
            <div>
              <p className="text-white text-sm font-medium">{user.name}</p>
              <p className="text-white/40 text-xs">Parent</p>
            </div>
          </div>
        </div>

        {/* Child selector */}
        {data.children.length > 1 && (
          <div className="px-4 py-3 border-b border-white/10">
            <p className="text-white/40 text-xs mb-2">Select Child</p>
            {data.children.map((c, i) => (
              <button key={i} onClick={() => setSelectedChild(i)}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm mb-1 transition-colors ${selectedChild === i ? 'bg-[#14B8A6] text-white' : 'text-white/60 hover:bg-white/10'}`}>
                {c.name}
              </button>
            ))}
          </div>
        )}

        <nav className="flex-1 px-3 py-4 space-y-1">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setTab(key)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm w-full transition-colors ${tab === key ? 'bg-[#14B8A6] text-white font-medium' : 'text-white/60 hover:bg-white/10 hover:text-white'}`}>
              <Icon size={18} />{label}
            </button>
          ))}
        </nav>
        <div className="px-3 py-4 border-t border-white/10">
          <button onClick={logout} className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-white/60 hover:bg-white/10 hover:text-white w-full">
            <LogOut size={18} />Logout
          </button>
        </div>
      </aside>

      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Simple Header */}
        <header className="h-16 bg-white border-b border-gray-200 px-6 flex items-center justify-between flex-shrink-0">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-gray-500 hover:text-[#142B4A] lg:hidden">
            <Menu size={22} />
          </button>
          <div className="flex items-center gap-2 ml-auto">
            <div className="w-9 h-9 rounded-full bg-[#142B4A] flex items-center justify-center text-white text-sm font-semibold">
              {user?.name?.[0] || 'P'}
            </div>
            <div className="hidden sm:block">
              <p className="text-sm font-medium text-[#142B4A] leading-tight">{user?.name}</p>
              <p className="text-xs text-gray-400 leading-tight">Parent</p>
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 md:p-6">

          {tab === 'dashboard' && (
            <>
              <div className="mb-6">
                <h1 className="text-xl md:text-2xl font-bold text-[#142B4A]">{child.name}</h1>
                <p className="text-gray-500 text-sm mt-0.5">{child.dept_code} · Sem {child.semester} · Section {child.section} · {child.roll_number}</p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-white rounded-xl shadow-sm p-4">
                  <p className="text-gray-500 text-xs">Attendance</p>
                  <p className={`text-2xl font-bold mt-1 ${overallAttendance >= 75 ? 'text-green-600' : 'text-red-500'}`}>{overallAttendance}%</p>
                  {overallAttendance < 75 && <p className="text-red-400 text-xs mt-1">⚠ Low</p>}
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

              {/* Attendance Chart */}
              {attendanceChartData.length > 0 && (
                <div className="bg-white rounded-xl shadow-sm p-5 mb-5">
                  <h2 className="font-semibold text-[#142B4A] mb-4">Subject-wise Attendance</h2>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={attendanceChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                      <Tooltip formatter={v => `${v}%`} />
                      <Bar dataKey="percentage" radius={[6, 6, 0, 0]}>
                        {attendanceChartData.map((e, i) => <Cell key={i} fill={e.percentage >= 75 ? '#16A34A' : '#EF4444'} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Recent Notices */}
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
              <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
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
                    {child.attendance.map((a, i) => (
                      <tr key={i} className="hover:bg-[#F5F7FA]">
                        <td className="px-5 py-3 font-medium text-[#142B4A]">{a.subject}</td>
                        <td className="px-5 py-3 text-green-600">{a.present}</td>
                        <td className="px-5 py-3 text-gray-600">{a.total}</td>
                        <td className="px-5 py-3">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${a.percentage >= 75 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>{a.percentage}%</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {child.attendance.length === 0 && <p className="text-center text-gray-400 py-10">No records</p>}
              </div>
            </>
          )}

          {tab === 'results' && (
            <>
              <h1 className="text-2xl font-bold text-[#142B4A] mb-6">{child.name} — Results</h1>
              <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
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
                        <td className="px-5 py-3">
                          {e.marks_obtained != null
                            ? <span className="font-semibold text-[#142B4A]">{e.marks_obtained}/{e.max_marks}</span>
                            : <span className="text-gray-400 text-xs">Pending</span>}
                        </td>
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
              <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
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
                        <td className="px-5 py-3">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${f.pending <= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                            {f.pending <= 0 ? 'Paid' : 'Pending'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {child.fees.length === 0 && <p className="text-center text-gray-400 py-10">No fee records</p>}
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
        </main>
      </div>
    </div>
  )
}
