import { useState, useEffect } from 'react'
import MainLayout from '../layouts/MainLayout'
import API from '../services/api'
import { GraduationCap, ClipboardList, Calendar, IndianRupee, Bell, FileUp, MessageSquare, Star, CheckCircle, Clock, XCircle, BookOpen } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import ProfileSummaryCard from '../components/student/ProfileSummaryCard'
import AttendanceOverviewCards from '../components/student/AttendanceOverviewCards'
import AttendanceShortageCard from '../components/student/AttendanceShortageCard'
import FeeSummaryCard from '../components/student/FeeSummaryCard'
import PerformanceOverviewCard from '../components/student/PerformanceOverviewCard'
import NoticesCard from '../components/student/NoticesCard'
import TodayTimetableCard from '../components/student/TodayTimetableCard'
import UpcomingClassesCard from '../components/student/UpcomingClassesCard'
import UpcomingExamsCard from '../components/student/UpcomingExamsCard'
import RecentResultsCard from '../components/student/RecentResultsCard'
import StudentNotificationsCard from '../components/student/StudentNotificationsCard'
import UpcomingAssignmentsCard from '../components/student/UpcomingAssignmentsCard'
import StudentAssignmentsTab from '../components/student/StudentAssignmentsTab'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const tabs = [
  { key: 'dashboard', label: 'Dashboard', icon: GraduationCap },
  { key: 'attendance', label: 'Attendance', icon: ClipboardList },
  { key: 'timetable', label: 'Timetable', icon: Calendar },
  { key: 'assignments', label: 'Assignments', icon: BookOpen },
  { key: 'exams', label: 'Exams & Results', icon: ClipboardList },
  { key: 'fees', label: 'Fees', icon: IndianRupee },
  { key: 'notices', label: 'Notices', icon: Bell },
  { key: 'att_request', label: 'Extra Attendance', icon: FileUp },
  { key: 'feedback', label: 'Feedback', icon: MessageSquare },
]

const StarRating = ({ value, onChange }) => (
  <div className="flex gap-1">
    {[1,2,3,4,5].map(s => (
      <button key={s} type="button" onClick={() => onChange(s)}>
        <Star size={20} fill={s <= value ? '#B5541A' : 'none'} stroke={s <= value ? '#B5541A' : '#d1d5db'} />
      </button>
    ))}
  </div>
)

