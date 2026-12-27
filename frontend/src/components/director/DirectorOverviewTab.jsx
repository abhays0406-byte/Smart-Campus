import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { Building2, GraduationCap, Users, UserCheck, ShieldCheck, CheckCircle, TrendingUp, Calendar, FileCheck, IndianRupee } from 'lucide-react'

export default function DirectorOverviewTab({ dashData }) {
  const stats = dashData?.stats || {}
  const depts = dashData?.departments || []
  const chartData = depts.map((d) => ({
    name: d.code,
    students: Number(d.students || 0),
    attendance: parseFloat(d.attendance_pct) || 0,
    fees: Number(d.fees_collected || 0),
  }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#142B4A]">Director Dashboard</h1>
        <p className="text-gray-500 text-sm mt-0.5">Institution-wide Academic, Administrative &amp; Financial Overview</p>
      </div>

      {/* Row 1 KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-xs text-gray-500 flex items-center gap-1.5"><Building2 size={13} /> Departments</p>
          <p className="text-2xl font-bold text-[#142B4A] mt-1">{stats.total_departments ?? 0}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-xs text-gray-500 flex items-center gap-1.5"><GraduationCap size={13} /> Total Students</p>
          <p className="text-2xl font-bold text-[#142B4A] mt-1">{stats.total_students ?? 0}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-xs text-gray-500 flex items-center gap-1.5"><Users size={13} /> Total Faculty</p>
          <p className="text-2xl font-bold text-[#14B8A6] mt-1">{stats.total_faculty ?? 0}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-xs text-gray-500 flex items-center gap-1.5"><UserCheck size={13} /> Total HODs</p>
          <p className="text-2xl font-bold text-[#142B4A] mt-1">{stats.total_hods ?? 0}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-xs text-gray-500 flex items-center gap-1.5"><ShieldCheck size={13} /> Total Deans</p>
          <p className="text-2xl font-bold text-[#7B1113] mt-1">{stats.total_deans ?? 0}</p>
        </div>
      </div>

      {/* Row 2 KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-xs text-gray-500 flex items-center gap-1.5"><CheckCircle size={13} /> Overall Attendance</p>
          <p className={`text-2xl font-bold mt-1 ${(stats.overall_attendance_pct ?? 0) >= 75 ? 'text-green-600' : 'text-red-500'}`}>
            {stats.overall_attendance_pct !== null && stats.overall_attendance_pct !== undefined ? `${stats.overall_attendance_pct}%` : 'No data'}
          </p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-xs text-gray-500 flex items-center gap-1.5"><TrendingUp size={13} /> Published Exam Avg</p>
          <p className="text-2xl font-bold text-[#142B4A] mt-1">
            {stats.academic_performance_pct !== null && stats.academic_performance_pct !== undefined ? `${stats.academic_performance_pct}%` : 'No published'}
          </p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-xs text-gray-500 flex items-center gap-1.5"><Calendar size={13} /> Upcoming Exams</p>
          <p className="text-2xl font-bold text-[#B5541A] mt-1">{stats.upcoming_exams_count ?? 0}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-xs text-gray-500 flex items-center gap-1.5"><FileCheck size={13} /> Pending Approvals</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{stats.pending_approvals_count ?? 0}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-xs text-gray-500 flex items-center gap-1.5"><IndianRupee size={13} /> Fees Collected</p>
          <p className="text-2xl font-bold text-green-600 mt-1">₹{Number(stats.fees_collected || 0).toLocaleString()}</p>
        </div>
      </div>

      {/* Charts */}
      {chartData.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-xl shadow-sm p-5">
            <h2 className="font-semibold text-[#142B4A] mb-4">Department-wise Students</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="students" fill="#142B4A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-5">
            <h2 className="font-semibold text-[#142B4A] mb-4">Department-wise Attendance</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => `${v}%`} />
                <Bar dataKey="attendance" radius={[6, 6, 0, 0]}>
                  {chartData.map((e, i) => <Cell key={i} fill={e.attendance >= 75 ? '#16A34A' : '#EF4444'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Recent Activities */}
      <div className="bg-white rounded-xl shadow-sm p-5">
        <h2 className="font-semibold text-[#142B4A] mb-3">Recent Institutional Activities</h2>
        {(dashData?.recent_activities || []).length === 0 ? (
          <p className="text-gray-400 text-sm">No recent activities</p>
        ) : (
          <div className="space-y-2.5">
            {dashData.recent_activities.slice(0, 8).map((act, i) => (
              <div key={i} className="flex items-start justify-between gap-2 text-sm border-b border-gray-100 pb-2">
                <div>
                  <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-[#142B4A]/10 text-[#142B4A] mr-2">{act.type}</span>
                  <span className="text-gray-800">{act.description}</span>
                </div>
                <span className="text-xs text-gray-400 whitespace-nowrap">{new Date(act.created_at).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
