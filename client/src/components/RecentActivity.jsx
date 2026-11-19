const activities = [
  { text: 'New student Rahul Sharma admitted to CSE Sem 1', time: '10 min ago', color: 'bg-[#14B8A6]' },
  { text: 'Attendance marked for CSE-A by Prof. Verma', time: '25 min ago', color: 'bg-[#142B4A]' },
  { text: 'Fee payment received from Priya Singh', time: '1 hr ago', color: 'bg-[#16A34A]' },
  { text: 'Assignment deadline reminder sent to IT Sem 3', time: '2 hr ago', color: 'bg-[#F59E0B]' },
  { text: 'Exam schedule published for Nov 2024', time: '3 hr ago', color: 'bg-[#142B4A]' },
]

export default function RecentActivity() {
  return (
    <div className="bg-white rounded-xl shadow-sm p-5">
      <h2 className="text-base font-semibold text-[#142B4A] mb-4">Recent Activity</h2>
      <div className="space-y-4">
        {activities.map((a, i) => (
          <div key={i} className="flex items-start gap-3">
            <div className={`${a.color} w-2 h-2 rounded-full mt-2 flex-shrink-0`} />
            <div className="flex-1">
              <p className="text-sm text-gray-700">{a.text}</p>
              <p className="text-xs text-gray-400 mt-0.5">{a.time}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
