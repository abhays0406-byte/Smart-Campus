import { useState, useEffect } from 'react'
import API from '../../services/api'
import { AlertCircle } from 'lucide-react'

export default function DeanHODsTab() {
  const [hods, setHods] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    API.get('/dean/hods')
      .then((res) => setHods(res.data?.hods || []))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load HODs'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">Loading HODs...</div>
  if (error) return <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm flex items-center gap-2"><AlertCircle size={16} />{error}</div>

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#7B1113]">Heads of Department ({hods.length})</h1>
        <p className="text-sm text-gray-500">Department assignments, teaching workload, and administrative activity (read-only).</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F5F7FA] border-b border-gray-200 text-xs text-gray-500 uppercase">
            <tr>
              <th className="px-4 py-3">Employee ID</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Department</th>
              <th className="px-4 py-3">Designation</th>
              <th className="px-4 py-3">Weekly Slots</th>
              <th className="px-4 py-3">Classes Marked</th>
              <th className="px-4 py-3">Leaves Reviewed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {hods.map((h) => (
              <tr key={h.id} className="hover:bg-[#F5F7FA]">
                <td className="px-4 py-3 font-medium text-[#7B1113]">{h.employee_id}</td>
                <td className="px-4 py-3">
                  <div className="font-medium text-gray-900">{h.name}</div>
                  <div className="text-xs text-gray-400">{h.email}</div>
                </td>
                <td className="px-4 py-3 text-xs text-gray-700">{h.department_name} ({h.dept_code})</td>
                <td className="px-4 py-3 text-xs text-gray-600">{h.designation}</td>
                <td className="px-4 py-3 text-xs text-gray-700">{h.weekly_slots}</td>
                <td className="px-4 py-3 text-xs text-gray-700">{h.classes_marked}</td>
                <td className="px-4 py-3 text-xs text-gray-700">{h.leaves_reviewed}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {hods.length === 0 && <p className="text-center text-gray-400 py-10 text-sm">No HODs found in authorized scope.</p>}
      </div>
    </div>
  )
}
