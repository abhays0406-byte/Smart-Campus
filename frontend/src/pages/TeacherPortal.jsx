import { useState, useEffect } from 'react'
import Navbar from '../layouts/Navbar'
import API from '../services/api'
import { Users, ClipboardList, Calendar, Bell, LogOut, CheckCircle, XCircle, Clock, Save } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export default function TeacherPortal() {
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [students, setStudents] = useState([])
  const [attendance, setAttendance] = useState({})
  const [attFilter, setAttFilter] = useState({ department_id: '', semester: 1, section: 'A', subject: '', date: new Date().toISOString().split('T')[0] })
  const [departments, setDepartments] = useState([])
  const [saved, setSaved] = useState(false)
  const [teacherSubjects, setTeacherSubjects] = useState([])

  useEffect(() => {
    API.get('/portal/teacher').then(r => {
      setData(r.data)
      setAttFilter(f => ({ ...f, department_id: r.data.profile.department_id }))
      // Teacher ke unique subjects timetable se nikalo
      const subjects = [...new Set(r.data.timetable.map(t => t.subject))]
      setTeacherSubjects(subjects)
      if (subjects.length > 0) setAttFilter(f => ({ ...f, subject: subjects[0] }))
    }).catch(() => {})
    API.get('/students/departments').then(r => setDepartments(r.data))
  }, [])

  const logout = () => { localStorage.clear(); navigate('/login') }

  const loadStudents = async () => {
    const res = await API.get('/attendance/students', { params: attFilter })
    setStudents(res.data)
    const init = {}
    res.data.forEach(s => { init[s.id] = 'present' })
    setAttendance(init)
    setSaved(false)
  }

  const saveAttendance = async () => {
    const records = students.map(s => ({ student_id: s.id, status: attendance[s.id] || 'absent' }))
    await API.post('/attendance', { records, ...attFilter })
    setSaved(true)
  }

  const tabs = [
    { key: 'dashboard', label: 'Dashboard', icon: Users },
    { key: 'attendance', label: 'Mark Attendance', icon: ClipboardList },
    { key: 'timetable', label: 'My Timetable', icon: Calendar },
    { key: 'notices', label: 'Notices', icon: Bell },
  ]

  if (!data) return <div className="flex h-screen items-center justify-center bg-[#F5F7FA]"><div className="text-[#142B4A] font-medium">Loading...</div></div>

  return (
    <div className="flex h-screen bg-[#F5F7FA] overflow-hidden">
      <aside className={`${sidebarOpen ? 'w-64' : 'w-0 overflow-hidden'} transition-all duration-300 bg-[#142B4A] flex flex-col flex-shrink-0`}>
        <div className="px-6 py-5 border-b border-white/10">
          <h1 className="text-white font-bold text-lg">SMART CAMPUS</h1>
          <p className="text-white/40 text-xs mt-0.5">Teacher Portal</p>
        </div>
        <div className="px-4 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#14B8A6] flex items-center justify-center text-white font-bold">{user.name?.[0]}</div>
            <div>
              <p className="text-white text-sm font-medium">{user.name}</p>
              <p className="text-white/40 text-xs">{data.profile.designation}</p>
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

          {tab === 'dashboard' && (
            <>
              <div className="mb-6">
                <h1 className="text-2xl font-bold text-[#142B4A]">Welcome, {user.name}!</h1>
                <p className="text-gray-500 text-sm mt-0.5">{data.profile.designation} · {data.profile.dept_code}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-6">
                <div className="bg-white rounded-xl shadow-sm p-5">
                  <p className="text-gray-500 text-sm">Dept Students</p>
                  <p className="text-3xl font-bold text-[#142B4A] mt-1">{data.stats.dept_students}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-5">
                  <p className="text-gray-500 text-sm">Classes Taken</p>
                  <p className="text-3xl font-bold text-[#14B8A6] mt-1">{data.stats.classes_taken}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-5">
                  <p className="text-gray-500 text-sm">Today Marked</p>
                  <p className="text-3xl font-bold text-[#16A34A] mt-1">{data.stats.today_marked}</p>
                </div>
              </div>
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

          {tab === 'attendance' && (
            <>
              <h1 className="text-2xl font-bold text-[#142B4A] mb-6">Mark Attendance</h1>
              <div className="bg-white rounded-xl shadow-sm p-5 mb-5">
                <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Department</label>
                    <select value={attFilter.department_id} onChange={e => setAttFilter({ ...attFilter, department_id: e.target.value })}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                      {departments.map(d => <option key={d.id} value={d.id}>{d.code}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Semester</label>
                    <select value={attFilter.semester} onChange={e => setAttFilter({ ...attFilter, semester: e.target.value })}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                      {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Sem {s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Section</label>
                    <select value={attFilter.section} onChange={e => setAttFilter({ ...attFilter, section: e.target.value })}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                      {['A','B','C','D'].map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Subject</label>
                    <select value={attFilter.subject} onChange={e => setAttFilter({ ...attFilter, subject: e.target.value })}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                      <option value="">-- Select Subject --</option>
                      {teacherSubjects.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Date</label>
                    <input type="date" value={attFilter.date} onChange={e => setAttFilter({ ...attFilter, date: e.target.value })}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" />
                  </div>
                  <div className="flex items-end">
                    <button onClick={loadStudents} className="w-full bg-[#14B8A6] hover:bg-teal-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">Load</button>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-[#F5F7FA] border-b border-gray-200">
                    <tr>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">#</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Roll No</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Name</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {students.map((s, i) => (
                      <tr key={s.id} className="hover:bg-[#F5F7FA]">
                        <td className="px-5 py-3 text-gray-400">{i + 1}</td>
                        <td className="px-5 py-3 font-mono text-[#14B8A6]">{s.roll_number}</td>
                        <td className="px-5 py-3 font-medium text-[#142B4A]">{s.name}</td>
                        <td className="px-5 py-3">
                          <div className="flex gap-2">
                            {['present', 'absent', 'leave'].map(st => (
                              <button key={st} onClick={() => setAttendance({ ...attendance, [s.id]: st })}
                                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors
                                  ${attendance[s.id] === st
                                    ? st === 'present' ? 'bg-green-500 text-white' : st === 'absent' ? 'bg-red-500 text-white' : 'bg-yellow-500 text-white'
                                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
                                {st === 'present' ? <CheckCircle size={12} /> : st === 'absent' ? <XCircle size={12} /> : <Clock size={12} />}
                                {st}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {students.length === 0 && <p className="text-center text-gray-400 py-10">Select filters and click Load</p>}
                {students.length > 0 && (
                  <div className="px-5 py-4 border-t border-gray-100 flex items-center gap-4">
                    <button onClick={saveAttendance}
                      className="flex items-center gap-2 bg-[#142B4A] hover:bg-[#1a3a63] text-white px-6 py-2.5 rounded-lg text-sm font-medium transition-colors">
                      <Save size={16} /> Save Attendance
                    </button>
                    {saved && <span className="text-green-600 text-sm font-medium">✓ Saved!</span>}
                  </div>
                )}
              </div>
            </>
          )}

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
                              <span className="text-[#14B8A6] font-medium text-sm w-32">{e.start_time?.slice(0,5)} – {e.end_time?.slice(0,5)}</span>
                              <span className="font-medium text-[#142B4A]">{e.subject}</span>
                              <span className="bg-[#142B4A]/10 text-[#142B4A] px-2 py-0.5 rounded text-xs">{e.dept_code} Sem {e.semester}-{e.section}</span>
                              {e.room && <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-xs">{e.room}</span>}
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
