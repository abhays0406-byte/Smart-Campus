import { useState, useEffect } from 'react'
import API from '../../services/api'
import { AlertCircle } from 'lucide-react'

export default function DirectorLeadershipTab() {
  const [deans, setDeans] = useState([])
  const [hods, setHods] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([API.get('/director/deans'), API.get('/director/hods')])
      .then(([dRes, hRes]) => {
        setDeans(dRes.data?.deans || [])
        setHods(hRes.data?.hods || [])
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load leadership directory'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">Loading Deans &amp; HODs...</div>
  if (error) return <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm flex items-center gap-2"><AlertCircle size={16} />{error}</div>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#142B4A]">Deans &amp; HODs Governance</h1>
        <p className="text-sm text-gray-500">Institutional leadership assignments, department scopes, and administrative activity.</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-gray-100">
          <h2 className="font-semibold text-[#142B4A] text-sm">Deans ({deans.length})</h2>
        </div>
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F5F7FA] text-xs text-gray-500 uppercase">
            <tr>
              <th className="px-4 py-2.5">ID</th>
              <th className="px-4 py-2.5">Name</th>
              <th className="px-4 py-2.5">Designation</th>
              <th className="px-4 py-2.5">Authorized Departments</th>
              <th className="px-4 py-2.5">Audit Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {deans.map((d) => (
              <tr key={d.id} className="hover:bg-[#F5F7FA]">
                <td className="px-4 py-2.5 font-medium text-[#7B1113]">{d.employee_id}</td>
                <td className="px-4 py-2.5">
                  <div className="font-medium text-gray-900">{d.name}</div>
                  <div className="text-xs text-gray-400">{d.email}</div>
                </td>
                <td className="px-4 py-2.5 text-xs text-gray-600">{d.designation}</td>
                <td className="px-4 py-2.5">
                  <div className="flex flex-wrap gap-1">
                    {(d.authorized_departments || []).map((code) => (
                      <span key={code} className="text-[11px] px-2 py-0.5 rounded bg-[#7B1113]/10 text-[#7B1113] font-medium">{code}</span>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-2.5 text-xs text-gray-700">{d.audit_actions}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-gray-100">
          <h2 className="font-semibold text-[#142B4A] text-sm">Heads of Department ({hods.length})</h2>
        </div>
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F5F7FA] text-xs text-gray-500 uppercase">
            <tr>
              <th className="px-4 py-2.5">ID</th>
              <th className="px-4 py-2.5">Name</th>
              <th className="px-4 py-2.5">Department</th>
              <th className="px-4 py-2.5">Students / Faculty</th>
              <th className="px-4 py-2.5">Weekly Slots</th>
              <th className="px-4 py-2.5">Leaves Reviewed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {hods.map((h) => (
              <tr key={h.id} className="hover:bg-[#F5F7FA]">
                <td className="px-4 py-2.5 font-medium text-[#142B4A]">{h.employee_id}</td>
                <td className="px-4 py-2.5">
                  <div className="font-medium text-gray-900">{h.name}</div>
                  <div className="text-xs text-gray-400">{h.email}</div>
                </td>
                <td className="px-4 py-2.5 text-xs text-gray-700">{h.department_name} ({h.dept_code})</td>
                <td className="px-4 py-2.5 text-xs text-gray-600">{h.dept_students} / {h.dept_faculty}</td>
                <td className="px-4 py-2.5 text-xs text-gray-700">{h.weekly_slots}</td>
                <td className="px-4 py-2.5 text-xs text-gray-700">{h.leaves_reviewed}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
