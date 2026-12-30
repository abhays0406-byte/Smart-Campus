import { useState, useEffect } from 'react'
import MainLayout from '../layouts/MainLayout'
import API from '../services/api'
import { Users, ClipboardList, Calendar, Bell, CheckCircle, XCircle, Clock, Save, BookOpen, GraduationCap, UserCircle, BellRing, FolderOpen, BarChart3, Sparkles, Layers } from 'lucide-react'
import SmartCampusAIHub from '../components/ai/SmartCampusAIHub'
import SmartCampusHubTab from '../components/campus/SmartCampusHubTab'
import TeacherAssignmentsTab from '../components/assignments/TeacherAssignmentsTab'
import TeacherClassesTab from '../components/teacher/TeacherClassesTab'
import TeacherProfileTab from '../components/teacher/TeacherProfileTab'
import TeacherResourcesTab from '../components/teacher/TeacherResourcesTab'
import TeacherPerformanceTab from '../components/teacher/TeacherPerformanceTab'
import StudentNotificationsCard from '../components/student/StudentNotificationsCard'
import Examinations from './Examinations'
import { decorateClass, todayWeekday, nowMinutes, toMinutes } from '../components/student/timetableUtils'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const tabs = [
  { key: 'dashboard', label: 'Dashboard', icon: Users },
  { key: 'classes', label: 'Classes & Students', icon: GraduationCap },
  { key: 'resources', label: 'Academic Resources', icon: FolderOpen },
  { key: 'performance', label: 'Student Performance', icon: BarChart3 },
  { key: 'attendance', label: 'Mark Attendance', icon: ClipboardList },
  { key: 'assignments', label: 'Assignments', icon: BookOpen },
  { key: 'exams', label: 'Exams & Marks', icon: ClipboardList },
  { key: 'timetable', label: 'My Timetable', icon: Calendar },
  { key: 'notices', label: 'Notices', icon: Bell },
  { key: 'notifications', label: 'Notifications', icon: BellRing },
  { key: 'profile', label: 'Profile', icon: UserCircle },
  { key: 'ai', label: 'AI Assistant', icon: Sparkles },
  { key: 'campus_hub', label: 'Campus Hub', icon: Layers },
]

