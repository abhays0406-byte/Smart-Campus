import { useState, useEffect } from 'react'
import Sidebar from '../layouts/Sidebar'
import Navbar from '../layouts/Navbar'
import API from '../services/api'
import { Plus, X, IndianRupee } from 'lucide-react'

export default function Fees() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const [tab, setTab] = useState('structures')
  const [departments, setDepartments] = useState([])
  const [structures, setStructures] = useState([])
  const [students, setStudents] = useState([])
  const [showStructureModal, setShowStructureModal] = useState(false)
  const [showPayModal, setShowPayModal] = useState(false)
  const [selectedStudent, setSelectedStudent] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const [structureForm, setStructureForm] = useState({
    department_id: '', semester: 1, amount: '', due_date: '', academic_year: '2024-25', description: ''
  })
  const [feeFilter, setFeeFilter] = useState({ department_id: '', semester: 1, academic_year: '2024-25' })
  const [payForm, setPayForm] = useState({ amount_paid: '', payment_mode: 'cash', remarks: '' })

  useEffect(() => {
    API.get('/students/departments').then(r => {
      setDepartments(r.data)
      if (r.data.length > 0) {
        setStructureForm(f => ({ ...f, department_id: r.data[0].id }))
        setFeeFilter(f => ({ ...f, department_id: r.data[0].id }))
      }
    })
    fetchStructures()
  }, [])

  const fetchStructures = async () => {
    const res = await API.get('/fees/structures')
    setStructures(res.data)
  }

  const fetchStudents = async () => {
    const res = await API.get('/fees/students', { params: feeFilter })
    setStudents(res.data)
  }

  const handleCreateStructure = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await API.post('/fees/structures', structureForm)
      setShowStructureModal(false)
      fetchStructures()
    } catch (err) {
      setError(err.response?.data?.message || 'Error')
    } finally {
      setLoading(false)
    }
  }

  const handlePay = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await API.post('/fees/pay', {
        student_id: selectedStudent.id,
        fee_structure_id: selectedStudent.fee_structure_id,
        ...payForm
      })
      setShowPayModal(false)
      setPayForm({ amount_paid: '', payment_mode: 'cash', remarks: '' })
      fetchStudents()
    } catch {
      alert('Payment error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex h-screen bg-[#F5F7FA] overflow-hidden">
      <Sidebar open={sidebarOpen} />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Navbar onToggle={() => setSidebarOpen(!sidebarOpen)} user={user} />
        <main className="flex-1 overflow-y-auto p-6">

          <div className="mb-6">
            <h1 className="text-2xl font-bold text-[#142B4A]">Fees</h1>
            <p className="text-gray-500 text-sm mt-0.5">Manage fee structures and payments</p>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-6">
            {[['structures', 'Fee Structures'], ['payments', 'Student Payments']].map(([t, l]) => (
              <button key={t} onClick={() => setTab(t)}
                className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors ${tab === t ? 'bg-[#142B4A] text-white' : 'bg-white text-gray-500 hover:bg-gray-100'}`}>
                {l}
              </button>
            ))}
          </div>

          {/* Fee Structures Tab */}
          {tab === 'structures' && (
            <>
              <div className="flex justify-end mb-4">
                <button onClick={() => setShowStructureModal(true)}
                  className="flex items-center gap-2 bg-[#142B4A] hover:bg-[#1a3a63] text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors">
                  <Plus size={16} /> Add Fee Structure
                </button>
              </div>
              <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-[#F5F7FA] border-b border-gray-200">
                    <tr>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">#</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Department</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Semester</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Amount</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Academic Year</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Due Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {structures.map((s, i) => (
                      <tr key={s.id} className="hover:bg-[#F5F7FA]">
                        <td className="px-5 py-3 text-gray-400">{i + 1}</td>
                        <td className="px-5 py-3">
                          <span className="bg-[#142B4A]/10 text-[#142B4A] px-2.5 py-1 rounded-full text-xs font-medium">{s.dept_code}</span>
                        </td>
                        <td className="px-5 py-3 text-gray-600">Sem {s.semester}</td>
                        <td className="px-5 py-3 font-semibold text-[#142B4A]">₹{Number(s.amount).toLocaleString()}</td>
                        <td className="px-5 py-3 text-gray-600">{s.academic_year}</td>
                        <td className="px-5 py-3 text-gray-600">{s.due_date ? new Date(s.due_date).toLocaleDateString() : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {structures.length === 0 && <p className="text-center text-gray-400 py-10">No fee structures found</p>}
              </div>
            </>
          )}

          {/* Student Payments Tab */}
          {tab === 'payments' && (
            <>
              <div className="bg-white rounded-xl shadow-sm p-5 mb-5">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Department</label>
                    <select value={feeFilter.department_id} onChange={e => setFeeFilter({ ...feeFilter, department_id: e.target.value })}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                      {departments.map(d => <option key={d.id} value={d.id}>{d.code}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Semester</label>
                    <select value={feeFilter.semester} onChange={e => setFeeFilter({ ...feeFilter, semester: e.target.value })}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                      {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Sem {s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Academic Year</label>
                    <input value={feeFilter.academic_year} onChange={e => setFeeFilter({ ...feeFilter, academic_year: e.target.value })}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" placeholder="2024-25" />
                  </div>
                  <div className="flex items-end">
                    <button onClick={fetchStudents}
                      className="w-full bg-[#14B8A6] hover:bg-teal-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                      Load
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-[#F5F7FA] border-b border-gray-200">
                    <tr>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">#</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Student</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Total Fee</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Paid</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Pending</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Status</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {students.map((s, i) => (
                      <tr key={s.id} className="hover:bg-[#F5F7FA]">
                        <td className="px-5 py-3 text-gray-400">{i + 1}</td>
                        <td className="px-5 py-3">
                          <p className="font-medium text-[#142B4A]">{s.name}</p>
                          <p className="text-xs text-gray-400">{s.roll_number}</p>
                        </td>
                        <td className="px-5 py-3 font-medium">₹{Number(s.total_fee).toLocaleString()}</td>
                        <td className="px-5 py-3 text-green-600 font-medium">₹{Number(s.paid).toLocaleString()}</td>
                        <td className="px-5 py-3 text-red-500 font-medium">₹{Number(s.pending).toLocaleString()}</td>
                        <td className="px-5 py-3">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${s.pending <= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                            {s.pending <= 0 ? 'Paid' : 'Pending'}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          {s.pending > 0 && (
                            <button onClick={() => { setSelectedStudent(s); setShowPayModal(true) }}
                              className="flex items-center gap-1 bg-[#14B8A6] hover:bg-teal-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors">
                              <IndianRupee size={12} /> Pay
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {students.length === 0 && <p className="text-center text-gray-400 py-10">Select filters and click Load</p>}
              </div>
            </>
          )}
        </main>
      </div>

      {/* Add Fee Structure Modal */}
      {showStructureModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-[#142B4A]">Add Fee Structure</h2>
              <button onClick={() => setShowStructureModal(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleCreateStructure} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                  <select value={structureForm.department_id} onChange={e => setStructureForm({ ...structureForm, department_id: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                    {departments.map(d => <option key={d.id} value={d.id}>{d.code}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Semester</label>
                  <select value={structureForm.semester} onChange={e => setStructureForm({ ...structureForm, semester: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                    {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Sem {s}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Amount (₹)</label>
                  <input type="number" required value={structureForm.amount} onChange={e => setStructureForm({ ...structureForm, amount: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" placeholder="50000" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Academic Year</label>
                  <input required value={structureForm.academic_year} onChange={e => setStructureForm({ ...structureForm, academic_year: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" placeholder="2024-25" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                <input type="date" value={structureForm.due_date} onChange={e => setStructureForm({ ...structureForm, due_date: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" />
              </div>
              {error && <p className="text-red-500 text-sm">{error}</p>}
              <button type="submit" disabled={loading}
                className="w-full bg-[#142B4A] hover:bg-[#1a3a63] text-white font-medium py-2.5 rounded-lg transition-colors disabled:opacity-60">
                {loading ? 'Saving...' : 'Save'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Pay Modal */}
      {showPayModal && selectedStudent && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-[#142B4A]">Record Payment</h2>
              <button onClick={() => setShowPayModal(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div className="bg-[#F5F7FA] rounded-lg p-4 mb-4">
              <p className="font-medium text-[#142B4A]">{selectedStudent.name}</p>
              <p className="text-sm text-gray-500">{selectedStudent.roll_number}</p>
              <p className="text-sm text-red-500 mt-1">Pending: ₹{Number(selectedStudent.pending).toLocaleString()}</p>
            </div>
            <form onSubmit={handlePay} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Amount (₹)</label>
                <input type="number" required value={payForm.amount_paid} onChange={e => setPayForm({ ...payForm, amount_paid: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]"
                  placeholder={selectedStudent.pending} max={selectedStudent.pending} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payment Mode</label>
                <select value={payForm.payment_mode} onChange={e => setPayForm({ ...payForm, payment_mode: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                  {['cash', 'online', 'cheque', 'dd'].map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}
                </select>
              </div>
              <button type="submit" disabled={loading}
                className="w-full bg-[#16A34A] hover:bg-green-700 text-white font-medium py-2.5 rounded-lg transition-colors disabled:opacity-60">
                {loading ? 'Processing...' : 'Confirm Payment'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
