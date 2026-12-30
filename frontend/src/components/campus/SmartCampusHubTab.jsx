import { useState, useEffect, useCallback } from 'react'
import API from '../../services/api'
import {
  CreditCard, QrCode, Ticket, LifeBuoy, Bus, Building,
  BarChart2, CheckCircle, Download
} from 'lucide-react'
import jsPDF from 'jspdf'

export default function SmartCampusHubTab({ role = 'student' }) {
  const [subTab, setSubTab] = useState('id')
  const [digitalId, setDigitalId] = useState(null)
  const [verifyToken, setVerifyToken] = useState('')
  const [verifyResult, setVerifyResult] = useState(null)

  const [qrSessions, setQrSessions] = useState([])
  const [qrTokenInput, setQrTokenInput] = useState('')
  const [hallTickets, setHallTickets] = useState([])
  const [concessions, setConcessions] = useState([])
  const [libraryTx, setLibraryTx] = useState([])
  const [tickets, setTickets] = useState([])
  const [transport, setTransport] = useState({ routes: [], my_allocation: null })
  const [hostel, setHostel] = useState({ rooms: [], my_allocation: null, requests: [] })
  const [polls, setPolls] = useState([])

  const [ticketForm, setTicketForm] = useState({ category: 'general', priority: 'medium', subject: '', description: '', is_confidential: false })
  const [concessionForm, setConcessionForm] = useState({ concession_type: 'scholarship', amount: '', reason: '' })
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const loadAll = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [idRes, htRes, conRes, libRes, hdRes, trRes, hoRes, poRes] = await Promise.all([
        API.get('/campus/digital-id'),
        API.get('/campus/hall-tickets'),
        API.get('/campus/concessions'),
        API.get('/campus/library/transactions'),
        API.get('/campus/helpdesk'),
        API.get('/campus/transport'),
        API.get('/campus/hostel'),
        API.get('/campus/polls'),
      ])
      setDigitalId(idRes.data.digital_id || null)
      setHallTickets(htRes.data.hall_tickets || [])
      setConcessions(conRes.data.concessions || [])
      setLibraryTx(libRes.data.transactions || [])
      setTickets(hdRes.data.tickets || [])
      setTransport(trRes.data || { routes: [], my_allocation: null })
      setHostel(hoRes.data || { rooms: [], my_allocation: null, requests: [] })
      setPolls(poRes.data.polls || [])

      if (role === 'teacher' || role === 'hod') {
        const qrRes = await API.get('/campus/qr-attendance/sessions')
        setQrSessions(qrRes.data.sessions || [])
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load Campus Hub')
    } finally {
      setLoading(false)
    }
  }, [role])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const downloadIdPdf = () => {
    if (!digitalId) return
    const doc = new jsPDF({ format: [110, 70], orientation: 'landscape' })
    doc.setFillColor(123, 17, 19)
    doc.rect(0, 0, 110, 16, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(10)
    doc.text('SMART CAMPUS — DIGITAL ID CARD', 6, 10)
    doc.setTextColor(20, 43, 74)
    doc.setFontSize(9)
    doc.text(`Name: ${digitalId.name}`, 6, 26)
    doc.text(`Role: ${digitalId.role.toUpperCase()} (${digitalId.validity_status})`, 6, 34)
    doc.text(`ID: ${digitalId.id_code || `USR-${digitalId.user_id}`}`, 6, 42)
    doc.text(`Dept: ${digitalId.dept_code || 'Institutional'}`, 6, 50)
    doc.save(`digital-id-${digitalId.user_id}.pdf`)
  }

  const handleVerifyId = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const res = await API.post('/campus/digital-id/verify', { qr_token: verifyToken })
      setVerifyResult(res.data)
    } catch (err) {
      setVerifyResult({ verified: false, message: err.response?.data?.message || 'Verification failed' })
    }
  }

  const handleQrCheckIn = async (e) => {
    e.preventDefault()
    setError('')
    setMsg('')
    try {
      const res = await API.post('/campus/qr-attendance/check-in', { token: qrTokenInput })
      setMsg(res.data.message || 'Checked in')
      setQrTokenInput('')
    } catch (err) {
      setError(err.response?.data?.message || 'QR check-in failed')
    }
  }

  const handleCreateTicket = async (e) => {
    e.preventDefault()
    setError('')
    setMsg('')
    try {
      await API.post('/campus/helpdesk', ticketForm)
      setMsg('Helpdesk ticket submitted')
      setTicketForm({ category: 'general', priority: 'medium', subject: '', description: '', is_confidential: false })
      await loadAll()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit ticket')
    }
  }

  const handleCreateConcession = async (e) => {
    e.preventDefault()
    setError('')
    setMsg('')
    try {
      await API.post('/campus/concessions', concessionForm)
      setMsg('Concession request submitted')
      setConcessionForm({ concession_type: 'scholarship', amount: '', reason: '' })
      await loadAll()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit concession')
    }
  }

  const handleVote = async (pollId, option) => {
    setError('')
    try {
      await API.post(`/campus/polls/${pollId}/vote`, { selected_option: option })
      setMsg('Vote recorded')
      await loadAll()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to vote')
    }
  }

  const subTabs = [
    { key: 'id', label: 'Digital ID', icon: CreditCard },
    { key: 'qr', label: 'QR Attendance', icon: QrCode },
    { key: 'academics', label: 'Hall Tickets & Fees', icon: Ticket },
    { key: 'helpdesk', label: 'Library & Helpdesk', icon: LifeBuoy },
    { key: 'campus', label: 'Hostel, Transport & Polls', icon: Building },
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#142B4A]">Smart Campus Hub</h1>
          <p className="text-sm text-gray-500">Digital ID, QR Attendance, Hall Tickets, Helpdesk, Transport, Hostel & Polls</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {subTabs.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setSubTab(key)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
                subTab === key ? 'bg-[#7B1113] text-white' : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Icon size={13} /> {label}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}
      {msg && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">{msg}</div>}

      {loading ? (
        <div className="bg-white rounded-xl shadow-sm p-8 text-center text-xs text-gray-500">Loading Smart Campus Hub...</div>
      ) : (
        <>
          {subTab === 'id' && digitalId && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="bg-[#7B1113] text-white px-5 py-3 flex items-center justify-between">
                  <span className="text-xs font-bold tracking-wide">SMART CAMPUS — DIGITAL ID</span>
                  <span className="px-2 py-0.5 rounded bg-white/20 text-[10px] font-semibold">{digitalId.validity_status}</span>
                </div>
                <div className="p-5 space-y-2 text-xs">
                  <div className="text-base font-bold text-[#142B4A]">{digitalId.name}</div>
                  <div className="text-gray-600">Role: <span className="font-semibold uppercase">{digitalId.role}</span></div>
                  <div className="text-gray-600">Institutional ID: <span className="font-mono font-semibold">{digitalId.id_code || `USR-${digitalId.user_id}`}</span></div>
                  <div className="text-gray-600">Department: {digitalId.department || 'Institutional'}</div>
                  <div className="pt-2 flex flex-wrap gap-2">
                    <button type="button" onClick={downloadIdPdf} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#142B4A] text-white text-xs">
                      <Download size={13} /> Download PDF ID
                    </button>
                  </div>
                </div>
              </div>

              {['super_admin', 'director', 'dean', 'hod', 'teacher'].includes(role) && (
                <form onSubmit={handleVerifyId} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-3">
                  <h2 className="text-sm font-semibold text-[#142B4A]">Verify Digital ID Token</h2>
                  <input
                    type="text"
                    required
                    value={verifyToken}
                    onChange={(e) => setVerifyToken(e.target.value)}
                    placeholder="Paste Digital ID QR token..."
                    className="w-full px-3 py-2 text-xs border rounded-lg"
                  />
                  <button type="submit" className="px-4 py-2 rounded-lg text-xs font-medium bg-[#7B1113] text-white">Verify ID</button>
                  {verifyResult && (
                    <div className={`p-3 rounded-lg text-xs ${verifyResult.verified ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>
                      {verifyResult.verified ? `Verified: ${verifyResult.user?.name} (${verifyResult.user?.role})` : verifyResult.message}
                    </div>
                  )}
                </form>
              )}
            </div>
          )}

          {subTab === 'qr' && (
            <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-4">
              {role === 'student' ? (
                <form onSubmit={handleQrCheckIn} className="flex flex-col sm:flex-row gap-3 items-end">
                  <div className="flex-1 w-full">
                    <label className="block text-xs font-medium text-gray-600 mb-1">Enter Faculty QR Attendance Token</label>
                    <input
                      type="text"
                      required
                      value={qrTokenInput}
                      onChange={(e) => setQrTokenInput(e.target.value)}
                      placeholder="Paste active session token..."
                      className="w-full px-3 py-2 text-xs border rounded-lg"
                    />
                  </div>
                  <button type="submit" className="px-4 py-2 rounded-lg text-xs font-medium bg-[#7B1113] text-white">Check In</button>
                </form>
              ) : (
                <div>
                  <h2 className="text-sm font-semibold text-[#142B4A] mb-2">QR Attendance Sessions ({qrSessions.length})</h2>
                  {qrSessions.length === 0 ? (
                    <p className="text-xs text-gray-400">No QR attendance sessions created yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {qrSessions.map((s) => (
                        <div key={s.id} className="p-3 rounded-lg bg-gray-50 border text-xs flex justify-between">
                          <span>{s.dept_code} Sem {s.semester} · {s.subject}</span>
                          <span className="font-mono text-[#7B1113]">{s.token}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {subTab === 'academics' && (
            <div className="space-y-4">
              <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
                <h2 className="text-sm font-semibold text-[#142B4A] mb-3">Exam Hall Tickets ({hallTickets.length})</h2>
                {hallTickets.length === 0 ? (
                  <p className="text-xs text-gray-400">No exam hall tickets issued yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-gray-50 text-gray-600 uppercase">
                        <tr><th className="py-2 px-3">Ticket #</th><th className="py-2 px-3">Exam</th><th className="py-2 px-3">Room / Seat</th><th className="py-2 px-3">Status</th></tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {hallTickets.map((ht) => (
                          <tr key={ht.id}>
                            <td className="py-2 px-3 font-mono">{ht.hall_ticket_no}</td>
                            <td className="py-2 px-3">{ht.exam_title} ({ht.subject})</td>
                            <td className="py-2 px-3">{ht.room_number} · Seat {ht.seat_number}</td>
                            <td className="py-2 px-3 uppercase">{ht.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {role === 'student' && (
                <form onSubmit={handleCreateConcession} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                  <select value={concessionForm.concession_type} onChange={(e) => setConcessionForm({ ...concessionForm, concession_type: e.target.value })} className="px-3 py-2 text-xs border rounded-lg bg-white">
                    <option value="scholarship">Scholarship</option>
                    <option value="merit">Merit Aid</option>
                    <option value="financial_aid">Financial Aid</option>
                    <option value="installment_plan">Installment Plan</option>
                  </select>
                  <input type="number" min="1" required placeholder="Amount (₹)" value={concessionForm.amount} onChange={(e) => setConcessionForm({ ...concessionForm, amount: e.target.value })} className="px-3 py-2 text-xs border rounded-lg" />
                  <input type="text" required placeholder="Reason / eligibility" value={concessionForm.reason} onChange={(e) => setConcessionForm({ ...concessionForm, reason: e.target.value })} className="px-3 py-2 text-xs border rounded-lg" />
                  <button type="submit" className="px-4 py-2 rounded-lg text-xs font-medium bg-[#142B4A] text-white">Apply Concession</button>
                </form>
              )}

              <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
                <h2 className="text-sm font-semibold text-[#142B4A] mb-3">Scholarships & Fee Concessions ({concessions.length})</h2>
                {concessions.length === 0 ? (
                  <p className="text-xs text-gray-400">No concession requests found.</p>
                ) : (
                  <div className="space-y-2">
                    {concessions.map((c) => (
                      <div key={c.id} className="p-3 rounded-lg bg-gray-50 border text-xs flex justify-between">
                        <span>{c.concession_type} · ₹{c.amount} — {c.reason}</span>
                        <span className="font-semibold uppercase">{c.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {subTab === 'helpdesk' && (
            <div className="space-y-4">
              <form onSubmit={handleCreateTicket} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <select value={ticketForm.category} onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value })} className="px-3 py-2 text-xs border rounded-lg bg-white">
                  <option value="general">General</option>
                  <option value="academic">Academic</option>
                  <option value="it_support">IT Support</option>
                  <option value="fees">Fees</option>
                  <option value="hostel">Hostel</option>
                  <option value="transport">Transport</option>
                  <option value="grievance">Grievance</option>
                </select>
                <select value={ticketForm.priority} onChange={(e) => setTicketForm({ ...ticketForm, priority: e.target.value })} className="px-3 py-2 text-xs border rounded-lg bg-white">
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
                <input type="text" required placeholder="Subject" value={ticketForm.subject} onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })} className="px-3 py-2 text-xs border rounded-lg" />
                <button type="submit" className="px-4 py-2 rounded-lg text-xs font-medium bg-[#7B1113] text-white">Submit Ticket</button>
                <input type="text" required placeholder="Describe your issue or grievance..." value={ticketForm.description} onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })} className="sm:col-span-3 px-3 py-2 text-xs border rounded-lg" />
                <label className="flex items-center gap-2 text-xs text-gray-600">
                  <input type="checkbox" checked={ticketForm.is_confidential} onChange={(e) => setTicketForm({ ...ticketForm, is_confidential: e.target.checked })} />
                  Confidential
                </label>
              </form>

              <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
                <h2 className="text-sm font-semibold text-[#142B4A] mb-3">Helpdesk Tickets ({tickets.length}) & Library Transactions ({libraryTx.length})</h2>
                {tickets.length === 0 ? (
                  <p className="text-xs text-gray-400">No helpdesk tickets yet.</p>
                ) : (
                  <div className="space-y-2">
                    {tickets.map((t) => (
                      <div key={t.id} className="p-3 rounded-lg bg-gray-50 border text-xs flex justify-between">
                        <span>[{t.category} / {t.priority}] {t.subject}</span>
                        <span className="uppercase font-semibold">{t.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {subTab === 'campus' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-2">
                <h2 className="text-sm font-semibold text-[#142B4A] flex items-center gap-1.5"><Bus size={15} /> Transport Routes</h2>
                <p className="text-xs text-gray-500">Active routes: {transport.routes?.length || 0}</p>
                {transport.my_allocation && <p className="text-xs text-emerald-700">Assigned: {transport.my_allocation.route_code}</p>}
              </div>
              <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-2">
                <h2 className="text-sm font-semibold text-[#142B4A] flex items-center gap-1.5"><Building size={15} /> Hostel Management</h2>
                <p className="text-xs text-gray-500">Rooms: {hostel.rooms?.length || 0} · Requests: {hostel.requests?.length || 0}</p>
              </div>
              <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-2">
                <h2 className="text-sm font-semibold text-[#142B4A] flex items-center gap-1.5"><BarChart2 size={15} /> Campus Polls</h2>
                {polls.length === 0 ? (
                  <p className="text-xs text-gray-400">No active polls right now.</p>
                ) : (
                  polls.map((pl) => (
                    <div key={pl.id} className="text-xs space-y-1 border-t pt-2">
                      <div className="font-medium text-gray-800">{pl.question}</div>
                      <div className="flex flex-wrap gap-1">
                        {(pl.options || []).map((opt) => (
                          <button key={opt} type="button" onClick={() => handleVote(pl.id, opt)} className={`px-2 py-1 rounded border text-[11px] ${pl.my_vote === opt ? 'bg-[#142B4A] text-white' : 'bg-gray-50'}`}>
                            {pl.my_vote === opt && <CheckCircle size={10} className="inline mr-1" />}{opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
