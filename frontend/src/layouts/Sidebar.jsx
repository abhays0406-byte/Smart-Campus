import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Users, GraduationCap, ClipboardList,
  Calendar, FileText, IndianRupee, BarChart2, Settings,
  LogOut, BookOpen, Bell, Home
} from 'lucide-react'

const navByRole = {
  super_admin: [
    { label: 'Super Admin', icon: Home, to: '/super-admin' },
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
  ],
  college_admin: [
    { label: 'Dashboard', icon: LayoutDashboard, to: '/dashboard' },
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
  ],
  director: [
    { label: 'Portal', icon: Home, to: '/director' },
  ],
  dean: [
    { label: 'Portal', icon: Home, to: '/dean' },
  ],
  hod: [
    { label: 'Portal', icon: Home, to: '/hod' },
  ],
  teacher: [
    { label: 'Portal', icon: Home, to: '/teacher' },
  ],
  student: [
    { label: 'Portal', icon: Home, to: '/student' },
  ],
  parent: [
    { label: 'Portal', icon: Home, to: '/parent' },
  ],
}

export default function Sidebar() {
  const navigate = useNavigate()
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const role = user.role || 'college_admin'
  const navItems = navByRole[role] || navByRole.college_admin

  const logout = () => {
    localStorage.clear()
    navigate('/login')
  }

  return (
    <header className="bg-[#7B1113] flex items-center px-2 sm:px-4 gap-1 flex-shrink-0 min-h-14">
      {/* Logo */}
      <div className="flex items-center gap-1.5 sm:gap-2 pr-2 sm:pr-4 border-r border-white/20 flex-shrink-0 mr-1 sm:mr-2">
        <img src="/images/ITMImage.jpg" alt="ITM" className="h-7 sm:h-8 w-auto object-contain rounded" />
        <h1 className="text-white font-bold text-xs sm:text-sm tracking-wide whitespace-nowrap">SMART CAMPUS</h1>
      </div>

      {/* Nav Items */}
      <nav className="flex items-center gap-1 flex-1 min-w-0 overflow-x-auto py-1.5">
        {navItems.map(({ label, icon: Icon, to }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-2 rounded-lg text-xs whitespace-nowrap transition-colors flex-shrink-0 ${
                isActive
                  ? 'bg-white text-[#7B1113] font-semibold'
                  : 'text-white/70 hover:bg-white/15 hover:text-white'
              }`
            }
          >
            <Icon size={15} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <button
        onClick={logout}
        className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-2 rounded-lg text-xs text-white/70 hover:bg-white/15 hover:text-white flex-shrink-0 ml-1 sm:ml-2 border-l border-white/20 pl-2 sm:pl-4"
      >
        <LogOut size={15} />
        Logout
      </button>
    </header>
  )
}
