import { useState, useEffect } from 'react'
import API from '../../services/api'
import { Search, ShieldCheck } from 'lucide-react'

export default function SuperAdminLeadershipTab() {
  const [staff, setStaff] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const res = await API.get('/super-admin/leadership')
        setStaff(res.data.leadership || [])
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load leadership & staff')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const filtered = staff.filter((s) => {
    if (roleFilter && s.role !== roleFilter) return false
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      s.name?.toLowerCase().includes(q) ||
      s.email?.toLowerCase().includes(q) ||
      s.employee_id?.toLowerCase().includes(q) ||
      s.dept_code?.toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#142B4A]">Leadership & Staff Directory</h1>
        <p className="text-sm text-gray-500">Directors, Deans, HODs, College Admins, and Faculty across all departments</p>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}

      <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, employee ID, dept..."
            className="w-full pl-8 pr-3 py-2 text-xs border rounded-lg"
          />
        </div>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="px-3 py-2 text-xs border rounded-lg bg-white">
          <option value="">All Leadership & Staff Roles</option>
          <option value="director">Director</option>
          <option value="dean">Dean</option>
          <option value="hod">HOD</option>
          <option value="college_admin">College Admin</option>
          <option value="teacher">Teacher</option>
        </select>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-gray-500">Loading staff directory...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 text-gray-600 uppercase">
                <tr>
                  <th className="py-2.5 px-3">Name</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Employee ID</th>
                  <th className="py-2.5 px-3">Designation</th>
                  <th className="py-2.5 px-3">Department</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-gray-50">
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-gray-800">{s.name}</div>
                      <div className="text-[11px] text-gray-400">{s.email}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 text-[#142B4A]">
                        <ShieldCheck size={11} /> {s.role}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-gray-600">{s.employee_id || '-'}</td>
                    <td className="py-2.5 px-3 text-gray-600">{s.designation || '-'}</td>
                    <td className="py-2.5 px-3 text-gray-600">{s.dept_code ? `${s.dept_code} - ${s.department_name}` : 'Institution-wide'}</td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${s.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                        {s.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-400">No leadership or staff records found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
