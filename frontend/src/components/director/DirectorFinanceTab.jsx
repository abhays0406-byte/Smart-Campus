import { useState, useEffect } from 'react'
import API from '../../services/api'
import { IndianRupee, AlertCircle } from 'lucide-react'

export default function DirectorFinanceTab() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    API.get('/director/finance')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load financial overview'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">Loading financial overview...</div>
  if (error) return <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm flex items-center gap-2"><AlertCircle size={16} />{error}</div>

  const s = data?.summary || {}

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#142B4A]">Finance &amp; Fee Overview (Read-Only)</h1>
        <p className="text-sm text-gray-500">Institution-wide fee demand, collections, pending dues, and department breakdown.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-4"><p className="text-xs text-gray-500 flex items-center gap-1"><IndianRupee size={13} /> Total Demand</p><p className="text-2xl font-bold text-[#142B4A] mt-1">₹{Number(s.total_demand || 0).toLocaleString()}</p></div>
        <div className="bg-white rounded-xl shadow-sm p-4"><p className="text-xs text-gray-500">Collected Fees</p><p className="text-2xl font-bold text-green-600 mt-1">₹{Number(s.total_collected || 0).toLocaleString()}</p></div>
        <div className="bg-white rounded-xl shadow-sm p-4"><p className="text-xs text-gray-500">Pending Dues</p><p className="text-2xl font-bold text-red-500 mt-1">₹{Number(s.total_pending || 0).toLocaleString()}</p></div>
        <div className="bg-white rounded-xl shadow-sm p-4"><p className="text-xs text-gray-500">Collection %</p><p className="text-2xl font-bold text-[#14B8A6] mt-1">{s.collection_pct ?? 0}%</p></div>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-gray-100"><h2 className="font-semibold text-[#142B4A] text-sm">Department-wise Fee Breakdown</h2></div>
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F5F7FA] text-xs text-gray-500 uppercase">
            <tr><th className="px-4 py-2.5">Department</th><th className="px-4 py-2.5">Demand</th><th className="px-4 py-2.5">Collected</th><th className="px-4 py-2.5">Pending</th><th className="px-4 py-2.5">Collection %</th></tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {(data?.by_department || []).map((d) => (
              <tr key={d.id} className="hover:bg-[#F5F7FA]">
                <td className="px-4 py-2.5 font-medium text-[#142B4A]">{d.department_name} ({d.dept_code})</td>
                <td className="px-4 py-2.5">₹{Number(d.total_demand).toLocaleString()}</td>
                <td className="px-4 py-2.5 text-green-600 font-medium">₹{Number(d.total_collected).toLocaleString()}</td>
                <td className="px-4 py-2.5 text-red-500">₹{Number(d.pending).toLocaleString()}</td>
                <td className="px-4 py-2.5 font-semibold">{d.collection_pct}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
