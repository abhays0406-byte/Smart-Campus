import { Bell } from 'lucide-react'

export default function NoticesCard({ notices }) {
  const rows = notices || []
  return (
    <div className="bg-white rounded-xl shadow-sm p-5 h-full min-w-0">
      <h2 className="font-semibold text-[#7B1113] mb-4 flex items-center gap-2">
        <Bell size={16} className="text-[#B5541A]" /> Recent Notices
      </h2>
      {rows.length === 0 ? (
        <p className="text-gray-400 text-sm text-center py-8">No notices</p>
      ) : (
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {rows.map(n => (
            <div key={n.id} className="border-l-4 border-[#B5541A] pl-4 py-1 min-w-0">
              <p className="font-medium text-[#7B1113] text-sm truncate" title={n.title}>{n.title}</p>
              <p className="text-gray-500 text-xs mt-0.5 line-clamp-2">{n.content?.length > 140 ? n.content.slice(0, 140) + '…' : n.content}</p>
              <p className="text-gray-400 text-xs mt-1">{new Date(n.created_at).toLocaleDateString()}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
