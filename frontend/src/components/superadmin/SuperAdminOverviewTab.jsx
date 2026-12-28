import {
  Users, GraduationCap, ShieldCheck, Building2, IndianRupee,
  ClipboardList, Award, FileCheck, BellRing, Activity
} from 'lucide-react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid
} from 'recharts'

export default function SuperAdminOverviewTab({ dashData, loading, error, onNavigate }) {
  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-8 text-center text-sm text-gray-500">
        Loading Super Admin institutional overview...
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">
        {error}
      </div>
    )
  }

  const s = dashData?.stats || {}
  const departments = dashData?.departments || []
  const activities = dashData?.recent_activities || []

  const kpis = [
    { label: 'Total Students', value: s.total_students ?? 0, icon: GraduationCap, color: 'text-[#7B1113] bg-red-50' },
    { label: 'Total Faculty', value: s.total_faculty ?? 0, icon: Users, color: 'text-[#142B4A] bg-blue-50' },
    { label: 'Deans & HODs', value: (s.total_deans || 0) + (s.total_hods || 0), icon: ShieldCheck, color: 'text-[#B5541A] bg-orange-50' },
    { label: 'Departments', value: s.total_departments ?? 0, icon: Building2, color: 'text-emerald-700 bg-emerald-50' },
    { label: 'Active Users', value: s.active_users ?? 0, sub: `${s.inactive_users ?? 0} inactive`, icon: Users, color: 'text-indigo-700 bg-indigo-50' },
    { label: 'Overall Attendance', value: s.overall_attendance_pct != null ? `${s.overall_attendance_pct}%` : 'N/A', icon: ClipboardList, color: 'text-teal-700 bg-teal-50' },
    { label: 'Published Exam Avg', value: s.academic_performance_pct != null ? `${s.academic_performance_pct}%` : 'N/A', icon: Award, color: 'text-purple-700 bg-purple-50' },
    { label: 'Fees Collected', value: `₹${Number(s.fees_collected || 0).toLocaleString('en-IN')}`, icon: IndianRupee, color: 'text-amber-700 bg-amber-50' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#142B4A]">Super Admin Command Center</h1>
          <p className="text-sm text-gray-500">Institution-wide governance, user directory, and system health</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate?.('users')}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#142B4A] text-white hover:opacity-90"
          >
            Manage Users
          </button>
          <button
            type="button"
            onClick={() => onNavigate?.('roles')}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#7B1113] text-white hover:opacity-90"
          >
            Roles & Permissions
          </button>
          <button
            type="button"
            onClick={() => onNavigate?.('settings')}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
          >
            System Settings
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpis.map(({ label, value, sub, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-gray-500">{label}</span>
              <span className={`p-2 rounded-lg ${color}`}>
                <Icon size={16} />
              </span>
            </div>
            <div className="text-xl font-bold text-[#142B4A]">{value}</div>
            {sub && <div className="text-xs text-gray-400 mt-0.5">{sub}</div>}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm p-5 border border-gray-100">
          <h2 className="text-sm font-semibold text-[#142B4A] mb-4">Department Population & Attendance</h2>
          {departments.length === 0 ? (
            <p className="text-sm text-gray-400 py-8 text-center">No department metrics available.</p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={departments} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="code" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="students" name="Students" fill="#7B1113" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="faculty" name="Faculty" fill="#142B4A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-4">
          <h2 className="text-sm font-semibold text-[#142B4A]">Governance Alerts & Queue</h2>
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => onNavigate?.('approvals')}
              className="w-full flex items-center justify-between p-3 rounded-lg bg-amber-50 border border-amber-100 text-left hover:bg-amber-100/60"
            >
              <div className="flex items-center gap-2.5">
                <FileCheck size={16} className="text-amber-700" />
                <div>
                  <div className="text-xs font-semibold text-amber-900">Pending Faculty Leaves</div>
                  <div className="text-[11px] text-amber-700">Oversight across departments</div>
                </div>
              </div>
              <span className="text-sm font-bold text-amber-900">{s.pending_approvals ?? 0}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate?.('notifications')}
              className="w-full flex items-center justify-between p-3 rounded-lg bg-blue-50 border border-blue-100 text-left hover:bg-blue-100/60"
            >
              <div className="flex items-center gap-2.5">
                <BellRing size={16} className="text-[#142B4A]" />
                <div>
                  <div className="text-xs font-semibold text-[#142B4A]">Unread Notifications</div>
                  <div className="text-[11px] text-blue-700">System & portal alerts</div>
                </div>
              </div>
              <span className="text-sm font-bold text-[#142B4A]">{s.unread_notifications ?? 0}</span>
            </button>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Activity size={13} /> Recent Audit Activity
            </h3>
            {activities.length === 0 ? (
              <p className="text-xs text-gray-400">No recent Super Admin actions logged.</p>
            ) : (
              <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                {activities.slice(0, 6).map((act) => (
                  <div key={act.id} className="text-xs p-2 rounded-lg bg-gray-50 border border-gray-100">
                    <div className="font-medium text-gray-800">{act.action.replace(/_/g, ' ')}</div>
                    <div className="text-[11px] text-gray-500">
                      {act.actor_name} · {act.target_type} #{act.target_id ?? '-'}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
        <h2 className="text-sm font-semibold text-[#142B4A] mb-3">Department Snapshot</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-gray-50 text-gray-600 uppercase">
              <tr>
                <th className="py-2.5 px-3">Code</th>
                <th className="py-2.5 px-3">Department</th>
                <th className="py-2.5 px-3">Students</th>
                <th className="py-2.5 px-3">Faculty</th>
                <th className="py-2.5 px-3">Attendance %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {departments.map((d) => (
                <tr key={d.id} className="hover:bg-gray-50">
                  <td className="py-2.5 px-3 font-semibold text-[#7B1113]">{d.code}</td>
                  <td className="py-2.5 px-3 text-gray-800">{d.name}</td>
                  <td className="py-2.5 px-3">{d.students}</td>
                  <td className="py-2.5 px-3">{d.faculty}</td>
                  <td className="py-2.5 px-3">{d.attendance_pct != null ? `${d.attendance_pct}%` : 'N/A'}</td>
                </tr>
              ))}
              {departments.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-gray-400">No departments found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