export default function StudentPortal() {
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const [data, setData] = useState(null)
  const [loadErr, setLoadErr] = useState('')
  const [tab, setTab] = useState('dashboard')

  // Extra Attendance
  const [attRequests, setAttRequests] = useState([])
  const [attForm, setAttForm] = useState({ from_date: '', to_date: '', no_of_classes: '', no_of_days: '', reason: '', proof_url: '' })
  const [attMsg, setAttMsg] = useState('')
  const [attErr, setAttErr] = useState('')

  // Feedback
  const [myFeedback, setMyFeedback] = useState([])
  const [fbForm, setFbForm] = useState({ subject: '', teaching_quality: 0, content_clarity: 0, punctuality: 0, overall: 0, comments: '' })
  const [fbMsg, setFbMsg] = useState('')
  const [fbErr, setFbErr] = useState('')

  // Assignments
  const [assignments, setAssignments] = useState([])
  const [assignmentsLoading, setAssignmentsLoading] = useState(true)
  const [assignmentsErr, setAssignmentsErr] = useState('')
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(null)

  const refreshAssignments = async () => {
    setAssignmentsLoading(true)
    setAssignmentsErr('')
    try {
      const r = await API.get('/assignments/student')
      setAssignments(Array.isArray(r.data) ? r.data : [])
    } catch (err) {
      setAssignmentsErr(err.response?.data?.message || 'Could not load assignments')
    } finally {
      setAssignmentsLoading(false)
    }
  }

  useEffect(() => {
    API.get('/portal/student').then(r => setData(r.data)).catch(() => setLoadErr('Could not load your portal data. Is the backend running?'))
    API.get('/portal/student/attendance-requests').then(r => setAttRequests(r.data)).catch(() => {})
    API.get('/portal/student/feedback').then(r => setMyFeedback(r.data)).catch(() => {})
    API.get('/assignments/student')
      .then(r => { setAssignments(Array.isArray(r.data) ? r.data : []); setAssignmentsErr('') })
      .catch(err => setAssignmentsErr(err.response?.data?.message || 'Could not load assignments'))
      .finally(() => setAssignmentsLoading(false))
  }, [])

  const submitAttRequest = async (e) => {
    e.preventDefault()
    setAttMsg(''); setAttErr('')
    try {
      await API.post('/portal/student/attendance-request', attForm)
      setAttMsg('Request submitted successfully!')
      setAttForm({ from_date: '', to_date: '', no_of_classes: '', no_of_days: '', reason: '', proof_url: '' })
      const r = await API.get('/portal/student/attendance-requests')
      setAttRequests(r.data)
    } catch (err) {
      setAttErr(err.response?.data?.message || 'Failed to submit')
    }
  }

  const submitFeedback = async (e) => {
    e.preventDefault()
    setFbMsg(''); setFbErr('')
    if (!fbForm.overall || !fbForm.teaching_quality) return setFbErr('Please fill all ratings')
    try {
      await API.post('/portal/student/feedback', fbForm)
      setFbMsg('Feedback submitted!')
      setFbForm({ subject: '', teaching_quality: 0, content_clarity: 0, punctuality: 0, overall: 0, comments: '' })
      const r = await API.get('/portal/student/feedback')
      setMyFeedback(r.data)
    } catch (err) {
      setFbErr(err.response?.data?.message || 'Failed to submit')
    }
  }

  if (loadErr) return (
    <div className="flex h-screen items-center justify-center bg-[#F5F7FA] px-6">
      <div className="bg-white rounded-xl shadow-sm p-10 text-center max-w-md">
        <p className="text-[#7B1113] font-semibold text-lg">Something went wrong</p>
        <p className="text-gray-500 text-sm mt-2">{loadErr}</p>
        <button onClick={() => window.location.reload()} className="mt-5 bg-[#7B1113] hover:bg-[#5a0d0f] text-white px-6 py-2 rounded-lg text-sm font-medium">Retry</button>
      </div>
    </div>
  )

  if (!data) return <div className="flex h-screen items-center justify-center bg-[#F5F7FA]"><div className="text-[#7B1113] font-medium">Loading...</div></div>

  const theoryAttendance = data.attendance.filter(a => a.class_type !== 'practical')
  const practicalAttendance = data.attendance.filter(a => a.class_type === 'practical')

  const attendanceChartData = data.attendance.map(a => ({
    subject: (a.subject.length > 8 ? a.subject.slice(0, 8) + '..' : a.subject)
      + (a.class_type === 'practical' ? ' (P)' : ' (T)'),
    percentage: parseFloat(a.percentage) || 0,
  }))

  const marksChartData = data.exams.filter(e => e.marks_obtained != null).map(e => ({
    subject: e.subject.length > 8 ? e.subject.slice(0, 8) + '..' : e.subject,
    obtained: parseFloat(e.marks_obtained),
    max: parseInt(e.max_marks),
  }))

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
            {/* Profile summary + Fee summary */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
              <div className="lg:col-span-2 min-w-0">
                <ProfileSummaryCard profile={data.profile} name={user.name} />
              </div>
              <div className="min-w-0">
                <FeeSummaryCard fees={data.fees} />
              </div>
            </div>

            {/* Attendance overview: overall / theory / practical */}
            <AttendanceOverviewCards attendance={data.attendance} />

            {/* Today's timetable + upcoming classes */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-5">
              <div className="min-w-0">
                <TodayTimetableCard timetable={data.timetable} />
              </div>
              <div className="min-w-0">
                <UpcomingClassesCard timetable={data.timetable} />
              </div>
            </div>

            {/* Shortage + Academic performance */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-5">
              <div className="min-w-0">
                <AttendanceShortageCard attendance={data.attendance} />
              </div>
              <div className="min-w-0">
                <PerformanceOverviewCard exams={data.exams} />
              </div>
            </div>

            {/* Upcoming exams + recent results */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-5">
              <div className="min-w-0">
                <UpcomingExamsCard exams={data.exams} />
              </div>
              <div className="min-w-0">
                <RecentResultsCard exams={data.exams} />
              </div>
            </div>

            {/* Upcoming Assignments */}
            <div className="mt-5">
              <UpcomingAssignmentsCard
                assignments={assignments}
                loading={assignmentsLoading}
                error={assignmentsErr}
                onRetry={refreshAssignments}
                onOpenAll={() => setTab('assignments')}
                onSelectAssignment={id => {
                  setSelectedAssignmentId(id)
                  setTab('assignments')
                }}
              />
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-5 mb-5">
              <div className="bg-white rounded-xl shadow-sm p-5">
                <h2 className="font-semibold text-[#7B1113] mb-4">Subject-wise Attendance</h2>
                {attendanceChartData.length === 0 ? <p className="text-gray-400 text-sm text-center py-10">No data</p> : (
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
                )}
              </div>
              <div className="bg-white rounded-xl shadow-sm p-5">
                <h2 className="font-semibold text-[#7B1113] mb-4">Exam Performance</h2>
                {marksChartData.length === 0 ? <p className="text-gray-400 text-sm text-center py-10">No results</p> : (
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={marksChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="max" fill="#E2E8F0" radius={[6,6,0,0]} />
                      <Bar dataKey="obtained" fill="#7B1113" radius={[6,6,0,0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Notices + Notifications */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-5">
              <div className="min-w-0">
                <NoticesCard notices={data.notices} />
              </div>
              <div className="min-w-0">
                <StudentNotificationsCard />
              </div>
            </div>
          </>
        )}

        {tab === 'assignments' && (
          <StudentAssignmentsTab
            assignments={assignments}
            loading={assignmentsLoading}
            error={assignmentsErr}
            onRefresh={refreshAssignments}
            initialSelectedId={selectedAssignmentId}
          />
        )}

        {tab === 'attendance' && (
          <>
            <h1 className="text-2xl font-bold text-[#7B1113] mb-6">My Attendance</h1>
            {attendanceChartData.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm p-5 mb-5">
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={attendanceChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="subject" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} />
                    <Tooltip formatter={v => `${v}%`} />
                    <Bar dataKey="percentage" radius={[6,6,0,0]}>
                      {attendanceChartData.map((e, i) => <Cell key={i} fill={e.percentage >= 75 ? '#16A34A' : '#EF4444'} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
            {[{ key: 'theory', label: 'Theory Attendance', rows: theoryAttendance },
              { key: 'practical', label: 'Practical Attendance', rows: practicalAttendance }].map(sec => (
              <div key={sec.key} className="bg-white rounded-xl shadow-sm overflow-hidden mb-6">
                <div className="px-5 py-3 bg-[#7B1113] text-white text-sm font-medium flex items-center justify-between">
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
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {sec.rows.map((a, i) => (
                      <tr key={i} className="hover:bg-[#F5F7FA]">
                        <td className="px-5 py-3 font-medium text-[#7B1113]">{a.subject}</td>
                        <td className="px-5 py-3 text-green-600 font-medium">{a.present}</td>
                        <td className="px-5 py-3 text-gray-600">{a.total}</td>
                        <td className="px-5 py-3 font-medium">{a.percentage}%</td>
                        <td className="px-5 py-3"><span className={`px-2.5 py-1 rounded-full text-xs font-medium ${a.percentage >= 75 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>{a.percentage >= 75 ? 'Safe' : 'Low'}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {sec.rows.length === 0 && <p className="text-center text-gray-400 py-8">No {sec.key} records</p>}
              </div>
            ))}
          </>
        )}

        {tab === 'timetable' && (
          <>
            <h1 className="text-2xl font-bold text-[#7B1113] mb-6">My Timetable</h1>
            <div className="space-y-3">
              {DAYS.map(day => {
                const entries = data.timetable.filter(t => t.day === day)
                return (
                  <div key={day} className="bg-white rounded-xl shadow-sm overflow-hidden">
                    <div className="px-5 py-3 bg-[#7B1113] text-white text-sm font-medium">{day}</div>
                    {entries.length === 0 ? <p className="px-5 py-3 text-gray-400 text-sm">No classes</p> : (
                      <div className="divide-y divide-gray-100">
                        {entries.map(e => (
                          <div key={e.id} className="px-5 py-3 flex items-center gap-4">
                            <span className="text-[#B5541A] font-medium text-sm w-32 flex-shrink-0">{e.start_time?.slice(0,5)} – {e.end_time?.slice(0,5)}</span>
                            <span className="font-medium text-[#7B1113]">{e.subject}</span>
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

        {tab === 'exams' && (
          <>
            <h1 className="text-2xl font-bold text-[#7B1113] mb-6">Exams & Results</h1>
            {marksChartData.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm p-5 mb-5">
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={marksChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="subject" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="max" fill="#E2E8F0" radius={[6,6,0,0]} />
                    <Bar dataKey="obtained" fill="#7B1113" radius={[6,6,0,0]} />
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
                        <td className="px-5 py-3 font-medium text-[#7B1113]">{e.title}</td>
                        <td className="px-5 py-3 text-gray-600">{e.subject}</td>
                        <td className="px-5 py-3 text-gray-600">{new Date(e.exam_date).toLocaleDateString()}</td>
                        <td className="px-5 py-3 text-gray-600">{e.max_marks}</td>
                        <td className="px-5 py-3">{e.marks_obtained != null ? <span className="font-semibold text-[#7B1113]">{e.marks_obtained}</span> : <span className="text-gray-400 text-xs">Pending</span>}</td>
                        <td className="px-5 py-3">{pct != null && <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${pct >= 40 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>{pct}%</span>}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {data.exams.length === 0 && <p className="text-center text-gray-400 py-10">No exams</p>}
            </div>
          </>
        )}

        {tab === 'fees' && (
          <>
            <h1 className="text-2xl font-bold text-[#7B1113] mb-6">Fee Status</h1>
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-[#F5F7FA] border-b border-gray-200">
                  <tr>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Academic Year</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Total</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Paid</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Pending</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Due Date</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.fees.map((f, i) => (
                    <tr key={i} className="hover:bg-[#F5F7FA]">
                      <td className="px-5 py-3 font-medium text-[#7B1113]">{f.academic_year}</td>
                      <td className="px-5 py-3">₹{Number(f.amount).toLocaleString()}</td>
                      <td className="px-5 py-3 text-green-600 font-medium">₹{Number(f.paid).toLocaleString()}</td>
                      <td className="px-5 py-3 text-red-500 font-medium">₹{Number(f.pending).toLocaleString()}</td>
                      <td className="px-5 py-3 text-gray-600">{f.due_date ? new Date(f.due_date).toLocaleDateString() : '—'}</td>
                      <td className="px-5 py-3"><span className={`px-2.5 py-1 rounded-full text-xs font-medium ${f.pending <= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>{f.pending <= 0 ? 'Paid' : 'Pending'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {data.fees.length === 0 && <p className="text-center text-gray-400 py-10">No fee records</p>}
            </div>
          </>
        )}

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

        {tab === 'att_request' && (
          <>
            <h1 className="text-2xl font-bold text-[#7B1113] mb-1">Extra Attendance Request</h1>
            <p className="text-gray-400 text-sm mb-6">Max 15% of your total classes can be added via approved requests.</p>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Form */}
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h2 className="font-semibold text-[#7B1113] mb-4">Submit New Request</h2>
                <form onSubmit={submitAttRequest} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">From Date</label>
                      <input type="date" required value={attForm.from_date}
                        onChange={e => setAttForm({...attForm, from_date: e.target.value})}
                        max={new Date().toISOString().split('T')[0]}
                        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">To Date</label>
                      <input type="date" required value={attForm.to_date}
                        onChange={e => setAttForm({...attForm, to_date: e.target.value})}
                        max={new Date().toISOString().split('T')[0]}
                        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">No. of Classes</label>
                      <input type="number" required min="1" value={attForm.no_of_classes}
                        onChange={e => setAttForm({...attForm, no_of_classes: e.target.value})}
                        placeholder="e.g. 5"
                        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">No. of Days</label>
                      <input type="number" min="1" value={attForm.no_of_days}
                        onChange={e => setAttForm({...attForm, no_of_days: e.target.value})}
                        placeholder="e.g. 3"
                        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Reason</label>
                    <textarea required rows={3} value={attForm.reason} onChange={e => setAttForm({...attForm, reason: e.target.value})}
                      placeholder="Explain reason for absence..."
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30 resize-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Proof URL <span className="text-gray-400 font-normal">(optional — Google Drive / image link)</span></label>
                    <input type="url" value={attForm.proof_url} onChange={e => setAttForm({...attForm, proof_url: e.target.value})}
                      placeholder="https://drive.google.com/..."
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30" />
                  </div>
                  {attMsg && <p className="text-green-600 text-sm bg-green-50 px-3 py-2 rounded-lg">{attMsg}</p>}
                  {attErr && <p className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded-lg">{attErr}</p>}
                  <button type="submit" className="w-full bg-[#7B1113] hover:bg-[#5a0d0f] text-white py-2.5 rounded-lg font-semibold text-sm transition">
                    Submit Request
                  </button>
                </form>
              </div>

              {/* My Requests */}
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h2 className="font-semibold text-[#7B1113] mb-4">My Requests</h2>
                {attRequests.length === 0 ? <p className="text-gray-400 text-sm text-center py-10">No requests yet</p> : (
                  <div className="space-y-3 max-h-[420px] overflow-y-auto">
                    {attRequests.map(r => (
                      <div key={r.id} className="border border-gray-100 rounded-xl p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-[#7B1113] text-sm">{r.subject}</p>
                            <p className="text-gray-500 text-xs mt-0.5">
                              {new Date(r.from_date).toLocaleDateString()} → {new Date(r.to_date).toLocaleDateString()}
                              {' · '}{r.no_of_classes} classes{r.no_of_days ? ` · ${r.no_of_days} days` : ''}
                            </p>
                            <p className="text-gray-400 text-xs mt-0.5 italic">{r.reason}</p>
                            {r.proof_url && <a href={r.proof_url} target="_blank" rel="noreferrer" className="text-[#B5541A] text-xs underline mt-0.5 block">View Proof</a>}
                          </div>
                          <span className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold flex-shrink-0 ${
                            r.status === 'approved' ? 'bg-green-100 text-green-700' :
                            r.status === 'rejected' ? 'bg-red-100 text-red-600' : 'bg-yellow-100 text-yellow-700'
                          }`}>
                            {r.status === 'approved' ? <CheckCircle size={11} /> : r.status === 'rejected' ? <XCircle size={11} /> : <Clock size={11} />}
                            {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {tab === 'feedback' && (
          <>
            <h1 className="text-2xl font-bold text-[#7B1113] mb-1">Subject Feedback</h1>
            <p className="text-gray-400 text-sm mb-6">Rate your subjects — feedback is anonymous to teachers.</p>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Feedback Form */}
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h2 className="font-semibold text-[#7B1113] mb-4">Submit Feedback</h2>
                <form onSubmit={submitFeedback} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Subject</label>
                    <select required value={fbForm.subject} onChange={e => setFbForm({...fbForm, subject: e.target.value})}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30">
                      <option value="">-- Select Subject --</option>
                      {[...new Set(data.attendance.map(a => a.subject))].map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  {[
                    { key: 'teaching_quality', label: 'Teaching Quality' },
                    { key: 'content_clarity', label: 'Content Clarity' },
                    { key: 'punctuality', label: 'Punctuality' },
                    { key: 'overall', label: 'Overall Rating' },
                  ].map(({ key, label }) => (
                    <div key={key}>
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5">{label}</label>
                      <StarRating value={fbForm[key]} onChange={v => setFbForm({...fbForm, [key]: v})} />
                    </div>
                  ))}
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Comments <span className="text-gray-400 font-normal">(optional)</span></label>
                    <textarea rows={3} value={fbForm.comments} onChange={e => setFbForm({...fbForm, comments: e.target.value})}
                      placeholder="Any suggestions or comments..."
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30 resize-none" />
                  </div>
                  {fbMsg && <p className="text-green-600 text-sm bg-green-50 px-3 py-2 rounded-lg">{fbMsg}</p>}
                  {fbErr && <p className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded-lg">{fbErr}</p>}
                  <button type="submit" className="w-full bg-[#7B1113] hover:bg-[#5a0d0f] text-white py-2.5 rounded-lg font-semibold text-sm transition">
                    Submit Feedback
                  </button>
                </form>
              </div>

              {/* My Submitted Feedback */}
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h2 className="font-semibold text-[#7B1113] mb-4">My Submitted Feedback</h2>
                {myFeedback.length === 0 ? <p className="text-gray-400 text-sm text-center py-10">No feedback submitted yet</p> : (
                  <div className="space-y-3 max-h-[420px] overflow-y-auto">
                    {myFeedback.map(f => (
                      <div key={f.id} className="border border-gray-100 rounded-xl p-4">
                        <p className="font-semibold text-[#7B1113] text-sm mb-2">{f.subject}</p>
                        <div className="grid grid-cols-2 gap-1 text-xs text-gray-500">
                          <span>Teaching: {'★'.repeat(f.teaching_quality)}{'☆'.repeat(5-f.teaching_quality)}</span>
                          <span>Clarity: {'★'.repeat(f.content_clarity)}{'☆'.repeat(5-f.content_clarity)}</span>
                          <span>Punctuality: {'★'.repeat(f.punctuality)}{'☆'.repeat(5-f.punctuality)}</span>
                          <span className="text-[#B5541A] font-semibold">Overall: {'★'.repeat(f.overall)}{'☆'.repeat(5-f.overall)}</span>
                        </div>
                        {f.comments && <p className="text-gray-400 text-xs mt-2 italic">"{f.comments}"</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </main>
    </MainLayout>
  )
}