export default function TeacherPortal() {
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('dashboard')
  const [students, setStudents] = useState([])
  const [attendance, setAttendance] = useState({})
  const [attFilter, setAttFilter] = useState({ department_id: '', semester: 1, section: 'A', subject: '', class_type: 'theory', date: new Date().toISOString().split('T')[0] })
  const [departments, setDepartments] = useState([])
  const [saved, setSaved] = useState(false)
  const [ttView, setTtView] = useState('weekly')
  const [teacherSubjects, setTeacherSubjects] = useState([])

  useEffect(() => {
    API.get('/portal/teacher').then(r => {
      setData(r.data)
      setAttFilter(f => ({ ...f, department_id: r.data.profile.department_id }))
      const subjects = [...new Set(r.data.timetable.map(t => t.subject))]
      setTeacherSubjects(subjects)
      if (subjects.length > 0) setAttFilter(f => ({ ...f, subject: subjects[0] }))
    }).catch(() => {})
    API.get('/students/departments').then(r => setDepartments(r.data))
  }, [])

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

  if (!data) return <div className="flex h-screen items-center justify-center bg-[#F5F7FA]"><div className="text-[#7B1113] font-medium">Loading...</div></div>

  return (
    <MainLayout>
      <main className="p-6">
        <div className="flex gap-1 mb-6 bg-white rounded-xl shadow-sm p-1.5 overflow-x-auto">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setTab(key)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors flex-shrink-0 ${tab === key ? 'bg-[#7B1113] text-white' : 'text-gray-500 hover:bg-gray-100'}`}>
              <Icon size={14} />{label}
            </button>
          ))}
        </div>

        {tab === 'dashboard' && (
          <>
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-[#7B1113]">Welcome, {user.name}!</h1>
              <p className="text-gray-500 text-sm mt-0.5">{data.profile.designation} · {data.profile.dept_code}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-6">
              <div className="bg-white rounded-xl shadow-sm p-5"><p className="text-gray-500 text-sm">Dept Students</p><p className="text-3xl font-bold text-[#7B1113] mt-1">{data.stats.dept_students}</p></div>
              <div className="bg-white rounded-xl shadow-sm p-5"><p className="text-gray-500 text-sm">Classes Taken</p><p className="text-3xl font-bold text-[#B5541A] mt-1">{data.stats.classes_taken}</p></div>
              <div className="bg-white rounded-xl shadow-sm p-5"><p className="text-gray-500 text-sm">Today Marked</p><p className="text-3xl font-bold text-[#16A34A] mt-1">{data.stats.today_marked}</p></div>
            </div>
            <div className="bg-white rounded-xl shadow-sm p-5">
              <h2 className="font-semibold text-[#7B1113] mb-4">Recent Notices</h2>
              {data.notices.length === 0 ? <p className="text-gray-400 text-sm">No notices</p> : (
                <div className="space-y-3">
                  {data.notices.map(n => (
                    <div key={n.id} className="border-l-4 border-[#B5541A] pl-4">
                      <p className="font-medium text-[#7B1113] text-sm">{n.title}</p>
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
            <h1 className="text-2xl font-bold text-[#7B1113] mb-6">Mark Attendance</h1>
            <div className="bg-white rounded-xl shadow-sm p-5 mb-5">
              <div className="grid grid-cols-2 md:grid-cols-7 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Department</label>
                  <select value={attFilter.department_id} onChange={e => setAttFilter({ ...attFilter, department_id: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]">
                    {departments.map(d => <option key={d.id} value={d.id}>{d.code}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Semester</label>
                  <select value={attFilter.semester} onChange={e => setAttFilter({ ...attFilter, semester: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]">
                    {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Sem {s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Section</label>
                  <select value={attFilter.section} onChange={e => setAttFilter({ ...attFilter, section: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]">
                    {['A','B','C','D'].map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Subject</label>
                  <select value={attFilter.subject} onChange={e => setAttFilter({ ...attFilter, subject: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]">
                    <option value="">-- Select --</option>
                    {teacherSubjects.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Class Type</label>
                  <select value={attFilter.class_type} onChange={e => setAttFilter({ ...attFilter, class_type: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]">
                    <option value="theory">Theory</option>
                    <option value="practical">Practical</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Date</label>
                  <input type="date" value={attFilter.date} onChange={e => setAttFilter({ ...attFilter, date: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]" />
                </div>
                <div className="flex items-end">
                  <button onClick={loadStudents} className="w-full bg-[#B5541A] hover:bg-teal-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">Load</button>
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
                      <td className="px-5 py-3 font-mono text-[#B5541A]">{s.roll_number}</td>
                      <td className="px-5 py-3 font-medium text-[#7B1113]">{s.name}</td>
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
                    className="flex items-center gap-2 bg-[#7B1113] hover:bg-[#1a3a63] text-white px-6 py-2.5 rounded-lg text-sm font-medium transition-colors">
                    <Save size={16} /> Save Attendance
                  </button>
                  {saved && <span className="text-green-600 text-sm font-medium">✓ Saved!</span>}
                </div>
              )}
            </div>
          </>
        )}

        {tab === 'assignments' && <TeacherAssignmentsTab />}

        {tab === 'timetable' && (() => {
          const tDay = todayWeekday()
          const cMins = nowMinutes()
          const decorated = (data.timetable || []).map(r => ({ ...r, ...decorateClass(r) }))
          const visibleDays = ttView === 'today' ? (DAYS.includes(tDay) ? [tDay] : []) : DAYS
          return (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <h1 className="text-2xl font-bold text-[#7B1113]">My Timetable</h1>
                <div className="inline-flex bg-white rounded-xl p-1 shadow-sm border border-gray-200">
                  {[{ k: 'weekly', l: 'Weekly' }, { k: 'today', l: 'Today' }].map(v => (
                    <button key={v.k} onClick={() => setTtView(v.k)}
                      className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${ttView === v.k ? 'bg-[#7B1113] text-white' : 'text-gray-600 hover:text-[#7B1113]'}`}>
                      {v.l}
                    </button>
                  ))}
                </div>
              </div>
              {visibleDays.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm p-8 text-center text-gray-500 text-sm">
                  Sunday — No classes scheduled today.
                </div>
              ) : (
                <div className="space-y-3">
                  {visibleDays.map(day => {
                    const entries = decorated.filter(t => t.day === day)
                    const isToday = day === tDay
                    return (
                      <div key={day} className="bg-white rounded-xl shadow-sm overflow-hidden">
                        <div className={`px-5 py-3 text-white text-sm font-medium flex items-center justify-between ${isToday ? 'bg-[#B5541A]' : 'bg-[#7B1113]'}`}>
                          <span>{day}{isToday ? ' • Today' : ''}</span>
                          <span className="text-xs opacity-90">{entries.length} classes</span>
                        </div>
                        {entries.length === 0 ? <p className="px-5 py-3 text-gray-400 text-sm">No classes</p> : (
                          <div className="divide-y divide-gray-100">
                            {entries.map(e => {
                              const ongoing = isToday && cMins >= toMinutes(e.start_time) && cMins < toMinutes(e.end_time)
                              return (
                                <div key={e.id} className={`px-5 py-3 flex flex-wrap items-center justify-between gap-2 ${ongoing ? 'bg-emerald-50/70 border-l-4 border-emerald-600' : ''}`}>
                                  <div className="flex flex-wrap items-center gap-3">
                                    <span className="text-[#B5541A] font-medium text-sm">{e.start_time?.slice(0,5)} – {e.end_time?.slice(0,5)}</span>
                                    <span className="font-medium text-[#7B1113]">{e.subject}</span>
                                    <span className="bg-[#7B1113]/10 text-[#7B1113] px-2 py-0.5 rounded text-xs">{e.dept_code} Sem {e.semester}-{e.section}</span>
                                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${e.classType === 'practical' ? 'bg-purple-100 text-purple-800' : 'bg-gray-100 text-gray-700'}`}>
                                      {e.classType === 'practical' ? 'Practical' : 'Theory'}
                                    </span>
                                    {e.batch && <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full text-xs font-semibold">{e.batch}</span>}
                                    {ongoing && <span className="bg-emerald-600 text-white px-2 py-0.5 rounded-full text-xs font-semibold">Current Class</span>}
                                  </div>
                                  {e.room && <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-xs">{e.room}</span>}
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </>
          )
        })()}

        {tab === 'notices' && (
          <>
            <h1 className="text-2xl font-bold text-[#7B1113] mb-6">Notices</h1>
            <div className="space-y-4">
              {data.notices.map(n => (
                <div key={n.id} className="bg-white rounded-xl shadow-sm p-5 border-l-4 border-[#B5541A]">
                  <h3 className="font-semibold text-[#7B1113]">{n.title}</h3>
                  <p className="text-gray-600 text-sm mt-1">{n.content}</p>
                  <p className="text-gray-400 text-xs mt-2">{new Date(n.created_at).toLocaleDateString()}</p>
                </div>
              ))}
              {data.notices.length === 0 && <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-400">No notices</div>}
            </div>
          </>
        )}

        {tab === 'classes' && <TeacherClassesTab />}

        {tab === 'resources' && <TeacherResourcesTab />}

        {tab === 'performance' && <TeacherPerformanceTab />}

        {tab === 'exams' && <Examinations />}

        {tab === 'notifications' && (
          <>
            <h1 className="text-2xl font-bold text-[#7B1113] mb-6">Notifications</h1>
            <StudentNotificationsCard />
          </>
        )}

        {tab === 'profile' && <TeacherProfileTab />}
        {tab === 'ai' && <SmartCampusAIHub role="teacher" />}
        {tab === 'campus_hub' && <SmartCampusHubTab role="teacher" />}
      </main>
    </MainLayout>
  )
}
