import { useState, useEffect } from 'react'
import API from '../services/api'
import { CheckCircle, XCircle, Clock, Save } from 'lucide-react'

export default function Attendance() {
  const [departments, setDepartments] = useState([])
  const [students, setStudents] = useState([])
  const [attendance, setAttendance] = useState({})
  const [report, setReport] = useState([])
  const [tab, setTab] = useState('mark')
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(false)

  const [filter, setFilter] = useState({
    department_id: '', semester: 1, section: 'A',
    subject: '', class_type: 'theory', date: new Date().toISOString().split('T')[0]
  })

  useEffect(() => {
    API.get('/students/departments').then(r => {
      setDepartments(r.data)
      if (r.data.length > 0) setFilter(f => ({ ...f, department_id: r.data[0].id }))
    })
  }, [])

  const fetchStudents = async () => {
    if (!filter.department_id || !filter.subject) return
    const res = await API.get('/attendance/students', { params: filter })
    setStudents(res.data)
    const init = {}
    res.data.forEach(s => { init[s.id] = 'present' })
    setAttendance(init)
    setSaved(false)
  }

  const fetchReport = async () => {
    if (!filter.department_id || !filter.subject) return
    const res = await API.get('/attendance/report', { params: filter })
    setReport(res.data)
  }

  const markAll = (status) => {
    const updated = {}
    students.forEach(s => { updated[s.id] = status })
    setAttendance(updated)
  }

  const handleSave = async () => {
    setLoading(true)
    try {
      const records = students.map(s => ({ student_id: s.id, status: attendance[s.id] || 'absent' }))
      await API.post('/attendance', { records, ...filter })
      setSaved(true)
    } catch {
      alert('Error saving attendance')
    } finally {
      setLoading(false)
    }
  }

  const statusColor = { present: 'bg-green-100 text-green-700', absent: 'bg-red-100 text-red-600', leave: 'bg-yellow-100 text-yellow-700' }

  return (
    <main className="p-6">

          <div className="mb-6">
            <h1 className="text-2xl font-bold text-[#142B4A]">Attendance</h1>
            <p className="text-gray-500 text-sm mt-0.5">Mark and view student attendance</p>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-6">
            {['mark', 'report'].map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${tab === t ? 'bg-[#142B4A] text-white' : 'bg-white text-gray-500 hover:bg-gray-100'}`}>
                {t === 'mark' ? 'Mark Attendance' : 'View Report'}
              </button>
            ))}
          </div>

          {/* Filters */}
          <div className="bg-white rounded-xl shadow-sm p-5 mb-5">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Department</label>
                <select value={filter.department_id} onChange={e => setFilter({ ...filter, department_id: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                  {departments.map(d => <option key={d.id} value={d.id}>{d.code}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Semester</label>
                <select value={filter.semester} onChange={e => setFilter({ ...filter, semester: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                  {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Sem {s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Section</label>
                <select value={filter.section} onChange={e => setFilter({ ...filter, section: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                  {['A','B','C','D'].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Subject</label>
                <input value={filter.subject} onChange={e => setFilter({ ...filter, subject: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" placeholder="e.g. DBMS" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Class Type</label>
                <select value={filter.class_type} onChange={e => setFilter({ ...filter, class_type: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                  <option value="theory">Theory</option>
                  <option value="practical">Practical</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Date</label>
                <input type="date" value={filter.date} onChange={e => setFilter({ ...filter, date: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" />
              </div>
              <div className="flex items-end">
                <button onClick={tab === 'mark' ? fetchStudents : fetchReport}
                  className="w-full bg-[#14B8A6] hover:bg-teal-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                  Load
                </button>
              </div>
            </div>
          </div>

          {/* Mark Attendance Tab */}
          {tab === 'mark' && (
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              {students.length > 0 && (
                <div className="px-5 py-3 border-b border-gray-100 flex items-center gap-3">
                  <span className="text-sm text-gray-500">Mark all as:</span>
                  {['present', 'absent', 'leave'].map(s => (
                    <button key={s} onClick={() => markAll(s)}
                      className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${statusColor[s]}`}>
                      {s}
                    </button>
                  ))}
                  <div className="ml-auto">
                    {saved && <span className="text-green-600 text-sm font-medium">✓ Saved!</span>}
                  </div>
                </div>
              )}
              <table className="w-full text-sm">
                <thead className="bg-[#F5F7FA] border-b border-gray-200">
                  <tr>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">#</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Roll No</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Name</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {students.map((s, i) => (
                    <tr key={s.id} className="hover:bg-[#F5F7FA]">
                      <td className="px-5 py-3 text-gray-400">{i + 1}</td>
                      <td className="px-5 py-3 font-mono text-[#14B8A6] font-medium">{s.roll_number}</td>
                      <td className="px-5 py-3 font-medium text-[#142B4A]">{s.name}</td>
                      <td className="px-5 py-3">
                        <div className="flex gap-2">
                          {['present', 'absent', 'leave'].map(st => (
                            <button key={st} onClick={() => setAttendance({ ...attendance, [s.id]: st })}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors capitalize
                                ${attendance[s.id] === st
                                  ? st === 'present' ? 'bg-green-500 text-white' : st === 'absent' ? 'bg-red-500 text-white' : 'bg-yellow-500 text-white'
                                  : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
                              {st === 'present' ? <CheckCircle size={12} /> : st === 'absent' ? <XCircle size={12} /> : <Clock size={12} />}
                              {st}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {students.length === 0 && <p className="text-center text-gray-400 py-10">Select filters and click Load</p>}
              {students.length > 0 && (
                <div className="px-5 py-4 border-t border-gray-100">
                  <button onClick={handleSave} disabled={loading}
                    className="flex items-center gap-2 bg-[#142B4A] hover:bg-[#1a3a63] text-white px-6 py-2.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-60">
                    <Save size={16} /> {loading ? 'Saving...' : 'Save Attendance'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Report Tab */}
          {tab === 'report' && (
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-[#F5F7FA] border-b border-gray-200">
                  <tr>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">#</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Roll No</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Name</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Present</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Absent</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Leave</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Total</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {report.map((r, i) => (
                    <tr key={i} className="hover:bg-[#F5F7FA]">
                      <td className="px-5 py-3 text-gray-400">{i + 1}</td>
                      <td className="px-5 py-3 font-mono text-[#14B8A6] font-medium">{r.roll_number}</td>
                      <td className="px-5 py-3 font-medium text-[#142B4A]">{r.name}</td>
                      <td className="px-5 py-3 text-green-600 font-medium">{r.present}</td>
                      <td className="px-5 py-3 text-red-500 font-medium">{r.absent}</td>
                      <td className="px-5 py-3 text-yellow-600 font-medium">{r.leave}</td>
                      <td className="px-5 py-3 text-gray-600">{r.total}</td>
                      <td className="px-5 py-3">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                          r.percentage >= 75 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                          {r.percentage || 0}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {report.length === 0 && <p className="text-center text-gray-400 py-10">Select filters and click Load</p>}
            </div>
          )}
    </main>
  )
}
