import { IndianRupee, CheckCircle2, AlertCircle } from 'lucide-react'

export default function FeeSummaryCard({ fees }) {
  const rows = fees || []
  const total = rows.reduce((a, f) => a + (parseFloat(f.amount) || 0), 0)
  const paid = rows.reduce((a, f) => a + (parseFloat(f.paid) || 0), 0)
  const pending = rows.reduce((a, f) => a + (parseFloat(f.pending) || 0), 0)
  const settled = rows.length > 0 && pending <= 0

  return (
    <div className="bg-white rounded-xl shadow-sm p-5 h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-[#7B1113] flex items-center gap-2">
          <IndianRupee size={16} className="text-[#B5541A]" /> Fee Summary
        </h2>
        {rows.length > 0 && (
          <span className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${settled ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
            {settled ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}
            {settled ? 'Paid' : 'Pending'}
          </span>
        )}
      </div>
      {rows.length === 0 ? (
        <p className="text-gray-400 text-sm text-center py-8">No fee records</p>
      ) : (
        <div className="space-y-3 flex-1 flex flex-col justify-center">
          <div className="flex items-center justify-between">
            <span className="text-gray-500 text-sm">Total Fees</span>
            <span className="font-semibold text-[#142B4A]">₹{total.toLocaleString()}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-500 text-sm">Paid</span>
            <span className="font-semibold text-green-600">₹{paid.toLocaleString()}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-500 text-sm">Pending</span>
            <span className={`font-semibold ${pending > 0 ? 'text-red-500' : 'text-green-600'}`}>₹{pending.toLocaleString()}</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-2 mt-1">
            <div className="bg-[#B5541A] h-2 rounded-full" style={{ width: `${total > 0 ? Math.min(100, Math.round(paid * 100 / total)) : 0}%` }} />
          </div>
          <p className="text-gray-400 text-xs">{total > 0 ? Math.round(paid * 100 / total) : 0}% of total fees paid</p>
        </div>
      )}
    </div>
  )
}
