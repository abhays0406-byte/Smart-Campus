import { Menu, Bell, Search } from 'lucide-react'

export default function Navbar({ onToggle, user }) {
  return (
    <header className="h-16 bg-white border-b border-gray-200 px-6 flex items-center justify-between flex-shrink-0">
      <div className="flex items-center gap-4">
        <button onClick={onToggle} className="text-gray-500 hover:text-[#142B4A]">
          <Menu size={22} />
        </button>
        <div className="relative hidden sm:block">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search..."
            className="pl-9 pr-4 py-2 text-sm bg-[#F5F7FA] border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#14B8A6] w-64"
          />
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button className="relative text-gray-500 hover:text-[#142B4A]">
          <Bell size={20} />
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#14B8A6] text-white text-xs rounded-full flex items-center justify-center">3</span>
        </button>
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-full bg-[#142B4A] flex items-center justify-center text-white text-sm font-semibold">
            {user?.name?.[0] || 'A'}
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-medium text-[#142B4A] leading-tight">{user?.name || 'Admin'}</p>
            <p className="text-xs text-gray-400 capitalize leading-tight">{user?.role?.replace('_', ' ') || 'Admin'}</p>
          </div>
        </div>
      </div>
    </header>
  )
}
