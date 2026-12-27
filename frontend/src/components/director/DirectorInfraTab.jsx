import { useState, useEffect } from 'react'
import API from '../../services/api'
import { AlertCircle, BookOpen, Calendar, Info } from 'lucide-react'

export default function DirectorInfraTab() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    API.get('/director/infrastructure')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load infrastructure overview'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">Loading infrastructure...</div>
  if (error) return <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm flex items-center gap-2"><AlertCircle size={16} />{error}</div>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#142B4A]">Infrastructure Monitoring</h1>
        <p className="text-sm text-gray-500">Actual classroom/lab timetable utilization, library inventory, and campus events.</p>
      </div>

      {data?.maintenance_note && (
        <div className="bg-blue-50 border border-blue-200 text-blue-800 rounded-xl p-4 text-xs flex items-center gap-2">
          <Info size={16} /> <span>{data.maintenance_note}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-4"><p className="text-xs text-gray-500">Active Scheduled Rooms</p><p className="text-2xl font-bold text-[#142B4A] mt-1">{data?.rooms?.length || 0}</p></div>
        <div className="bg-white rounded-xl shadow-sm p-4"><p className="text-xs text-gray-500 flex items-center gap-1"><BookOpen size={13} /> Library Inventory</p><p className="text-2xl font-bold text-[#14B8A6] mt-1">{data?.library?.available_copies || 0} / {data?.library?.total_copies || 0}</p><p className="text-[11px] text-gray-400">{data?.library?.total_titles || 0} titles</p></div>
        <div className="bg-white rounded-xl shadow-sm p-4"><p className="text-xs text-gray-500 flex items-center gap-1"><Calendar size={13} /> Campus Events</p><p className="text-2xl font-bold text-[#B5541A] mt-1">{data?.campus_events_count || 0}</p></div>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-gray-100"><h2 className="font-semibold text-[#142B4A] text-sm">Classroom &amp; Lab Utilization (From Timetable)</h2></div>
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F5F7FA] text-xs text-gray-500 uppercase"><tr><th className="px-4 py-2.5">Room / Lab</th><th className="px-4 py-2.5">Department</th><th className="px-4 py-2.5">Scheduled Slots/Week</th></tr></thead>
          <tbody className="divide-y divide-gray-100">
            {(data?.rooms || []).map((r, i) => (
              <tr key={i} className="hover:bg-[#F5F7FA]">
                <td className="px-4 py-2.5 font-medium text-[#142B4A]">{r.room}</td>
                <td className="px-4 py-2.5 text-gray-600">{r.dept_code}</td>
                <td className="px-4 py-2.5 font-semibold text-[#14B8A6]">{r.scheduled_slots}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {(!data?.rooms || data.rooms.length === 0) && <p className="text-center text-gray-400 py-8 text-sm">No room utilization records found.</p>}
      </div>
    </div>
  )
}
