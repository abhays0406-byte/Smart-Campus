import { useState, useEffect } from 'react'
import API from '../../services/api'
import { ShieldCheck, Save } from 'lucide-react'

const ALL_PERMISSIONS = [
  'manage_users',
  'manage_roles',
  'manage_settings',
  'manage_departments',
  'view_all_departments',
  'approve_leaves',
  'manage_exams',
  'manage_fees',
  'view_finance',
  'publish_notices',
  'mark_attendance',
  'view_own_data',
]

export default function SuperAdminRolesTab() {
  const [roles, setRoles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [savingRole, setSavingRole] = useState('')

  const loadRoles = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await API.get('/super-admin/roles')
      setRoles(res.data.roles || [])
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load roles')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRoles()
  }, [])

  const togglePerm = (roleName, perm) => {
    setRoles((prev) =>
      prev.map((r) => {
        if (r.role_name !== roleName) return r
        const current = Array.isArray(r.permissions) ? r.permissions : []
        const next = current.includes(perm)
          ? current.filter((p) => p !== perm)
          : [...current, perm]
        return { ...r, permissions: next }
      })
    )
  }

  const handleSave = async (role) => {
    setSavingRole(role.role_name)
    setError('')
    setMsg('')
    try {
      await API.patch(`/super-admin/roles/${role.role_name}`, {
        permissions: Array.isArray(role.permissions) ? role.permissions : [],
      })
      setMsg(`Updated permissions for ${role.display_name || role.role_name}`)
      await loadRoles()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update role permissions')
    } finally {
      setSavingRole('')
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#142B4A]">Roles & Permission Matrix</h1>
        <p className="text-sm text-gray-500">Govern RBAC capabilities across institutional portals (Super Admin exclusivity enforced)</p>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}
      {msg && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">{msg}</div>}

      {loading ? (
        <div className="bg-white rounded-xl shadow-sm p-8 text-center text-xs text-gray-500">Loading roles...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {roles.map((r) => {
            const perms = Array.isArray(r.permissions) ? r.permissions : []
            return (
              <div key={r.role_name} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={16} className="text-[#7B1113]" />
                    <div>
                      <div className="text-sm font-bold text-[#142B4A]">{r.display_name || r.role_name}</div>
                      <div className="text-[11px] text-gray-400">{r.role_name}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={savingRole === r.role_name}
                    onClick={() => handleSave(r)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#142B4A] text-white hover:opacity-90 disabled:opacity-50"
                  >
                    <Save size={12} /> {savingRole === r.role_name ? 'Saving...' : 'Save'}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100">
                  {ALL_PERMISSIONS.map((perm) => {
                    const restricted = perm === 'manage_roles' && r.role_name !== 'super_admin'
                    return (
                      <label key={perm} className={`flex items-center gap-2 text-xs ${restricted ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}>
                        <input
                          type="checkbox"
                          disabled={restricted}
                          checked={perms.includes(perm)}
                          onChange={() => togglePerm(r.role_name, perm)}
                        />
                        <span className="truncate text-gray-700">{perm}</span>
                      </label>
                    )
                  })}
                </div>
              </div>
            )
          })}
          {roles.length === 0 && (
            <div className="col-span-2 bg-white rounded-xl p-8 text-center text-xs text-gray-400">
              No role permissions configured.
            </div>
          )}
        </div>
      )}
    </div>
  )
}
