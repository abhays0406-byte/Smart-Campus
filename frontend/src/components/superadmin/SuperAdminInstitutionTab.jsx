import { useState, useEffect } from 'react'
import API from '../../services/api'
import { Building2, PlusCircle } from 'lucide-react'

export default function SuperAdminInstitutionTab({ mode = 'institution' }) {
  const [departments, setDepartments] = useState([])
  const [settings, setSettings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [deptForm, setDeptForm] = useState({ name: '', code: '' })
  const [busy, setBusy] = useState(false)

  const loadData = async () => {
    setLoading(true)
    setError('')
    try {
      const [dRes, sRes] = await Promise.all([
        API.get('/super-admin/departments'),
        API.get('/super-admin/settings'),
      ])
      setDepartments(dRes.data.departments || [])
      setSettings(sRes.data.settings || [])
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load institution data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleCreateDept = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    setMsg('')
    try {
      await API.post('/super-admin/departments', deptForm)
      setMsg(`Department ${deptForm.code.toUpperCase()} created`)
      setDeptForm({ name: '', code: '' })
      await loadData()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create department')
    } finally {
      setBusy(false)
    }
  }

  const instSetting = settings.find((s) => s.setting_key === 'institution_profile')?.setting_value || {}

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#142B4A]">
          {mode === 'departments' ? 'Departments Management' : 'Institution & Campus Governance'}
        </h1>
        <p className="text-sm text-gray-500">
          {mode === 'departments'
            ? 'Create and monitor academic departments, student intake, and faculty strength'
            : 'Institutional identity, active academic cycle, and departmental structure'}
        </p>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}
      {msg && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">{msg}</div>}

      {mode === 'institution' && (
        <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <div className="text-xs text-gray-500">Institution Name</div>
            <div className="text-sm font-bold text-[#142B4A] mt-0.5">{instSetting.name || 'Smart Campus Institute'}</div>
          </div>
          <div>
            <div className="text-xs text-gray-500">Institution Code</div>
            <div className="text-sm font-bold text-[#7B1113] mt-0.5">{instSetting.code || 'SCIT'}</div>
          </div>
          <div>
            <div className="text-xs text-gray-500">Active Academic Year</div>
            <div className="text-sm font-bold text-emerald-700 mt-0.5">{instSetting.academic_year || '2026-27'}</div>
          </div>
        </div>
      )}

      <form onSubmit={handleCreateDept} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Department Name</label>
          <input
            type="text"
            required
            value={deptForm.name}
            onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
            placeholder="e.g. Data Science & AI"
            className="w-full px-3 py-2 text-xs border rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Department Code</label>
          <input
            type="text"
            required
            maxLength={15}
            value={deptForm.code}
            onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })}
            placeholder="e.g. DSAI"
            className="w-full px-3 py-2 text-xs border rounded-lg uppercase"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-[#7B1113] text-white hover:opacity-90 disabled:opacity-50"
        >
          <PlusCircle size={14} /> {busy ? 'Adding...' : 'Add Department'}
        </button>
      </form>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-gray-500">Loading departments...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 text-gray-600 uppercase">
                <tr>
                  <th className="py-2.5 px-3">Code</th>
                  <th className="py-2.5 px-3">Department Name</th>
                  <th className="py-2.5 px-3">Students</th>
                  <th className="py-2.5 px-3">Faculty</th>
                  <th className="py-2.5 px-3">Courses</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {departments.map((d) => (
                  <tr key={d.id} className="hover:bg-gray-50">
                    <td className="py-2.5 px-3 font-semibold text-[#7B1113] flex items-center gap-1.5">
                      <Building2 size={13} /> {d.code}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-gray-800">{d.name}</td>
                    <td className="py-2.5 px-3">{d.students_count}</td>
                    <td className="py-2.5 px-3">{d.faculty_count}</td>
                    <td className="py-2.5 px-3">{d.courses_count}</td>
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
        )}
      </div>
    </div>
  )
}
