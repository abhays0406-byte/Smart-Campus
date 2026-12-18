import { useEffect, useState } from 'react'
import { BookOpen, Clock, AlertTriangle, CheckCircle2, Users } from 'lucide-react'
import API from '../../services/api'
import TeacherAssignmentsTab from './TeacherAssignmentsTab'

export default function HODAssignmentsMonitoring() {
  const [subTab, setSubTab] = useState('monitoring') // 'monitoring' | 'teaching'
  const [overview, setOverview] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (subTab !== 'monitoring') return
    let active = true
    API.get('/assignments/overview')
      .then(res => {
        if (!active) return
        setOverview(res.data)
        setError('')
      })
      .catch(err => {
        if (!active) return
        setError(err.response?.data?.message || 'Failed to load department assignment overview')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [subTab])

  const summary = overview?.summary || {
    total_assignments: 0,
    active_assignments: 0,
    overdue_assignments: 0,
    total_submissions: 0,
    pending_submissions: 0,
  }
  const teacherActivity = overview?.teacher_activity || []
  const subjectProgress = overview?.subject_progress || []

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#142B4A]">Department Assignments</h1>
          <p className="text-sm text-gray-500 mt-0.5">Monitor faculty assignment activity and student submission progress</p>
        </div>
        <div className="inline-flex bg-white rounded-xl p-1 shadow-sm border border-gray-200 self-start">
          <button
            type="button"
            onClick={() => setSubTab('monitoring')}
            className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
              subTab === 'monitoring' ? 'bg-[#142B4A] text-white' : 'text-gray-600 hover:text-[#142B4A]'
            }`}
          >
            Department Overview
          </button>
          <button
            type="button"
            onClick={() => setSubTab('teaching')}
            className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
              subTab === 'teaching' ? 'bg-[#142B4A] text-white' : 'text-gray-600 hover:text-[#142B4A]'
            }`}
          >
            My Teaching Assignments
          </button>
        </div>
      </div>

      {subTab === 'teaching' ? (
        <TeacherAssignmentsTab />
      ) : loading ? (
        <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500 text-sm">
          Loading department assignment overview...
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm">
          {error}
        </div>
      ) : (
        <>
          {/* 5 Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[
              { label: 'Total Assignments', value: summary.total_assignments, icon: BookOpen, color: 'text-[#142B4A]' },
              { label: 'Active', value: summary.active_assignments, icon: Clock, color: 'text-[#14B8A6]' },
              { label: 'Overdue', value: summary.overdue_assignments, icon: AlertTriangle, color: 'text-red-600' },
              { label: 'Total Submissions', value: summary.total_submissions, icon: CheckCircle2, color: 'text-emerald-600' },
              { label: 'Pending Submissions', value: summary.pending_submissions, icon: Users, color: 'text-amber-600' },
            ].map(c => (
              <div key={c.label} className="bg-white rounded-xl shadow-sm p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-500">{c.label}</span>
                  <c.icon size={16} className={c.color} />
                </div>
                <p className={`text-2xl font-bold mt-2 ${c.color}`}>{c.value}</p>
              </div>
            ))}
          </div>

          {/* Teacher-wise Assignment Activity */}
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100">
              <h2 className="text-base font-semibold text-[#142B4A]">Teacher-wise Assignment Activity</h2>
            </div>
            {teacherActivity.length === 0 ? (
              <p className="text-center text-gray-400 py-8 text-sm">No faculty assignments created in this department yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F5F7FA] border-b border-gray-200">
                    <tr>
                      <th className="text-left px-4 py-3 text-gray-500 font-medium">Faculty</th>
                      <th className="text-left px-4 py-3 text-gray-500 font-medium">Total</th>
                      <th className="text-left px-4 py-3 text-gray-500 font-medium">Published</th>
                      <th className="text-left px-4 py-3 text-gray-500 font-medium">Submissions</th>
                      <th className="text-left px-4 py-3 text-gray-500 font-medium">Evaluated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {teacherActivity.map((t, idx) => (
                      <tr key={t.teacher_id || idx} className="hover:bg-[#F5F7FA]">
                        <td className="px-4 py-3 font-medium text-[#142B4A]">{t.teacher_name}</td>
                        <td className="px-4 py-3 text-gray-600">{t.total_assignments}</td>
                        <td className="px-4 py-3 text-gray-600">{t.published_count}</td>
                        <td className="px-4 py-3 text-gray-600">{t.total_submissions}</td>
                        <td className="px-4 py-3 text-emerald-700 font-medium">{t.evaluated_count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Subject-wise Submission Progress */}
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100">
              <h2 className="text-base font-semibold text-[#142B4A]">Subject-wise Submission Progress</h2>
            </div>
            {subjectProgress.length === 0 ? (
              <p className="text-center text-gray-400 py-8 text-sm">No subject assignment progress available yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F5F7FA] border-b border-gray-200">
                    <tr>
                      <th className="text-left px-4 py-3 text-gray-500 font-medium">Subject</th>
                      <th className="text-left px-4 py-3 text-gray-500 font-medium">Cohort</th>
                      <th className="text-left px-4 py-3 text-gray-500 font-medium">Assignments</th>
                      <th className="text-left px-4 py-3 text-gray-500 font-medium">Submissions</th>
                      <th className="text-left px-4 py-3 text-gray-500 font-medium">Evaluated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {subjectProgress.map((s, idx) => (
                      <tr key={`${s.subject}-${s.semester}-${s.section}-${idx}`} className="hover:bg-[#F5F7FA]">
                        <td className="px-4 py-3 font-medium text-[#142B4A]">
                          {s.subject}{s.subject_code ? ` (${s.subject_code})` : ''}
                        </td>
                        <td className="px-4 py-3 text-gray-600">Sem {s.semester} • {s.section}</td>
                        <td className="px-4 py-3 text-gray-600">{s.total_assignments}</td>
                        <td className="px-4 py-3 text-gray-600">{s.total_submissions}</td>
                        <td className="px-4 py-3 text-emerald-700 font-medium">{s.evaluated_count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
