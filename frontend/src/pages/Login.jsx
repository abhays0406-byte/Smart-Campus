import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import API from '../services/api'

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await API.post('/auth/login', form)
      localStorage.setItem('token', res.data.token)
      localStorage.setItem('user', JSON.stringify(res.data.user))
      const role = res.data.user.role
      if (role === 'student') navigate('/student')
      else if (role === 'teacher') navigate('/teacher')
      else if (role === 'hod') navigate('/hod')
      else if (role === 'parent') navigate('/parent')
      else if (role === 'director') navigate('/director')
      else if (role === 'dean') navigate('/dean')
      else if (role === 'super_admin') navigate('/super-admin')
      else navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex">

      {/* Left panel */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-[#7B1113] p-12 relative overflow-hidden">        
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "url('/images/slider1.jpg')", backgroundSize: 'cover', backgroundPosition: 'center' }} />
        <div className="absolute inset-0 bg-[#7B1113]/60" />
        <div className="relative z-10 flex items-center gap-3">
          <img src="/images/ITMImage.jpg" alt="ITM" className="h-14 w-auto object-contain rounded" />
          <img src="/images/30years.png" alt="30 Years" className="h-12 w-auto object-contain" />
          <img src="/images/NBALogo.jpeg" alt="NBA" className="h-12 w-auto object-contain" />
        </div>
        <div className="relative z-10">
          <h1 className="text-5xl font-black text-white leading-tight mb-3">Smart<br />Campus</h1>
          <p className="text-white/60 text-lg leading-relaxed max-w-sm">
            Intelligent College Management System for ITM Gwalior — managing students, teachers, attendance, exams & more.
          </p>
        </div>
        <div className="relative z-10 flex gap-8">
          {[['29+', 'Years'], ['15K+', 'Alumni'], ['91%', 'Placement']].map(([v, l]) => (
            <div key={l}>
              <div className="text-2xl font-black text-white">{v}</div>
              <div className="text-white/50 text-xs uppercase tracking-wider">{l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">

          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <img src="/images/ITMImage.jpg" alt="ITM" className="h-10 w-auto object-contain" />
            <span className="font-black text-[#7B1113] text-lg">Smart Campus</span>
          </div>

          <h2 className="text-2xl font-black text-[#7B1113] mb-1">Welcome Back</h2>
          <p className="text-gray-400 text-sm mb-8">Sign in to access your portal</p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email / Mobile / Employee ID</label>
              <input
                type="text"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="Enter your login ID"
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30 focus:border-[#7B1113] transition"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Password</label>
              <input
                type="password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30 focus:border-[#7B1113] transition"
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 rounded-xl">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#7B1113] hover:bg-[#5a0d0f] text-white font-bold py-3 rounded-xl transition disabled:opacity-60 text-sm tracking-wide"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-gray-100">
            <p className="text-xs text-gray-400 text-center mb-3">Quick access portals</p>
            <div className="flex flex-wrap gap-2 justify-center">
              {['Student', 'Teacher', 'HOD', 'Dean', 'Director', 'Parent'].map(r => (
                <span key={r} className="px-3 py-1 bg-gray-100 text-gray-500 rounded-full text-xs font-medium">{r}</span>
              ))}
            </div>
          </div>

          <p className="text-center text-xs text-gray-300 mt-8">
            © 2025 ITM Gwalior · Smart Campus
          </p>
        </div>
      </div>
    </div>
  )
}
