import { useState, useEffect } from 'react'
import Navbar from '../layouts/Navbar'
import API from '../services/api'
import { GraduationCap, ClipboardList, Calendar, IndianRupee, Bell, LogOut } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import {
  RadialBarChart, RadialBar, Legend, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell
} from 'recharts'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export default function StudentPortal() {
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(true)

  useEffect(() => {
    API.get('/portal/student').then(r => setData(r.data)).catch(() => {})
  }, [])

  const logout = () => { localStorage.clear(); navigate('/login') }

  if (!data) return (
    <div className="flex h-screen items-center justify-center bg-[#F5F7FA]">
      <div className="text-[#142B4A] font-medium">Loading...</div>
    </div>
  )

  const tabs = [
    { key: 'dashboard', label: 'Dashboard', icon: GraduationCap },
    { key: 'attendance', label: 'Attendance', icon: ClipboardList },
    { key: 'timetable', label: 'Timetable', icon: Calendar },
    { key: 'exams', label: 'Exams & Results', icon: ClipboardList },
    { key: 'fees', label: 'Fees', icon: IndianRupee },
    { key: 'notices', label: 'Notices', icon: Bell },
  ]

  const overallAttendance = data.attendance.length > 0
    ? Math.round(data.attendance.reduce((a, b) => a + parseFloat(b.percentage || 0), 0) / data.attendance.length)
    : 0

  // Attendance chart data
  const attendanceChartData = data.attendance.map(a => ({
    subject: a.subject.length > 8 ? a.subject.slice(0, 8) + '..' : a.subject,
    percentage: parseFloat(a.percentage) || 0,
    present: parseInt(a.present),
    total: parseInt(a.total)
  }))

  // Marks chart data
  const marksChartData = data.exams
    .filter(e => e.marks_obtained != null)
    .map(e => ({
      subject: e.subject.length > 8 ? e.subject.slice(0, 8) + '..' : e.subject,
      obtained: parseFloat(e.marks_obtained),
      max: parseInt(e.max_marks),
      percentage: Math.round(parseFloat(e.marks_obtained) * 100 / parseInt(e.max_marks))
    }))

  return (
    <div className="flex h-screen bg-[#F5F7FA] overflow-hidden">
      <aside className={`${sidebarOpen ? 'w-64' : 'w-0 overflow-hidden'} transition-all duration-300 bg-[#142B4A] flex flex-col flex-shrink-0`}>
        <div className="px-6 py-5 border-b border-white/10">
          <h1 className="text-white font-bold text-lg">SMART CAMPUS</h1>
          <p className="text-white/40 text-xs mt-0.5">Student Portal</p>
        </div>
        <div className="px-4 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#14B8A6] flex items-center justify-center text-white font-bold">{user.name?.[0]}</div>
            <div>
              <p className="text-white text-sm font-medium">{user.name}</p>
              <p className="text-white/40 text-xs">{data.profile.roll_number}</p>
            </div>
          </div>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setTab(key)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm w-full transition-colors ${tab === key ? 'bg-[#14B8A6] text-white font-medium' : 'text-white/60 hover:bg-white/10 hover:text-white'}`}>
              <Icon size={18} />{label}
            </button>
          ))}
        </nav>
        <div className="px-3 py-4 border-t border-white/10">
          <button onClick={logout} className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-white/60 hover:bg-white/10 hover:text-white w-full transition-colors">
            <LogOut size={18} />Logout
          </button>
        </div>
      </aside>

      <div className="flex flex-col flex-1 overflow-hidden">
        <Navbar onToggle={() => setSidebarOpen(!sidebarOpen)} user={user} />
        <main className="flex-1 overflow-y-auto p-6">

          {/* Dashboard Tab */}
          {tab === 'dashboard' && (
            <>
              <div className="mb-6">
                <h1 className="text-2xl font-bold text-[#142B4A]">Welcome, {user.name}!</h1>
                <p className="text-gray-500 text-sm mt-0.5">{data.profile.dept_code} · Sem {data.profile.semester} · Section {data.profile.section}</p>
              </div>

              {/* Stat Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-6">
                <div className="bg-white rounded-xl shadow-sm p-5">
                  <p className="text-gray-500 text-sm">Overall Attendance</p>
                  <p className={`text-3xl font-bold mt-1 ${overallAttendance >= 75 ? 'text-[#16A34A]' : 'text-red-500'}`}>{overallAttendance}%</p>
                  {overallAttendance < 75 && <p className="text-red-400 text-xs mt-1">⚠ Below 75% threshold</p>}
                </div>
                <div className="bg-white rounded-xl shadow-sm p-5">
                  <p className="text-gray-500 text-sm">Upcoming Exams</p>
                  <p className="text-3xl font-bold text-[#142B4A] mt-1">{data.exams.filter(e => new Date(e.exam_date) >= new Date()).length}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-5">
                  <p className="text-gray-500 text-sm">Pending Fees</p>
                  <p className="text-3xl font-bold text-red-500 mt-1">₹{data.fees.reduce((a, b) => a + parseFloat(b.pending || 0), 0).toLocaleString()}</p>
                </div>
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
                {/* Attendance Bar Chart */}
                <div className="bg-white rounded-xl shadow-sm p-5">
                  <h2 className="font-semibold text-[#142B4A] mb-4">Subject-wise Attendance</h2>
                  {attendanceChartData.length === 0 ? (
                    <p className="text-gray-400 text-sm text-center py-10">No attendance data</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={attendanceChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
                        <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(v) => `${v}%`} />
                        <Bar dataKey="percentage" radius={[6, 6, 0, 0]}>
                          {attendanceChartData.map((entry, i) => (
                            <Cell key={i} fill={entry.percentage >= 75 ? '#16A34A' : '#EF4444'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>

                {/* Marks Bar Chart */}
                <div className="bg-white rounded-xl shadow-sm p-5">
                  <h2 className="font-semibold text-[#142B4A] mb-4">Exam Performance</h2>
                  {marksChartData.length === 0 ? (
                    <p className="text-gray-400 text-sm text-center py-10">No results available</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={marksChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(v, name) => [v, name === 'obtained' ? 'Marks Obtained' : 'Max Marks']} />
                        <Bar dataKey="max" fill="#E2E8F0" radius={[6, 6, 0, 0]} name="Max Marks" />
                        <Bar dataKey="obtained" fill="#142B4A" radius={[6, 6, 0, 0]} name="Obtained" />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              {/* Recent Notices */}
              <div className="bg-white rounded-xl shadow-sm p-5">
                <h2 className="font-semibold text-[#142B4A] mb-4">Recent Notices</h2>
                {data.notices.length === 0 ? <p className="text-gray-400 text-sm">No notices</p> : (
                  <div className="space-y-3">
                    {data.notices.map(n => (
                      <div key={n.id} className="border-l-4 border-[#14B8A6] pl-4">
                        <p className="font-medium text-[#142B4A] text-sm">{n.title}</p>
                        <p className="text-gray-500 text-xs mt-0.5">{n.content}</p>
                        <p className="text-gray-400 text-xs mt-1">{new Date(n.created_at).toLocaleDateString()}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* Attendance Tab */}
          {tab === 'attendance' && (
            <>
              <h1 className="text-2xl font-bold text-[#142B4A] mb-6">My Attendance</h1>

              {/* Attendance Chart */}
              {attendanceChartData.length > 0 && (
                <div className="bg-white rounded-xl shadow-sm p-5 mb-5">
                  <h2 className="font-semibold text-[#142B4A] mb-4">Attendance Overview</h2>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={attendanceChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="subject" tick={{ fontSize: 12 }} />
                      <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(v, name) => [name === 'percentage' ? `${v}%` : v, name === 'percentage' ? 'Attendance %' : name === 'present' ? 'Present' : 'Total']} />
                      <Bar dataKey="percentage" radius={[6, 6, 0, 0]} name="percentage">
                        {attendanceChartData.map((entry, i) => (
                          <Cell key={i} fill={entry.percentage >= 75 ? '#16A34A' : '#EF4444'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                  <div className="flex items-center gap-4 mt-2 justify-center">
                    <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-[#16A34A]" /><span className="text-xs text-gray-500">≥75% (Safe)</span></div>
                    <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-red-500" /><span className="text-xs text-gray-500">&lt;75% (Low)</span></div>
                  </div>
                </div>
              )}

              <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-[#F5F7FA] border-b border-gray-200">
                    <tr>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Subject</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Present</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Total</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Percentage</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {data.attendance.map((a, i) => (
                      <tr key={i} className="hover:bg-[#F5F7FA]">
                        <td className="px-5 py-3 font-medium text-[#142B4A]">{a.subject}</td>
                        <td className="px-5 py-3 text-green-600 font-medium">{a.present}</td>
                        <td className="px-5 py-3 text-gray-600">{a.total}</td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-24 bg-gray-200 rounded-full h-1.5">
                              <div className={`h-1.5 rounded-full ${a.percentage >= 75 ? 'bg-green-500' : 'bg-red-500'}`} style={{ width: `${Math.min(a.percentage, 100)}%` }} />
                            </div>
                            <span className="text-sm font-medium">{a.percentage}%</span>
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${a.percentage >= 75 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                            {a.percentage >= 75 ? 'Safe' : 'Low'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {data.attendance.length === 0 && <p className="text-center text-gray-400 py-10">No attendance records</p>}
              </div>
            </>
          )}

          {/* Timetable Tab */}
          {tab === 'timetable' && (
            <>
              <h1 className="text-2xl font-bold text-[#142B4A] mb-6">My Timetable</h1>
              <div className="space-y-3">
                {DAYS.map(day => {
                  const entries = data.timetable.filter(t => t.day === day)
                  return (
                    <div key={day} className="bg-white rounded-xl shadow-sm overflow-hidden">
                      <div className="px-5 py-3 bg-[#142B4A] text-white text-sm font-medium">{day}</div>
                      {entries.length === 0 ? <p className="px-5 py-3 text-gray-400 text-sm">No classes</p> : (
                        <div className="divide-y divide-gray-100">
                          {entries.map(e => (
                            <div key={e.id} className="px-5 py-3 flex items-center gap-4">
                              <span className="text-[#14B8A6] font-medium text-sm w-32 flex-shrink-0">{e.start_time?.slice(0,5)} – {e.end_time?.slice(0,5)}</span>
                              <span className="font-medium text-[#142B4A]">{e.subject}</span>
                              {e.section === 'A-B1' && <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-xs font-medium">B1</span>}
                              {e.section === 'A-B2' && <span className="bg-purple-100 text-purple-700 px-2 py-0.5 rounded text-xs font-medium">B2</span>}
                              {e.room && <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-xs ml-auto">{e.room}</span>}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </>
          )}

          {/* Exams Tab */}
          {tab === 'exams' && (
            <>
              <h1 className="text-2xl font-bold text-[#142B4A] mb-6">Exams & Results</h1>

              {/* Marks Chart */}
              {marksChartData.length > 0 && (
                <div className="bg-white rounded-xl shadow-sm p-5 mb-5">
                  <h2 className="font-semibold text-[#142B4A] mb-4">Marks Overview</h2>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={marksChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="subject" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(v, name) => [v, name === 'obtained' ? 'Marks Obtained' : 'Max Marks']} />
                      <Bar dataKey="max" fill="#E2E8F0" radius={[6, 6, 0, 0]} name="obtained" />
                      <Bar dataKey="obtained" fill="#142B4A" radius={[6, 6, 0, 0]} name="obtained" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-[#F5F7FA] border-b border-gray-200">
                    <tr>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Exam</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Subject</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Date</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Max</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Obtained</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">%</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {data.exams.map((e, i) => {
                      const pct = e.marks_obtained != null ? Math.round(parseFloat(e.marks_obtained) * 100 / parseInt(e.max_marks)) : null
                      return (
                        <tr key={i} className="hover:bg-[#F5F7FA]">
                          <td className="px-5 py-3 font-medium text-[#142B4A]">{e.title}</td>
                          <td className="px-5 py-3 text-gray-600">{e.subject}</td>
                          <td className="px-5 py-3 text-gray-600">{new Date(e.exam_date).toLocaleDateString()}</td>
                          <td className="px-5 py-3 text-gray-600">{e.max_marks}</td>
                          <td className="px-5 py-3">
                            {e.marks_obtained != null
                              ? <span className="font-semibold text-[#142B4A]">{e.marks_obtained}</span>
                              : <span className="text-gray-400 text-xs">Pending</span>}
                          </td>
                          <td className="px-5 py-3">
                            {pct != null && (
                              <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${pct >= 40 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                                {pct}%
                              </span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
                {data.exams.length === 0 && <p className="text-center text-gray-400 py-10">No exams found</p>}
              </div>
            </>
          )}

          {/* Fees Tab */}
          {tab === 'fees' && (
            <>
              <h1 className="text-2xl font-bold text-[#142B4A] mb-6">Fee Status</h1>
              <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-[#F5F7FA] border-b border-gray-200">
                    <tr>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Academic Year</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Total Fee</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Paid</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Pending</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Due Date</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {data.fees.map((f, i) => (
                      <tr key={i} className="hover:bg-[#F5F7FA]">
                        <td className="px-5 py-3 font-medium text-[#142B4A]">{f.academic_year}</td>
                        <td className="px-5 py-3">₹{Number(f.amount).toLocaleString()}</td>
                        <td className="px-5 py-3 text-green-600 font-medium">₹{Number(f.paid).toLocaleString()}</td>
                        <td className="px-5 py-3 text-red-500 font-medium">₹{Number(f.pending).toLocaleString()}</td>
                        <td className="px-5 py-3 text-gray-600">{f.due_date ? new Date(f.due_date).toLocaleDateString() : '—'}</td>
                        <td className="px-5 py-3">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${f.pending <= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                            {f.pending <= 0 ? 'Paid' : 'Pending'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {data.fees.length === 0 && <p className="text-center text-gray-400 py-10">No fee records</p>}
              </div>
            </>
          )}

          {/* Notices Tab */}
          {tab === 'notices' && (
            <>
              <h1 className="text-2xl font-bold text-[#142B4A] mb-6">Notices</h1>
              <div className="space-y-4">
                {data.notices.map(n => (
                  <div key={n.id} className="bg-white rounded-xl shadow-sm p-5 border-l-4 border-[#14B8A6]">
                    <h3 className="font-semibold text-[#142B4A]">{n.title}</h3>
                    <p className="text-gray-600 text-sm mt-1">{n.content}</p>
                    <p className="text-gray-400 text-xs mt-2">{new Date(n.created_at).toLocaleDateString()}</p>
                  </div>
                ))}
                {data.notices.length === 0 && <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-400">No notices</div>}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  )
}
