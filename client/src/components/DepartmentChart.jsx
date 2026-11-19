import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

const data = [
  { dept: 'CSE', avg: 82 },
  { dept: 'IT', avg: 76 },
  { dept: 'ECE', avg: 79 },
  { dept: 'AIML', avg: 88 },
]

export default function DepartmentChart() {
  return (
    <div className="bg-white rounded-xl shadow-sm p-5">
      <h2 className="text-base font-semibold text-[#142B4A] mb-4">Department Performance</h2>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="dept" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} domain={[60, 100]} unit="%" />
          <Tooltip formatter={(v) => `${v}%`} />
          <Bar dataKey="avg" fill="#142B4A" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
