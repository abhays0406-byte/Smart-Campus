import { useState, useEffect } from 'react'
import API from '../services/api'
import { LogOut, BarChart2, Users, GraduationCap, TrendingUp, IndianRupee, Menu, BookOpen, FileText, Bell, ClipboardList } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'

export default function DirectorDashboard() {
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [deptFilter, setDeptFilter] = useState('all')

  useEffect(() => {
    API.get('/portal/director').then(r => setData(r.data)).catch(() => {
      setData({ stats: { total_students: 0, total_teachers: 0, attendance: 0, fees_collected: 0 }, departments: [], recentExams: [], notices: [], teachers: [] })
    })
  }, [])

  const logout = () => { localStorage.clear(); navigate('/login') }

  const tabs = [
    { key: 'dashboard', label: 'Dashboard', icon: BarChart2 },
    { key: 'departments', label: 'Departments', icon: BookOpen },
    { key: 'teachers', label: 'Teachers', icon: Users },
    { key: 'fees', label: 'Fees Overview', icon: IndianRupee },
    { key: 'exams', label: 'Examinations', icon: FileText },
    { key: 'notices', label: 'Notices', icon: Bell },
    { key: 'reports', label: 'Reports', icon: ClipboardList },
  ]

  if (!data) return <div className="flex h-screen items-center justify-center bg-[#F5F7FA]"><div className="text-[#142B4A] font-medium">Loading...</div></div>

  const deptChartData = data.departments.map(d => ({
    name: d.code, students: parseInt(d.students), teachers: parseInt(d.teachers), attendance: parseFloat(d.attendance) || 0
  }))

  const filteredTeachers = deptFilter === 'all' ? data.teachers : data.teachers.filter(t => t.dept_code === deptFilter)
  const todayMarked = data.teachers.filter(t => parseInt(t.today_marked) > 0).length

  const exportCSV = (type) => {
    let csv = '', filename = ''
    if (type === 'attendance') {
      csv = 'Department,Attendance%\n' + data.departments.map(d => `${d.name},${d.attendance || 0}`).join('\n')
      filename = 'attendance_report.csv'
    } else if (type === 'teachers') {
      csv = 'Name,EmpID,Department,Designation,Total Classes,This Month,Today\n' +
        data.teachers.map(t => `${t.name},${t.employee_id},${t.dept_code},${t.designation},${t.total_classes||0},${t.monthly_classes||0},${parseInt(t.today_marked)>0?'Marked':'Pending'}`).join('\n')
      filename = 'teachers_report.csv'
    } else if (type === 'fees') {
      csv = 'Department,Fees Collected\n' + data.departments.map(d => `${d.name},${d.fees_collected||0}`).join('\n')
      filename = 'fees_report.csv'
    }
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = filename; a.click()
  }

  return (
    <div className="flex h-screen bg-[#F5F7FA] overflow-hidden">
      {sidebarOpen && <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />}
      <aside className={`${sidebarOpen ? 'w-64' : 'w-0 overflow-hidden'} transition-all duration-300 bg-[#142B4A] flex flex-col flex-shrink-0 fixed lg:static h-full z-50 lg:z-auto`}>
        <div className="px-6 py-5 border-b border-white/10">
          <h1 className="text-white font-bold text-lg">SMART CAMPUS</h1>
          <p className="text-white/40 text-xs mt-0.5">Director Portal</p>
        </div>
        <div className="px-4 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#14B8A6] flex items-center justify-center text-white font-bold">{user.name?.[0]}</div>
            <div>
              <p className="text-white text-sm font-medium">{user.name}</p>
              <p className="text-white/40 text-xs">Director</p>
            </div>
          </div>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => { setTab(key); if (window.innerWidth < 1024) setSidebarOpen(false) }}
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
        <header className="h-16 bg-white border-b border-gray-200 px-6 flex items-center justify-between flex-shrink-0">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-gray-500 hover:text-[#142B4A]"><Menu size={22} /></button>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-full bg-[#142B4A] flex items-center justify-center text-white text-sm font-semibold">{user?.name?.[0]}</div>
            <div className="hidden sm:block">
              <p className="text-sm font-medium text-[#142B4A] leading-tight">{user?.name}</p>
              <p className="text-xs text-gray-400 leading-tight">Director</p>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-6">

          {/* DASHBOARD */}
          {tab === 'dashboard' && (
            <>
              <div className="mb-6">
                <h1 className="text-2xl font-bold text-[#142B4A]">Director Dashboard</h1>
                <p className="text-gray-500 text-sm mt-0.5">College-wide overview</p>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                {[
                  { label: 'Total Students', value: data.stats.total_students, icon: GraduationCap, color: 'bg-[#142B4A]' },
                  { label: 'Total Teachers', value: data.stats.total_teachers, icon: Users, color: 'bg-[#14B8A6]' },
                  { label: 'Attendance', value: `${data.stats.attendance}%`, icon: TrendingUp, color: 'bg-[#F59E0B]' },
                  { label: 'Fees Collected', value: `₹${Number(data.stats.fees_collected).toLocaleString()}`, icon: IndianRupee, color: 'bg-[#16A34A]' },
                ].map(({ label, value, icon: Icon, color }) => (
                  <div key={label} className="bg-white rounded-xl shadow-sm p-5 flex items-center gap-3">
                    <div className={`w-11 h-11 rounded-xl ${color} flex items-center justify-center flex-shrink-0`}>
                      <Icon size={20} className="text-white" />
                    </div>
                    <div>
                      <p className="text-gray-500 text-xs">{label}</p>
                      <p className="text-xl font-bold text-[#142B4A]">{value}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
                <div className="bg-white rounded-xl shadow-sm p-5">
                  <h2 className="font-semibold text-[#142B4A] mb-4">Dept-wise Students</h2>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={deptChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="students" fill="#142B4A" radius={[6,6,0,0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-5">
                  <h2 className="font-semibold text-[#142B4A] mb-4">Dept-wise Attendance</h2>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={deptChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis domain={[0,100]} unit="%" tick={{ fontSize: 12 }} />
                      <Tooltip formatter={v => `${v}%`} />
                      <Bar dataKey="attendance" radius={[6,6,0,0]}>
                        {deptChartData.map((e, i) => <Cell key={i} fill={e.attendance >= 75 ? '#16A34A' : '#EF4444'} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              {/* Teacher live attendance summary */}
              <div className="bg-white rounded-xl shadow-sm p-5">
                <h2 className="font-semibold text-[#142B4A] mb-4">Today's Teacher Attendance</h2>
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center p-4 bg-[#F5F7FA] rounded-xl">
                    <p className="text-2xl font-bold text-[#142B4A]">{data.teachers.length}</p>
                    <p className="text-xs text-gray-500 mt-1">Total Teachers</p>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-xl">
                    <p className="text-2xl font-bold text-green-600">{todayMarked}</p>
                    <p className="text-xs text-gray-500 mt-1">Marked Today</p>
                  </div>
                  <div className="text-center p-4 bg-yellow-50 rounded-xl">
                    <p className="text-2xl font-bold text-yellow-600">{data.teachers.length - todayMarked}</p>
                    <p className="text-xs text-gray-500 mt-1">Pending</p>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* DEPARTMENTS */}
          {tab === 'departments' && (
            <>
              <h1 className="text-2xl font-bold text-[#142B4A] mb-6">Department Overview</h1>
              <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-[#F5F7FA] border-b border-gray-200">
                    <tr>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Department</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Students</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Teachers</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Attendance (30d)</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Fees Collected</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {data.departments.map((d, i) => (
                      <tr key={i} className="hover:bg-[#F5F7FA]">
                        <td className="px-5 py-3">
                          <p className="font-medium text-[#142B4A]">{d.name}</p>
                          <p className="text-xs text-gray-400">{d.code}</p>
                        </td>
                        <td className="px-5 py-3 text-gray-600">{d.students}</td>
                        <td className="px-5 py-3 text-gray-600">{d.teachers}</td>
                        <td className="px-5 py-3">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${parseFloat(d.attendance) >= 75 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                            {d.attendance || 0}%
                          </span>
                        </td>
                        <td className="px-5 py-3 text-gray-600">₹{Number(d.fees_collected || 0).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* TEACHERS */}
          {tab === 'teachers' && (
            <>
              <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-bold text-[#142B4A]">Teachers ({filteredTeachers.length})</h1>
                <select value={deptFilter} onChange={e => setDeptFilter(e.target.value)}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                  <option value="all">All Departments</option>
                  {data.departments.map(d => <option key={d.code} value={d.code}>{d.code}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
                <div className="bg-white rounded-xl shadow-sm p-4 text-center">
                  <p className="text-2xl font-bold text-[#142B4A]">{data.teachers.length}</p>
                  <p className="text-xs text-gray-500 mt-1">Total</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-4 text-center">
                  <p className="text-2xl font-bold text-green-600">{todayMarked}</p>
                  <p className="text-xs text-gray-500 mt-1">Marked Today</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-4 text-center">
                  <p className="text-2xl font-bold text-yellow-500">{data.teachers.length - todayMarked}</p>
                  <p className="text-xs text-gray-500 mt-1">Pending Today</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-4 text-center">
                  <p className="text-2xl font-bold text-[#14B8A6]">{data.teachers.reduce((a, t) => a + parseInt(t.monthly_classes || 0), 0)}</p>
                  <p className="text-xs text-gray-500 mt-1">Classes (30d)</p>
                </div>
              </div>
              <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-[#F5F7FA] border-b border-gray-200">
                    <tr>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">#</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Name</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Emp ID</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Dept</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Designation</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Total</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">30d</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Today</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredTeachers.map((t, i) => (
                      <tr key={t.id} className="hover:bg-[#F5F7FA]">
                        <td className="px-5 py-3 text-gray-400">{i + 1}</td>
                        <td className="px-5 py-3">
                          <p className="font-medium text-[#142B4A]">{t.name}</p>
                          <p className="text-xs text-gray-400">{t.email}</p>
                        </td>
                        <td className="px-5 py-3 font-mono text-[#14B8A6]">{t.employee_id}</td>
                        <td className="px-5 py-3"><span className="bg-[#142B4A]/10 text-[#142B4A] px-2 py-0.5 rounded text-xs">{t.dept_code}</span></td>
                        <td className="px-5 py-3 text-gray-600">{t.designation}</td>
                        <td className="px-5 py-3 text-gray-600">{t.total_classes || 0}</td>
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
              </div>
            </>
          )}

          {/* FEES */}
          {tab === 'fees' && (
            <>
              <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-bold text-[#142B4A]">Fees Overview</h1>
                <button onClick={() => exportCSV('fees')} className="bg-[#142B4A] text-white px-4 py-2 rounded-lg text-sm">Export CSV</button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                <div className="bg-white rounded-xl shadow-sm p-5">
                  <p className="text-gray-500 text-xs">Total Collected</p>
                  <p className="text-3xl font-bold text-green-600 mt-1">₹{Number(data.stats.fees_collected).toLocaleString()}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-5">
                  <p className="text-gray-500 text-xs">Departments</p>
                  <p className="text-3xl font-bold text-[#142B4A] mt-1">{data.departments.length}</p>
                </div>
              </div>
              <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-[#F5F7FA] border-b border-gray-200">
                    <tr>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Department</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Students</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Fees Collected</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {data.departments.map((d, i) => (
                      <tr key={i} className="hover:bg-[#F5F7FA]">
                        <td className="px-5 py-3 font-medium text-[#142B4A]">{d.name} <span className="text-xs text-gray-400">({d.code})</span></td>
                        <td className="px-5 py-3 text-gray-600">{d.students}</td>
                        <td className="px-5 py-3 text-green-600 font-medium">₹{Number(d.fees_collected || 0).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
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
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Dept</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Sem</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Date</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Type</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {data.recentExams.map((e, i) => (
                      <tr key={i} className="hover:bg-[#F5F7FA]">
                        <td className="px-5 py-3 font-medium text-[#142B4A]">{e.title}</td>
                        <td className="px-5 py-3 text-gray-600">{e.subject}</td>
                        <td className="px-5 py-3"><span className="bg-[#142B4A]/10 text-[#142B4A] px-2 py-0.5 rounded text-xs">{e.dept_code}</span></td>
                        <td className="px-5 py-3 text-gray-600">Sem {e.semester}</td>
                        <td className="px-5 py-3 text-gray-600">{new Date(e.exam_date).toLocaleDateString()}</td>
                        <td className="px-5 py-3 capitalize text-gray-600">{e.exam_type}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {data.recentExams.length === 0 && <p className="text-center text-gray-400 py-6">No exams</p>}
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
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="font-semibold text-[#142B4A]">{n.title}</h3>
                      <span className="text-xs text-gray-400 capitalize bg-gray-100 px-2 py-0.5 rounded">{n.target_role}</span>
                    </div>
                    <p className="text-gray-600 text-sm mt-1">{n.content}</p>
                    <p className="text-gray-400 text-xs mt-2">{new Date(n.created_at).toLocaleDateString()}</p>
                  </div>
                ))}
                {data.notices.length === 0 && <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-400">No notices</div>}
              </div>
            </>
          )}

          {/* REPORTS */}
          {tab === 'reports' && (
            <>
              <h1 className="text-2xl font-bold text-[#142B4A] mb-6">Reports</h1>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {[
                  { title: 'Attendance Report', desc: 'Department-wise attendance summary', type: 'attendance', color: 'bg-blue-50 border-blue-200' },
                  { title: 'Teacher Report', desc: 'Teacher-wise classes & attendance', type: 'teachers', color: 'bg-green-50 border-green-200' },
                  { title: 'Fees Report', desc: 'Department-wise fees collected', type: 'fees', color: 'bg-yellow-50 border-yellow-200' },
                ].map(r => (
                  <div key={r.type} className={`bg-white rounded-xl shadow-sm p-6 border ${r.color}`}>
                    <h3 className="font-semibold text-[#142B4A] mb-2">{r.title}</h3>
                    <p className="text-gray-500 text-sm mb-4">{r.desc}</p>
                    <button onClick={() => exportCSV(r.type)}
                      className="w-full bg-[#142B4A] hover:bg-[#1a3a63] text-white py-2 rounded-lg text-sm font-medium transition-colors">
                      Download CSV
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

        </main>
      </div>
    </div>
  )
}
