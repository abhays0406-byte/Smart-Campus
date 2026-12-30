import { useState, useEffect, useCallback } from 'react'
import API from '../../services/api'
import { UserPlus, Search, KeyRound, Power, Edit3 } from 'lucide-react'

const ROLES = ['super_admin', 'director', 'dean', 'hod', 'teacher', 'student', 'parent', 'college_admin']

export default function SuperAdminUsersTab() {
  const [users, setUsers] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')

  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [deptFilter, setDeptFilter] = useState('')
  const [search, setSearch] = useState('')

  const [showCreate, setShowCreate] = useState(false)
  const [createForm, setCreateForm] = useState({ name: '', email: '', password: '', role: 'student' })
  const [editingUser, setEditingUser] = useState(null)
  const [resetTarget, setResetTarget] = useState(null)
  const [newPassword, setNewPassword] = useState('')
  const [busy, setBusy] = useState(false)

  const currentUser = JSON.parse(localStorage.getItem('user') || '{}')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = {}
      if (roleFilter) params.role = roleFilter
      if (statusFilter) params.status = statusFilter
      if (deptFilter) params.department_id = deptFilter

      const [uRes, dRes] = await Promise.all([
        API.get('/super-admin/users', { params }),
        API.get('/super-admin/departments'),
      ])
      setUsers(uRes.data.users || [])
      setDepartments(dRes.data.departments || [])
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users')
    } finally {
      setLoading(false)
    }
  }, [roleFilter, statusFilter, deptFilter])

  useEffect(() => {
    loadData()
  }, [loadData])

  const filtered = users.filter((u) => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.institutional_id?.toLowerCase().includes(q) ||
      u.role?.toLowerCase().includes(q)
    )
  })

  const handleCreate = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    setMsg('')
    try {
      await API.post('/super-admin/users', createForm)
      setMsg('User created successfully')
      setCreateForm({ name: '', email: '', password: '', role: 'student' })
      setShowCreate(false)
      await loadData()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create user')
    } finally {
      setBusy(false)
    }
  }

  const handleUpdate = async (e) => {
    e.preventDefault()
    if (!editingUser) return
    setBusy(true)
    setError('')
    setMsg('')
    try {
      await API.patch(`/super-admin/users/${editingUser.id}`, {
        name: editingUser.name,
        role: editingUser.role,
        is_active: editingUser.is_active,
      })
      setMsg('User updated successfully')
      setEditingUser(null)
      await loadData()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update user')
    } finally {
      setBusy(false)
    }
  }

  const handleToggle = async (u) => {
    setError('')
    setMsg('')
    try {
      await API.patch(`/super-admin/users/${u.id}/toggle`)
      setMsg(`User ${u.is_active ? 'deactivated' : 'activated'} successfully`)
      await loadData()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to toggle user status')
    }
  }

  const handleResetPassword = async (e) => {
    e.preventDefault()
    if (!resetTarget) return
    setBusy(true)
    setError('')
    setMsg('')
    try {
      await API.post(`/super-admin/users/${resetTarget.id}/reset-password`, { new_password: newPassword })
      setMsg(`Password reset for ${resetTarget.email}`)
      setResetTarget(null)
      setNewPassword('')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset password')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#142B4A]">User Directory & Lifecycle</h1>
          <p className="text-sm text-gray-500">Create, edit, activate/deactivate accounts and reset passwords</p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-[#7B1113] text-white hover:opacity-90"
        >
          <UserPlus size={14} /> {showCreate ? 'Close Form' : 'Create User'}
        </button>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}
      {msg && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">{msg}</div>}

      {showCreate && (
        <form onSubmit={handleCreate} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={createForm.name}
              onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
              className="w-full px-3 py-2 text-xs border rounded-lg"
              placeholder="Jane Doe"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Email</label>
            <input
              type="email"
              required
              value={createForm.email}
              onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
              className="w-full px-3 py-2 text-xs border rounded-lg"
              placeholder="user@smartcampus.edu"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={createForm.password}
              onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
              className="w-full px-3 py-2 text-xs border rounded-lg"
              placeholder="Min 6 chars"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Role</label>
            <select
              value={createForm.role}
              onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })}
              className="w-full px-3 py-2 text-xs border rounded-lg bg-white"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-2 rounded-lg text-xs font-medium bg-[#142B4A] text-white hover:opacity-90 disabled:opacity-50"
          >
            {busy ? 'Creating...' : 'Save User'}
          </button>
        </form>
      )}

      {editingUser && (
        <form onSubmit={handleUpdate} className="bg-blue-50/60 rounded-xl p-4 border border-blue-200 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Edit Name</label>
            <input
              type="text"
              required
              value={editingUser.name}
              onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
              className="w-full px-3 py-2 text-xs border rounded-lg bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Role</label>
            <select
              value={editingUser.role}
              disabled={editingUser.id === currentUser.id}
              onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
              className="w-full px-3 py-2 text-xs border rounded-lg bg-white disabled:bg-gray-100"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2 py-2">
            <input
              id="edit-active"
              type="checkbox"
              disabled={editingUser.id === currentUser.id}
              checked={!!editingUser.is_active}
              onChange={(e) => setEditingUser({ ...editingUser, is_active: e.target.checked })}
            />
            <label htmlFor="edit-active" className="text-xs text-gray-700">Active</label>
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="px-3 py-2 rounded-lg text-xs font-medium bg-[#142B4A] text-white">
              Update
            </button>
            <button type="button" onClick={() => setEditingUser(null)} className="px-3 py-2 rounded-lg text-xs font-medium bg-white border">
              Cancel
            </button>
          </div>
        </form>
      )}

      {resetTarget && (
        <form onSubmit={handleResetPassword} className="bg-amber-50 rounded-xl p-4 border border-amber-200 flex flex-col sm:flex-row gap-3 items-end">
          <div className="flex-1 w-full">
            <label className="block text-xs font-medium text-amber-900 mb-1">
              New Password for {resetTarget.name} ({resetTarget.email})
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3 py-2 text-xs border rounded-lg bg-white"
              placeholder="Minimum 6 characters"
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="px-3 py-2 rounded-lg text-xs font-medium bg-[#7B1113] text-white">
              Confirm Reset
            </button>
            <button type="button" onClick={() => { setResetTarget(null); setNewPassword('') }} className="px-3 py-2 rounded-lg text-xs font-medium bg-white border">
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, roll/emp ID..."
            className="w-full pl-8 pr-3 py-2 text-xs border rounded-lg"
          />
        </div>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="px-3 py-2 text-xs border rounded-lg bg-white">
          <option value="">All Roles</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 text-xs border rounded-lg bg-white">
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="px-3 py-2 text-xs border rounded-lg bg-white">
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>{d.code} - {d.name}</option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-gray-500">Loading users...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 text-gray-600 uppercase">
                <tr>
                  <th className="py-2.5 px-3">Name</th>
                  <th className="py-2.5 px-3">Email</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">ID / Dept</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((u) => {
                  const isSelf = u.id === currentUser.id
                  return (
                    <tr key={u.id} className="hover:bg-gray-50">
                      <td className="py-2.5 px-3 font-medium text-gray-800">{u.name}</td>
                      <td className="py-2.5 px-3 text-gray-600">{u.email}</td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700">
                          {u.role}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-gray-500">
                        {u.institutional_id || '-'} {u.dept_code ? `(${u.dept_code})` : ''}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${u.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                          {u.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right space-x-1 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setEditingUser({ ...u })}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] hover:bg-gray-100"
                          title="Edit User"
                        >
                          <Edit3 size={12} /> Edit
                        </button>
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => handleToggle(u)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] hover:bg-gray-100 disabled:opacity-40"
                          title={isSelf ? 'Cannot deactivate self' : 'Toggle Active'}
                        >
                          <Power size={12} /> {u.is_active ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          onClick={() => { setResetTarget(u); setNewPassword('') }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] hover:bg-gray-100"
                          title="Reset Password"
                        >
                          <KeyRound size={12} /> Reset
                        </button>
                      </td>
                    </tr>
                  )
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-400">No users match your filters.</td>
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
