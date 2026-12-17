import { useState } from 'react'
import { Bell, Search, X } from 'lucide-react'
import { useNotifications } from '../context/useNotifications'

export default function Navbar({ user }) {
  const { notifications, unreadCount: unread, markingAll, markAllAsRead, actionError } = useNotifications()
  const [showNotif, setShowNotif] = useState(false)

  const typeColor = {
    info: 'bg-blue-100 text-blue-700',
    warning: 'bg-yellow-100 text-yellow-700',
    success: 'bg-green-100 text-green-700',
    error: 'bg-red-100 text-red-600'
  }

  return (
    <header className="h-14 bg-white border-b border-gray-200 px-6 flex items-center justify-between flex-shrink-0 relative">
      <div className="flex items-center gap-4">
        <div className="relative hidden sm:block">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search..."
            className="pl-9 pr-4 py-2 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30 w-56"
          />
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* Notifications */}
        <div className="relative">
          <button onClick={() => setShowNotif(!showNotif)} className="relative text-gray-500 hover:text-[#7B1113] transition-colors">
            <Bell size={20} />
            {unread > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#B5541A] text-white text-xs rounded-full flex items-center justify-center">
                {unread}
              </span>
            )}
          </button>

          {showNotif && (
            <div className="absolute right-0 top-10 w-80 bg-white rounded-xl shadow-xl border border-gray-100 z-50">
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                <h3 className="font-semibold text-[#7B1113] text-sm">Notifications</h3>
                <div className="flex items-center gap-2">
                  {unread > 0 && (
                    <button
                      onClick={markAllAsRead}
                      disabled={markingAll}
                      className="text-xs text-[#B5541A] hover:underline disabled:opacity-50"
                    >
                      {markingAll ? 'Marking...' : 'Mark all read'}
                    </button>
                  )}
                  <button onClick={() => setShowNotif(false)} className="text-gray-400 hover:text-gray-600">
                    <X size={16} />
                  </button>
                </div>
              </div>
              {actionError && (
                <p className="px-4 py-2 text-xs text-red-600 bg-red-50 border-b border-red-100">{actionError}</p>
              )}
              <div className="max-h-72 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="text-center text-gray-400 text-sm py-6">No notifications</p>
                ) : notifications.map(n => (
                  <div key={n.id} className={`px-4 py-3 border-b border-gray-50 ${!n.is_read ? 'bg-red-50/30' : ''}`}>
                    <div className="flex items-start gap-2">
                      <span className={`px-1.5 py-0.5 rounded text-xs font-medium capitalize flex-shrink-0 ${typeColor[n.type] || typeColor.info}`}>{n.type}</span>
                      <div>
                        <p className="text-sm font-medium text-[#7B1113]">{n.title}</p>
                        {n.message && <p className="text-xs text-gray-500 mt-0.5">{n.message}</p>}
                        <p className="text-xs text-gray-400 mt-1">{new Date(n.created_at).toLocaleDateString()}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User */}
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-full bg-[#7B1113] flex items-center justify-center text-white text-sm font-semibold">
            {user?.name?.[0] || 'A'}
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-[#7B1113] leading-tight">{user?.name || 'Admin'}</p>
            <p className="text-xs text-gray-400 capitalize leading-tight">{user?.role?.replace('_', ' ') || 'Admin'}</p>
          </div>
        </div>
      </div>
    </header>
  )
}
