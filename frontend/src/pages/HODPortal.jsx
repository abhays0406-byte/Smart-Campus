import { useState, useEffect } from 'react'
import Navbar from '../layouts/Navbar'
import API from '../services/api'
import { BarChart2, Users, GraduationCap, FileText, Bell, LogOut, AlertTriangle, Menu } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'

export default function HODPortal() {
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [semFilter, setSemFilter] = useState('all')

  useEffect(() => {
    API.get('/portal/hod').then(r => setData(r.data)).catch(() => {})
  }, [])

  const logout = () => { localStorage.clear(); navigate('/login') }

  const tabs = [
    { key: 'dashboard', label: 'Dashboard', icon: BarChart2 },
    { key: 'students', label: 'Students', icon: GraduationCap },
    { key: 'teachers', label: 'Teachers', icon: Users },
    { key: 'attendance', label: 'Attendance Report', icon: BarChart2 },
    { key: 'lowattendance', label: 'Low Attendance', icon: AlertTriangle },
    { key: 'exams', label: 'Examinations', icon: FileText },
    { key: 'notices', label: 'Notices', icon: Bell },
  ]

  if (!data) return <div className="flex h-screen items-center justify-center bg-[#F5F7FA]"><div className="text-[#142B4A] font-medium">Loading...</div></div>

  const filteredStudents = semFilter === 'all' ? data.students : data.students.filter(s => s.semester == semFilter)
  const lowAttStudents = data.students.filter(s => s.attendance_pct !== null && parseFloat(s.attendance_pct) < 75)
  const subjectChartData = data.subjectAttendance.map(s => ({
    subject: s.subject.length > 10 ? s.subject.slice(0, 10) + '..' : s.subject,
    percentage: parseFloat(s.percentage) || 0
  }))

  return (
    <div className="flex h-screen bg-[#F5F7FA] overflow-hidden">
      {sidebarOpen && <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />}
      <aside className={`${sidebarOpen ? 'w-64' : 'w-0 overflow-hidden'} transition-all duration-300 bg-[#142B4A] flex flex-col flex-shrink-0 fixed lg:static h-full z-50 lg:z-auto`}>
        <div className="px-6 py-5 border-b border-white/10">
          <h1 className="text-white font-bold text-lg">SMART CAMPUS</h1>
          <p className="text-white/40 text-xs mt-0.5">HOD Portal</p>
        </div>
        <div className="px-4 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#14B8A6] flex items-center justify-center text-white font-bold">{user.name?.[0]}</div>
            <div>
              <p className="text-white text-sm font-medium">{user.name}</p>
              <p className="text-white/40 text-xs">{data.profile.dept_code} · HOD</p>
            </div>
          </div>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => { setTab(key); if (window.innerWidth < 1024) setSidebarOpen(false) }}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm w-full transition-colors ${tab === key ? 'bg-[#14B8A6] text-white font-medium' : 'text-white/60 hover:bg-white/10 hover:text-white'}`}>
              <Icon size={18} />{label}
              {key === 'lowattendance' && data.stats.low_attendance > 0 && (
                <span className="ml-auto bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-full">{data.stats.low_attendance}</span>
              )}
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
        <header className="h-16 bg-white border-b border-gray-200 px-6 flex items-center justify-between flex-shrink-0">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-gray-500 hover:text-[#142B4A]"><Menu size={22} /></button>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-full bg-[#142B4A] flex items-center justify-center text-white text-sm font-semibold">{user?.name?.[0]}</div>
            <div className="hidden sm:block">
              <p className="text-sm font-medium text-[#142B4A] leading-tight">{user?.name}</p>
              <p className="text-xs text-gray-400 leading-tight">HOD</p>
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 md:p-6">

          {/* DASHBOARD */}
          {tab === 'dashboard' && (
            <>
              <div className="mb-6">
                <h1 className="text-2xl font-bold text-[#142B4A]">{data.profile.department}</h1>
                <p className="text-gray-500 text-sm mt-0.5">HOD Dashboard</p>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-white rounded-xl shadow-sm p-5">
                  <p className="text-gray-500 text-xs">Total Students</p>
                  <p className="text-3xl font-bold text-[#142B4A] mt-1">{data.stats.students}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-5">
                  <p className="text-gray-500 text-xs">Total Teachers</p>
                  <p className="text-3xl font-bold text-[#14B8A6] mt-1">{data.stats.teachers}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-5">
                  <p className="text-gray-500 text-xs">Avg Attendance</p>
                  <p className={`text-3xl font-bold mt-1 ${data.stats.attendance >= 75 ? 'text-green-600' : 'text-red-500'}`}>{data.stats.attendance}%</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-5">
                  <p className="text-gray-500 text-xs">Low Attendance</p>
                  <p className="text-3xl font-bold text-red-500 mt-1">{data.stats.low_attendance}</p>
                  <p className="text-xs text-gray-400 mt-1">students &lt;75%</p>
                </div>
              </div>

              {subjectChartData.length > 0 && (
                <div className="bg-white rounded-xl shadow-sm p-5 mb-5">
                  <h2 className="font-semibold text-[#142B4A] mb-4">Subject-wise Attendance</h2>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={subjectChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                      <Tooltip formatter={v => `${v}%`} />
                      <Bar dataKey="percentage" radius={[6, 6, 0, 0]}>
                        {subjectChartData.map((e, i) => <Cell key={i} fill={e.percentage >= 75 ? '#16A34A' : '#EF4444'} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              <div className="bg-white rounded-xl shadow-sm p-5">
                <h2 className="font-semibold text-[#142B4A] mb-4">Recent Notices</h2>
                {data.notices.length === 0 ? <p className="text-gray-400 text-sm">No notices</p> : (
                  <div className="space-y-3">
                    {data.notices.map(n => (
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

          {/* STUDENTS */}
          {tab === 'students' && (
            <>
              <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-bold text-[#142B4A]">Students ({filteredStudents.length})</h1>
                <select value={semFilter} onChange={e => setSemFilter(e.target.value)}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                  <option value="all">All Semesters</option>
                  {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Sem {s}</option>)}
                </select>
              </div>
              <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-[#F5F7FA] border-b border-gray-200">
                    <tr>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">#</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Name</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Roll No</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Sem</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Section</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Attendance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredStudents.map((s, i) => (
                      <tr key={s.id} className="hover:bg-[#F5F7FA]">
                        <td className="px-5 py-3 text-gray-400">{i + 1}</td>
                        <td className="px-5 py-3 font-medium text-[#142B4A]">{s.name}</td>
                        <td className="px-5 py-3 font-mono text-[#14B8A6]">{s.roll_number}</td>
                        <td className="px-5 py-3 text-gray-600">{s.semester}</td>
                        <td className="px-5 py-3 text-gray-600">{s.section}</td>
                        <td className="px-5 py-3">
                          {s.attendance_pct !== null ? (
                            <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${parseFloat(s.attendance_pct) >= 75 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                              {s.attendance_pct}%
                            </span>
                          ) : <span className="text-gray-400 text-xs">No data</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredStudents.length === 0 && <p className="text-center text-gray-400 py-10">No students found</p>}
              </div>
            </>
          )}

          {/* TEACHERS */}
          {tab === 'teachers' && (
            <>
              <h1 className="text-2xl font-bold text-[#142B4A] mb-6">Teachers ({data.teachers.length})</h1>

              {/* Today's live attendance status */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
                <div className="bg-white rounded-xl shadow-sm p-4">
                  <p className="text-gray-500 text-xs">Total Teachers</p>
                  <p className="text-2xl font-bold text-[#142B4A] mt-1">{data.teachers.length}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-4">
                  <p className="text-gray-500 text-xs">Marked Today</p>
                  <p className="text-2xl font-bold text-green-600 mt-1">{data.teachers.filter(t => parseInt(t.today_marked) > 0).length}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-4">
                  <p className="text-gray-500 text-xs">Pending Today</p>
                  <p className="text-2xl font-bold text-yellow-500 mt-1">{data.teachers.filter(t => parseInt(t.today_marked) === 0).length}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-4">
                  <p className="text-gray-500 text-xs">Total Classes (30d)</p>
                  <p className="text-2xl font-bold text-[#14B8A6] mt-1">{data.teachers.reduce((a, t) => a + parseInt(t.monthly_classes || 0), 0)}</p>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-[#F5F7FA] border-b border-gray-200">
                    <tr>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">#</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Name</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Employee ID</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Designation</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Total Classes</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">This Month</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Today</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {data.teachers.map((t, i) => (
                      <tr key={t.id} className="hover:bg-[#F5F7FA]">
                        <td className="px-5 py-3 text-gray-400">{i + 1}</td>
                        <td className="px-5 py-3">
                          <p className="font-medium text-[#142B4A]">{t.name}</p>
                          <p className="text-xs text-gray-400">{t.email}</p>
                        </td>
                        <td className="px-5 py-3 font-mono text-[#14B8A6]">{t.employee_id}</td>
                        <td className="px-5 py-3 text-gray-600">{t.designation}</td>
                        <td className="px-5 py-3 text-gray-600">{t.classes_taken || 0}</td>
                        <td className="px-5 py-3 text-gray-600">{t.monthly_classes || 0}</td>
                        <td className="px-5 py-3">
                          {parseInt(t.today_marked) > 0
                            ? <span className="bg-green-100 text-green-700 px-2.5 py-1 rounded-full text-xs font-medium">✓ Marked</span>
                            : <span className="bg-yellow-100 text-yellow-700 px-2.5 py-1 rounded-full text-xs font-medium">Pending</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {data.teachers.length === 0 && <p className="text-center text-gray-400 py-10">No teachers found</p>}
              </div>
            </>
          )}

          {/* ATTENDANCE REPORT */}
          {tab === 'attendance' && (
            <>
              <h1 className="text-2xl font-bold text-[#142B4A] mb-6">Attendance Report</h1>
              {subjectChartData.length > 0 && (
                <div className="bg-white rounded-xl shadow-sm p-5 mb-5">
                  <h2 className="font-semibold text-[#142B4A] mb-4">Subject-wise Overview</h2>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={subjectChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                      <Tooltip formatter={v => `${v}%`} />
                      <Bar dataKey="percentage" radius={[6, 6, 0, 0]}>
                        {subjectChartData.map((e, i) => <Cell key={i} fill={e.percentage >= 75 ? '#16A34A' : '#EF4444'} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
              <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-[#F5F7FA] border-b border-gray-200">
                    <tr>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Subject</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Semester</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Present</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Total</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Avg %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {data.subjectAttendance.map((a, i) => (
                      <tr key={i} className="hover:bg-[#F5F7FA]">
                        <td className="px-5 py-3 font-medium text-[#142B4A]">{a.subject}</td>
                        <td className="px-5 py-3 text-gray-600">Sem {a.semester}</td>
                        <td className="px-5 py-3 text-green-600">{a.present}</td>
                        <td className="px-5 py-3 text-gray-600">{a.total}</td>
                        <td className="px-5 py-3">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${parseFloat(a.percentage) >= 75 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                            {a.percentage}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {data.subjectAttendance.length === 0 && <p className="text-center text-gray-400 py-10">No attendance data</p>}
              </div>
            </>
          )}

          {/* LOW ATTENDANCE */}
          {tab === 'lowattendance' && (
            <>
              <div className="flex items-center gap-3 mb-6">
                <AlertTriangle className="text-red-500" size={24} />
                <h1 className="text-2xl font-bold text-[#142B4A]">Low Attendance Students ({lowAttStudents.length})</h1>
              </div>
              {lowAttStudents.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm p-10 text-center">
                  <p className="text-green-600 font-semibold">All students have attendance above 75%</p>
                </div>
              ) : (
                <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-red-50 border-b border-red-100">
                      <tr>
                        <th className="text-left px-5 py-3 text-gray-500 font-medium">#</th>
                        <th className="text-left px-5 py-3 text-gray-500 font-medium">Name</th>
                        <th className="text-left px-5 py-3 text-gray-500 font-medium">Roll No</th>
                        <th className="text-left px-5 py-3 text-gray-500 font-medium">Sem</th>
                        <th className="text-left px-5 py-3 text-gray-500 font-medium">Section</th>
                        <th className="text-left px-5 py-3 text-gray-500 font-medium">Attendance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {lowAttStudents.sort((a,b) => parseFloat(a.attendance_pct) - parseFloat(b.attendance_pct)).map((s, i) => (
                        <tr key={s.id} className="hover:bg-red-50">
                          <td className="px-5 py-3 text-gray-400">{i + 1}</td>
                          <td className="px-5 py-3 font-medium text-[#142B4A]">{s.name}</td>
                          <td className="px-5 py-3 font-mono text-[#14B8A6]">{s.roll_number}</td>
                          <td className="px-5 py-3 text-gray-600">{s.semester}</td>
                          <td className="px-5 py-3 text-gray-600">{s.section}</td>
                          <td className="px-5 py-3">
                            <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-600">
                              {s.attendance_pct}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {/* EXAMS */}
          {tab === 'exams' && (
            <>
              <h1 className="text-2xl font-bold text-[#142B4A] mb-6">Examinations</h1>
              <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-[#F5F7FA] border-b border-gray-200">
                    <tr>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Title</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Subject</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Sem</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Date</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Max Marks</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Type</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {data.exams.map((e, i) => (
                      <tr key={i} className="hover:bg-[#F5F7FA]">
                        <td className="px-5 py-3 font-medium text-[#142B4A]">{e.title}</td>
                        <td className="px-5 py-3 text-gray-600">{e.subject}</td>
                        <td className="px-5 py-3 text-gray-600">Sem {e.semester}</td>
                        <td className="px-5 py-3 text-gray-600">{new Date(e.exam_date).toLocaleDateString()}</td>
                        <td className="px-5 py-3 text-gray-600">{e.max_marks}</td>
                        <td className="px-5 py-3 capitalize">
                          <span className="bg-[#142B4A]/10 text-[#142B4A] px-2.5 py-1 rounded-full text-xs font-medium">{e.exam_type}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {data.exams.length === 0 && <p className="text-center text-gray-400 py-10">No exams found</p>}
              </div>
            </>
          )}

          {/* NOTICES */}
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
