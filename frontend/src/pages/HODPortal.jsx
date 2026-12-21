import { useState, useEffect } from 'react'
import MainLayout from '../layouts/MainLayout'
import API from '../services/api'
import { BarChart2, Users, GraduationCap, FileText, Bell, AlertTriangle, BookOpen, Calendar } from 'lucide-react'
import HODAssignmentsMonitoring from '../components/assignments/HODAssignmentsMonitoring'
import ServiceRequestsAdminPanel from '../components/services/ServiceRequestsAdminPanel'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'

const tabs = [
  { key: 'dashboard', label: 'Dashboard', icon: BarChart2 },
  { key: 'students', label: 'Students', icon: GraduationCap },
  { key: 'teachers', label: 'Teachers', icon: Users },
  { key: 'attendance', label: 'Attendance', icon: BarChart2 },
  { key: 'lowattendance', label: 'Low Attendance', icon: AlertTriangle },
  { key: 'exams', label: 'Examinations', icon: FileText },
  { key: 'assignments', label: 'Assignments', icon: BookOpen },
  { key: 'services', label: 'Services', icon: BookOpen },
  { key: 'timetable', label: 'Timetable', icon: Calendar },
  { key: 'notices', label: 'Notices', icon: Bell },
]

export default function HODPortal() {
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('dashboard')
  const [semFilter, setSemFilter] = useState('all')
  const [hodTimetable, setHodTimetable] = useState([])
  const [ttFilter, setTtFilter] = useState({ semester: '', section: '', day: '', class_type: '' })

  useEffect(() => {
    API.get('/portal/hod').then(r => setData(r.data)).catch(() => {})
  }, [])

  useEffect(() => {
    if (tab !== 'timetable') return
    const params = {}
    if (ttFilter.semester) params.semester = ttFilter.semester
    if (ttFilter.section) params.section = ttFilter.section
    if (ttFilter.day) params.day = ttFilter.day
    if (ttFilter.class_type) params.class_type = ttFilter.class_type
    API.get('/timetable/hod', { params }).then(r => setHodTimetable(r.data.entries || [])).catch(() => {})
  }, [tab, ttFilter])


  if (!data) return <div className="flex h-screen items-center justify-center bg-[#F5F7FA]"><div className="text-[#142B4A] font-medium">Loading...</div></div>

  const filteredStudents = semFilter === 'all' ? data.students : data.students.filter(s => s.semester == semFilter)
  const lowAttStudents = data.students.filter(s => s.attendance_pct !== null && parseFloat(s.attendance_pct) < 75)
  const subjectChartData = data.subjectAttendance.map(s => ({
    subject: (s.subject.length > 10 ? s.subject.slice(0, 10) + '..' : s.subject)
      + (s.class_type === 'practical' ? ' (P)' : ' (T)'),
    percentage: parseFloat(s.percentage) || 0
  }))

  return (
    <MainLayout>
      <main className="p-6">
        <div className="flex gap-1 mb-6 bg-white rounded-xl shadow-sm p-1.5 overflow-x-auto">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setTab(key)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors flex-shrink-0 ${tab === key ? 'bg-[#142B4A] text-white' : 'text-gray-500 hover:bg-gray-100'}`}>
              <Icon size={14} />{label}
              {key === 'lowattendance' && data.stats.low_attendance > 0 && (
                <span className="ml-1 bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-full">{data.stats.low_attendance}</span>
              )}
            </button>
          ))}
        </div>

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
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Type</th>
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
                        <td className="px-5 py-3">
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${a.class_type === 'practical' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                            {a.class_type === 'practical' ? 'Practical' : 'Theory'}
                          </span>
                        </td>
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
          {tab === 'exams' && (() => {
            const filteredExams = semFilter === 'all' ? data.exams : data.exams.filter(e => String(e.semester) === String(semFilter))
            return (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <h1 className="text-2xl font-bold text-[#142B4A]">Examinations</h1>
                <select value={semFilter} onChange={e => setSemFilter(e.target.value)}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white">
                  <option value="all">All Semesters</option>
                  {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Sem {s}</option>)}
                </select>
              </div>
              <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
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
                    {filteredExams.map((e, i) => (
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
                {filteredExams.length === 0 && <p className="text-center text-gray-400 py-10">No exams found</p>}
              </div>
            </>
            )
          })()}

          {tab === 'assignments' && <HODAssignmentsMonitoring />}
        {tab === 'services' && <ServiceRequestsAdminPanel />}

          {tab === 'timetable' && (
            <>
              <h1 className="text-2xl font-bold text-[#142B4A] mb-6">Department Timetable</h1>
              <div className="bg-white rounded-xl shadow-sm p-4 mb-5 flex flex-wrap gap-3">
                <select value={ttFilter.semester} onChange={e => setTtFilter(f => ({ ...f, semester: e.target.value }))}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm">
                  <option value="">All Semesters</option>
                  {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Sem {s}</option>)}
                </select>
                <select value={ttFilter.section} onChange={e => setTtFilter(f => ({ ...f, section: e.target.value }))}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm">
                  <option value="">All Sections</option>
                  {['A','A-B1','A-B2','B','B-B1','B-B2'].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <select value={ttFilter.day} onChange={e => setTtFilter(f => ({ ...f, day: e.target.value }))}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm">
                  <option value="">All Days</option>
                  {['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map(d => <option key={d} value={d}>{d}</option>)}
                </select>
                <select value={ttFilter.class_type} onChange={e => setTtFilter(f => ({ ...f, class_type: e.target.value }))}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm">
                  <option value="">All Types</option>
                  <option value="theory">Theory</option>
                  <option value="practical">Practical</option>
                </select>
              </div>
              <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F5F7FA] border-b border-gray-200">
                    <tr>
                      <th className="text-left px-4 py-3 text-gray-500 font-medium">Day</th>
                      <th className="text-left px-4 py-3 text-gray-500 font-medium">Time</th>
                      <th className="text-left px-4 py-3 text-gray-500 font-medium">Subject</th>
                      <th className="text-left px-4 py-3 text-gray-500 font-medium">Cohort</th>
                      <th className="text-left px-4 py-3 text-gray-500 font-medium">Type</th>
                      <th className="text-left px-4 py-3 text-gray-500 font-medium">Faculty</th>
                      <th className="text-left px-4 py-3 text-gray-500 font-medium">Room</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {hodTimetable.map(e => (
                      <tr key={e.id} className="hover:bg-[#F5F7FA]">
                        <td className="px-4 py-3 font-medium text-[#142B4A]">{e.day}</td>
                        <td className="px-4 py-3 text-[#14B8A6] font-medium whitespace-nowrap">{e.start_time?.slice(0,5)} – {e.end_time?.slice(0,5)}</td>
                        <td className="px-4 py-3 font-medium text-[#142B4A]">{e.subject}</td>
                        <td className="px-4 py-3 text-gray-600">Sem {e.semester} • {e.section}</td>
                        <td className="px-4 py-3 capitalize">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${e.class_type === 'practical' ? 'bg-purple-100 text-purple-800' : 'bg-[#142B4A]/10 text-[#142B4A]'}`}>
                            {e.class_type}{e.batch ? ` (${e.batch})` : ''}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-600">{e.teacher_name || '—'}</td>
                        <td className="px-4 py-3 text-gray-600">{e.room || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {hodTimetable.length === 0 && <p className="text-center text-gray-400 py-10">No timetable entries found</p>}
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
    </MainLayout>
  )
}
