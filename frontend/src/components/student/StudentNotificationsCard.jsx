import {
  Bell,
  BellOff,
  Info,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Check,
  CheckCheck,
  RefreshCw,
  Clock,
  X,
} from 'lucide-react'
import { useNotifications } from '../../context/useNotifications'

const TYPE_META = {
  info: {
    label: 'Info',
    badge: 'bg-blue-100 text-blue-700',
    icon: Info,
  },
  warning: {
    label: 'Warning',
    badge: 'bg-yellow-100 text-yellow-700',
    icon: AlertTriangle,
  },
  success: {
    label: 'Success',
    badge: 'bg-green-100 text-green-700',
    icon: CheckCircle2,
  },
  error: {
    label: 'Error',
    badge: 'bg-red-100 text-red-600',
    icon: AlertCircle,
  },
}

function formatDateTime(value) {
  if (!value) return '—'
  const dt = new Date(value)
  if (Number.isNaN(dt.getTime())) return '—'
  return dt.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function StudentNotificationsCard() {
  const {
    notifications,
    unreadCount,
    loading,
    error,
    actionError,
    markingId,
    markingAll,
    refresh,
    markAsRead,
    markAllAsRead,
    clearActionError,
  } = useNotifications()

  const latestFive = notifications.slice(0, 5)

  return (
    <div className="bg-white rounded-xl shadow-sm p-5 h-full min-w-0 flex flex-col">
      <div className="flex items-center justify-between gap-2 flex-wrap mb-4">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="font-semibold text-[#7B1113] flex items-center gap-2">
            <Bell size={16} className="text-[#B5541A] flex-shrink-0" />
            <span>Notifications</span>
          </h2>
          {unreadCount > 0 && (
            <span className="bg-[#B5541A]/10 text-[#B5541A] px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap">
              {unreadCount} unread
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {notifications.length > 0 && (
            <button
              type="button"
              onClick={markAllAsRead}
              disabled={unreadCount === 0 || markingAll}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors border border-[#B5541A]/30 text-[#B5541A] hover:bg-[#B5541A]/10 disabled:opacity-50 disabled:cursor-not-allowed disabled:border-gray-200 disabled:text-gray-400 disabled:hover:bg-transparent"
            >
              <CheckCheck size={13} />
              {markingAll ? 'Marking...' : unreadCount === 0 ? 'All read' : 'Mark all read'}
            </button>
          )}
        </div>
      </div>

      {actionError && (
        <div className="mb-3 flex items-center justify-between gap-2 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-xs">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={clearActionError}
            aria-label="Dismiss error"
            className="text-red-500 hover:text-red-700 flex-shrink-0"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {loading && notifications.length === 0 ? (
        <div className="space-y-2.5" aria-label="Loading notifications">
          {[1, 2, 3].map(i => (
            <div key={i} className="border border-gray-100 rounded-lg px-3.5 py-3 animate-pulse">
              <div className="flex items-center justify-between gap-3">
                <div className="h-4 w-16 bg-gray-200 rounded" />
                <div className="h-3 w-24 bg-gray-100 rounded" />
              </div>
              <div className="h-4 w-2/3 bg-gray-200 rounded mt-2" />
              <div className="h-3 w-full bg-gray-100 rounded mt-1.5" />
            </div>
          ))}
        </div>
      ) : error && notifications.length === 0 ? (
        <div className="py-8 text-center">
          <AlertCircle size={28} className="text-red-300 mx-auto" />
          <p className="text-gray-600 text-sm font-medium mt-2">Could not load notifications</p>
          <p className="text-gray-400 text-xs mt-0.5">{error}</p>
          <button
            type="button"
            onClick={refresh}
            className="mt-3 inline-flex items-center gap-1.5 bg-[#7B1113] hover:bg-[#5a0d0f] text-white px-3.5 py-1.5 rounded-lg text-xs font-medium"
          >
            <RefreshCw size={12} />
            Retry
          </button>
        </div>
      ) : latestFive.length === 0 ? (
        <div className="py-8 text-center my-auto">
          <BellOff size={28} className="text-gray-300 mx-auto" />
          <p className="text-gray-500 text-sm font-medium mt-2">No notifications yet</p>
          <p className="text-gray-400 text-xs mt-0.5">Personal alerts and updates will appear here</p>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-96 overflow-y-auto">
          {latestFive.map(n => {
            const meta = TYPE_META[n.type] || TYPE_META.info
            const TypeIcon = meta.icon
            const isUnread = !n.is_read
            const isMarking = markingId === n.id

            return (
              <div
                key={n.id}
                className={`border rounded-lg px-3.5 py-2.5 min-w-0 transition-colors ${
                  isUnread
                    ? 'border-gray-100 border-l-4 border-l-[#B5541A] bg-[#B5541A]/[0.04]'
                    : 'border-gray-100 bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${meta.badge}`}>
                      <TypeIcon size={11} />
                      {meta.label}
                    </span>
                    {isUnread ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#B5541A]/15 text-[#B5541A] text-xs font-semibold">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#B5541A]" />
                        Unread
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 text-xs font-medium">
                        Read
                      </span>
                    )}
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs text-gray-400 whitespace-nowrap">
                    <Clock size={11} />
                    {formatDateTime(n.created_at)}
                  </span>
                </div>

                <p className={`text-sm mt-1.5 break-words ${isUnread ? 'font-semibold text-[#7B1113]' : 'font-medium text-[#142B4A]'}`}>
                  {n.title}
                </p>

                {n.message && (
                  <p className="text-gray-600 text-xs mt-0.5 break-words leading-relaxed">
                    {n.message}
                  </p>
                )}

                {isUnread && (
                  <div className="mt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => markAsRead(n.id)}
                      disabled={isMarking || markingAll}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#7B1113] hover:text-[#5a0d0f] hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Check size={12} />
                      {isMarking ? 'Marking...' : 'Mark as read'}
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
