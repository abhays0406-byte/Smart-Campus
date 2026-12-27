import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { AlertTriangle, Bell, BookOpen, Calendar, CheckCircle, ClipboardList, GraduationCap, Users } from 'lucide-react'

export default function HODDashboardTab({ portalData, dashData }) {
  const stats = dashData?.stats || {}
  const deptName = dashData?.department?.name || portalData?.profile?.department || 'Department'
  const subjectChartData = (portalData?.subjectAttendance || []).map((s) => ({
    subject: (s.subject.length > 10 ? s.subject.slice(0, 10) + '..' : s.subject) + (s.class_type === 'practical' ? ' (P)' : ' (T)'),
    percentage: parseFloat(s.percentage) || 0,
  }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#142B4A]">{deptName}</h1>
        <p className="text-gray-500 text-sm mt-0.5">HOD Departmental Overview</p>
      </div>

      {/* Primary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-5">
          <p className="text-gray-500 text-xs flex items-center gap-1.5"><GraduationCap size={14} /> Total Students</p>
          <p className="text-3xl font-bold text-[#142B4A] mt-1">{stats.total_students ?? portalData?.stats?.students ?? 0}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-5">
          <p className="text-gray-500 text-xs flex items-center gap-1.5"><Users size={14} /> Total Faculty</p>
          <p className="text-3xl font-bold text-[#14B8A6] mt-1">{stats.total_faculty ?? portalData?.stats?.teachers ?? 0}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-5">
          <p className="text-gray-500 text-xs flex items-center gap-1.5"><CheckCircle size={14} /> Avg Attendance</p>
          <p className={`text-3xl font-bold mt-1 ${(stats.avg_attendance ?? 0) >= 75 ? 'text-green-600' : 'text-red-500'}`}>
            {stats.avg_attendance !== null && stats.avg_attendance !== undefined ? `${stats.avg_attendance}%` : 'No data'}
          </p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-5">
          <p className="text-gray-500 text-xs flex items-center gap-1.5"><AlertTriangle size={14} /> Below 75% Attendance</p>
          <p className="text-3xl font-bold text-red-500 mt-1">{stats.below_75_count ?? portalData?.stats?.low_attendance ?? 0}</p>
          <p className="text-xs text-gray-400 mt-1">students</p>
        </div>
      </div>

      {/* Secondary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-gray-500 text-xs flex items-center gap-1.5"><Calendar size={13} /> Upcoming Exams</p>
          <p className="text-2xl font-bold text-[#142B4A] mt-1">{stats.upcoming_exams_count ?? 0}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-gray-500 text-xs flex items-center gap-1.5"><ClipboardList size={13} /> Active Assignments</p>
          <p className="text-2xl font-bold text-[#14B8A6] mt-1">{stats.active_assignments_count ?? 0}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-gray-500 text-xs flex items-center gap-1.5"><BookOpen size={13} /> Syllabus Completion</p>
          <p className="text-2xl font-bold text-[#142B4A] mt-1">
            {stats.syllabus_completion_pct !== null && stats.syllabus_completion_pct !== undefined
              ? `${stats.syllabus_completion_pct}%`
              : 'No units'}
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">{stats.syllabus_completed_units || 0}/{stats.syllabus_total_units || 0} units</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-gray-500 text-xs flex items-center gap-1.5"><Bell size={13} /> Pending Faculty Leaves</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{stats.pending_leaves_count ?? 0}</p>
        </div>
      </div>

      {/* Academic Alerts */}
      {dashData?.alerts?.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2">
          <h2 className="text-sm font-semibold text-amber-900 flex items-center gap-1.5">
            <AlertTriangle size={15} /> Academic Alerts
          </h2>
          {dashData.alerts.map((a, i) => (
            <p key={i} className="text-xs text-amber-800">• {a.message}</p>
          ))}
        </div>
      )}

      {/* Attendance Chart */}
      {subjectChartData.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="font-semibold text-[#142B4A] mb-4">Subject-wise Attendance</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={subjectChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => `${v}%`} />
              <Bar dataKey="percentage" radius={[6, 6, 0, 0]}>
                {subjectChartData.map((e, i) => <Cell key={i} fill={e.percentage >= 75 ? '#16A34A' : '#EF4444'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Faculty Workload & Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="font-semibold text-[#142B4A] mb-3">Faculty Workload Overview</h2>
          {(dashData?.faculty_workload || []).length === 0 ? (
            <p className="text-gray-400 text-sm">No faculty records</p>
          ) : (
            <div className="space-y-2.5">
              {dashData.faculty_workload.slice(0, 6).map((f) => (
                <div key={f.id} className="flex items-center justify-between text-sm border-b border-gray-100 pb-2">
                  <div>
                    <p className="font-medium text-[#142B4A]">{f.name}</p>
                    <p className="text-xs text-gray-500">{f.designation} · {f.subject_count} subject(s)</p>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#14B8A6]/10 text-[#0F766E]">
                    {f.weekly_slots} slots/wk
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="font-semibold text-[#142B4A] mb-3">Recent Departmental Activities</h2>
          {(dashData?.recent_activities || []).length === 0 ? (
            <p className="text-gray-400 text-sm">No recent activities</p>
          ) : (
            <div className="space-y-2.5">
              {dashData.recent_activities.slice(0, 6).map((act, idx) => (
                <div key={idx} className="flex items-start justify-between gap-2 text-sm border-b border-gray-100 pb-2">
                  <div>
                    <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-[#142B4A]/10 text-[#142B4A] mr-2">
                      {act.type}
                    </span>
                    <span className="text-gray-800">{act.description}</span>
                  </div>
                  <span className="text-xs text-gray-400 whitespace-nowrap">
                    {new Date(act.created_at).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
