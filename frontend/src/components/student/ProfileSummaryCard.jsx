import { GraduationCap, IdCard, Building2, Layers, Users, Phone, Calendar } from 'lucide-react'

export default function ProfileSummaryCard({ profile, name }) {
  if (!profile) return null

  const rows = [
    { icon: IdCard, label: 'Roll Number', value: profile.roll_number },
    { icon: Building2, label: 'Department', value: `${profile.department} (${profile.dept_code})` },
    { icon: Layers, label: 'Semester / Section', value: `Sem ${profile.semester} · Section ${profile.section}` },
    { icon: Calendar, label: 'Admission Year', value: profile.admission_year },
    { icon: Users, label: 'Guardian', value: profile.guardian_name || 'Not provided' },
    { icon: Phone, label: 'Guardian Phone', value: profile.guardian_phone || '—' },
  ]

  return (
    <div className="bg-white rounded-xl shadow-sm p-5 h-full">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-11 h-11 rounded-full bg-[#7B1113] flex items-center justify-center flex-shrink-0">
          <GraduationCap size={20} className="text-white" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-[#7B1113] leading-tight">{name || 'Student'}</h1>
          <p className="text-gray-500 text-xs mt-0.5">Student Profile</p>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
        {rows.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex items-start gap-2.5 min-w-0">
            <Icon size={14} className="text-[#B5541A] mt-0.5 flex-shrink-0" />
            <div className="min-w-0">
              <p className="text-gray-400 text-xs">{label}</p>
              <p className="text-sm font-medium text-[#142B4A] truncate" title={String(value)}>{value}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
