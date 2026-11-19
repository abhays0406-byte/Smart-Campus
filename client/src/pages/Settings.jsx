import { useState } from 'react'
import Sidebar from '../layouts/Sidebar'
import Navbar from '../layouts/Navbar'
import API from '../services/api'
import { Save, KeyRound, User } from 'lucide-react'

export default function Settings() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const [tab, setTab] = useState('profile')
  const [profile, setProfile] = useState({ name: user.name || '' })
  const [password, setPassword] = useState({ current: '', new_password: '', confirm: '' })
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')

  const handleProfileSave = async (e) => {
    e.preventDefault()
    setMsg('')
    setError('')
    try {
      await API.patch('/users/profile', profile)
      const updated = { ...user, name: profile.name }
      localStorage.setItem('user', JSON.stringify(updated))
      setMsg('Profile updated successfully')
    } catch {
      setError('Failed to update profile')
    }
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    setMsg('')
    setError('')
    if (password.new_password !== password.confirm)
      return setError('Passwords do not match')
    if (password.new_password.length < 6)
      return setError('Password must be at least 6 characters')
    try {
      await API.patch('/users/password', { current: password.current, new_password: password.new_password })
      setPassword({ current: '', new_password: '', confirm: '' })
      setMsg('Password changed successfully')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to change password')
    }
  }

  return (
    <div className="flex h-screen bg-[#F5F7FA] overflow-hidden">
      <Sidebar open={sidebarOpen} />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Navbar onToggle={() => setSidebarOpen(!sidebarOpen)} user={user} />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-[#142B4A]">Settings</h1>
            <p className="text-gray-500 text-sm mt-0.5">Manage your account settings</p>
          </div>

          <div className="flex gap-2 mb-6">
            {[['profile', 'Profile', User], ['password', 'Change Password', KeyRound]].map(([t, l, Icon]) => (
              <button key={t} onClick={() => { setTab(t); setMsg(''); setError('') }}
                className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-colors ${tab === t ? 'bg-[#142B4A] text-white' : 'bg-white text-gray-500 hover:bg-gray-100'}`}>
                <Icon size={15} />{l}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-xl shadow-sm p-8 max-w-lg">
            {tab === 'profile' && (
              <form onSubmit={handleProfileSave} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                  <input value={profile.name} onChange={e => setProfile({ ...profile, name: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input value={user.email} disabled
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm bg-gray-50 text-gray-400 cursor-not-allowed" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                  <input value={user.role?.replace('_', ' ')} disabled
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm bg-gray-50 text-gray-400 cursor-not-allowed capitalize" />
                </div>
                {msg && <p className="text-green-600 text-sm">{msg}</p>}
                {error && <p className="text-red-500 text-sm">{error}</p>}
                <button type="submit"
                  className="flex items-center gap-2 bg-[#142B4A] hover:bg-[#1a3a63] text-white px-6 py-2.5 rounded-lg text-sm font-medium transition-colors">
                  <Save size={15} /> Save Changes
                </button>
              </form>
            )}

            {tab === 'password' && (
              <form onSubmit={handlePasswordChange} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
                  <input type="password" value={password.current} onChange={e => setPassword({ ...password, current: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" placeholder="••••••••" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                  <input type="password" value={password.new_password} onChange={e => setPassword({ ...password, new_password: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" placeholder="••••••••" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
                  <input type="password" value={password.confirm} onChange={e => setPassword({ ...password, confirm: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" placeholder="••••••••" />
                </div>
                {msg && <p className="text-green-600 text-sm">{msg}</p>}
                {error && <p className="text-red-500 text-sm">{error}</p>}
                <button type="submit"
                  className="flex items-center gap-2 bg-[#142B4A] hover:bg-[#1a3a63] text-white px-6 py-2.5 rounded-lg text-sm font-medium transition-colors">
                  <KeyRound size={15} /> Change Password
                </button>
              </form>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
