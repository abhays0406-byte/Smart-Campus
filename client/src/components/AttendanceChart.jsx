import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

const data = [
  { month: 'Jul', attendance: 78 },
  { month: 'Aug', attendance: 82 },
  { month: 'Sep', attendance: 76 },
  { month: 'Oct', attendance: 88 },
  { month: 'Nov', attendance: 85 },
  { month: 'Dec', attendance: 91 },
]

export default function AttendanceChart() {
  return (
    <div className="bg-white rounded-xl shadow-sm p-5">
      <h2 className="text-base font-semibold text-[#142B4A] mb-4">Monthly Attendance</h2>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="month" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} domain={[60, 100]} unit="%" />
          <Tooltip formatter={(v) => `${v}%`} />
          <Line type="monotone" dataKey="attendance" stroke="#14B8A6" strokeWidth={2.5} dot={{ r: 4 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
