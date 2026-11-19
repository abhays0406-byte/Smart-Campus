import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Users, GraduationCap, ClipboardList,
  Calendar, FileText, IndianRupee, BarChart2, Settings, LogOut, BookOpen, Bell
} from 'lucide-react'

const navItems = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/dashboard' },
  { label: 'Users', icon: Users, to: '/users' },
  { label: 'Students', icon: GraduationCap, to: '/students' },
  { label: 'Teachers', icon: Users, to: '/teachers' },
  { label: 'Attendance', icon: ClipboardList, to: '/attendance' },
  { label: 'Timetable', icon: Calendar, to: '/timetable' },
  { label: 'Courses', icon: BookOpen, to: '/courses' },
  { label: 'Examinations', icon: FileText, to: '/exams' },
  { label: 'Fees', icon: IndianRupee, to: '/fees' },
  { label: 'Notices', icon: Bell, to: '/notices' },
  { label: 'Reports', icon: BarChart2, to: '/reports' },
  { label: 'Settings', icon: Settings, to: '/settings' },
]

export default function Sidebar({ open }) {
  const navigate = useNavigate()

  const logout = () => {
    localStorage.clear()
    navigate('/login')
  }

  if (!open) return null

  return (
    <aside className="w-64 min-h-screen bg-[#142B4A] flex flex-col flex-shrink-0">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-white/10">
        <h1 className="text-white font-bold text-lg tracking-wide">SMART CAMPUS</h1>
        <p className="text-white/40 text-xs mt-0.5">Management System</p>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map(({ label, icon: Icon, to }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                isActive
                  ? 'bg-[#14B8A6] text-white font-medium'
                  : 'text-white/60 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div className="px-3 py-4 border-t border-white/10">
        <button
          onClick={logout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-white/60 hover:bg-white/10 hover:text-white w-full transition-colors"
        >
          <LogOut size={18} />
          Logout
        </button>
      </div>
    </aside>
  )
}
