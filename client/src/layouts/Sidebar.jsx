import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Users, GraduationCap, ClipboardList,
  Calendar, FileText, IndianRupee, BarChart2, Settings,
  LogOut, BookOpen, Bell, X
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

export default function Sidebar({ open, onClose }) {
  const navigate = useNavigate()

  const logout = () => {
    localStorage.clear()
    navigate('/login')
  }

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={onClose} />
      )}

      <aside className={`
        fixed lg:static inset-y-0 left-0 z-50 lg:z-auto
        ${open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        w-64 transition-all duration-300 bg-[#142B4A] flex flex-col
        ${open ? 'lg:flex' : 'lg:hidden'}
        h-full
      `}>
        {/* Logo */}
        <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between">
          <div>
            <h1 className="text-white font-bold text-lg tracking-wide">SMART CAMPUS</h1>
            <p className="text-white/40 text-xs mt-0.5">Management System</p>
          </div>
          <button onClick={onClose} className="lg:hidden text-white/60 hover:text-white">
            <X size={18} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map(({ label, icon: Icon, to }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => { if (window.innerWidth < 1024) onClose() }}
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
    </>
  )
}
