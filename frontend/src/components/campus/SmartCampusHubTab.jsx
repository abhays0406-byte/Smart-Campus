import { useState, useEffect, useCallback } from 'react'
import API from '../../services/api'
import {
  CreditCard, QrCode, Ticket, LifeBuoy, Bus, Building,
  BarChart2, CheckCircle, Download, FileText, Briefcase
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
  const [marksCorrections, setMarksCorrections] = useState([])
  const [concessions, setConcessions] = useState([])
  const [certificates, setCertificates] = useState([])
  const [libraryBooks, setLibraryBooks] = useState([])
  const [libraryTx, setLibraryTx] = useState([])
  const [tickets, setTickets] = useState([])
  const [transport, setTransport] = useState({ routes: [], my_allocation: null, allocations: [] })
  const [hostel, setHostel] = useState({ rooms: [], my_allocation: null, requests: [] })
  const [polls, setPolls] = useState([])
  const [placementApps, setPlacementApps] = useState([])
  const [eventRegs, setEventRegs] = useState([])

  const [htForm, setHtForm] = useState({ exam_id: '', student_id: '', room_number: '', seat_number: '' })
  const [mcForm, setMcForm] = useState({ exam_id: '', student_id: '', requested_marks: '', reason: '' })
  const [certForm, setCertForm] = useState({ service_type: 'bonafide', title: '', description: '' })
  const [issueForm, setIssueForm] = useState({ book_id: '', user_id: '' })
  const [trAllocForm, setTrAllocForm] = useState({ route_id: '', student_id: '', stop_name: '' })
  const [hoAllocForm, setHoAllocForm] = useState({ room_id: '', student_id: '' })
  const [ticketForm, setTicketForm] = useState({ category: 'general', priority: 'medium', subject: '', description: '', is_confidential: false })
  const [concessionForm, setConcessionForm] = useState({ concession_type: 'scholarship', amount: '', reason: '' })
  const [hostelReqForm, setHostelReqForm] = useState({ request_type: 'leave', details: '' })
  const [roomForm, setRoomForm] = useState({ hostel_name: 'Boys Hostel A', room_number: '', capacity: 2, monthly_fee: 4000 })
  const [routeForm, setRouteForm] = useState({ route_code: '', route_name: '', vehicle_number: '', driver_name: '', monthly_fee: 1500 })
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const loadAll = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [idRes, htRes, conRes, libRes, bkRes, hdRes, trRes, hoRes, poRes, plRes, evRes] = await Promise.all([
        API.get('/campus/digital-id'),
        API.get('/campus/hall-tickets'),
        API.get('/campus/concessions'),
        API.get('/campus/library/transactions'),
        API.get('/services/library'),
        API.get('/campus/helpdesk'),
        API.get('/campus/transport'),
        API.get('/campus/hostel'),
        API.get('/campus/polls'),
        API.get('/campus/placements/applications'),
        API.get('/campus/events/registrations'),
      ])
      setDigitalId(idRes.data.digital_id || null)
      setHallTickets(htRes.data.hall_tickets || [])
      setConcessions(conRes.data.concessions || [])
      setLibraryTx(libRes.data.transactions || [])
      setLibraryBooks(bkRes.data.books || bkRes.data || [])
      setTickets(hdRes.data.tickets || [])
      setTransport(trRes.data || { routes: [], my_allocation: null, allocations: [] })
      setHostel(hoRes.data || { rooms: [], my_allocation: null, requests: [] })
      setPolls(poRes.data.polls || [])
      setPlacementApps(plRes.data.applications || [])
      setEventRegs(evRes.data.registrations || [])

      if (!['parent', 'teacher'].includes(role)) {
        const certRes = await API.get('/services/requests')
        const allReqs = certRes.data.requests || certRes.data || []
        setCertificates(allReqs.filter((r) => ['bonafide', 'character_certificate', 'transfer_certificate'].includes(r.service_type)))
      }
      if (role === 'teacher' || role === 'hod') {
        const qrRes = await API.get('/campus/qr-attendance/sessions')
        setQrSessions(qrRes.data.sessions || [])
      }
      if (['teacher', 'hod', 'dean', 'director', 'super_admin'].includes(role)) {
        const mcRes = await API.get('/campus/marks-corrections')
        setMarksCorrections(mcRes.data.requests || [])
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

  const downloadCertificatePdf = (c) => {
    const doc = new jsPDF()
    doc.setFontSize(16)
    doc.text(`SMART CAMPUS — ${c.service_type.replace(/_/g, ' ').toUpperCase()}`, 14, 22)
    doc.setFontSize(11)
    doc.text(`Request ID: #${c.id}`, 14, 36)
    doc.text(`Title: ${c.title}`, 14, 44)
    doc.text(`Status: ${String(c.status).toUpperCase()}`, 14, 52)
    doc.text(`Details: ${c.description}`, 14, 62, { maxWidth: 180 })
    doc.save(`certificate-${c.id}.pdf`)
  }

  const downloadEventCertPdf = (reg) => {
    const doc = new jsPDF({ orientation: 'landscape' })
    doc.setFontSize(20)
    doc.text('CERTIFICATE OF PARTICIPATION', 70, 40)
    doc.setFontSize(13)
    doc.text(`Awarded to: ${reg.student_name} (${reg.roll_number || 'Student'})`, 50, 70)
    doc.text(`Event: ${reg.event_title}`, 50, 85)
    doc.text(`Date: ${reg.event_date ? String(reg.event_date).slice(0, 10) : '-'}`, 50, 100)
    doc.save(`event-certificate-${reg.id}.pdf`)
  }

  const handleAction = async (fn, successMsg) => {
    setError('')
    setMsg('')
    try {
      await fn()
      if (successMsg) setMsg(successMsg)
      await loadAll()
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed')
    }
  }

  const subTabs = [
    { key: 'id', label: 'Digital ID', icon: CreditCard },
    { key: 'qr', label: 'QR Attendance', icon: QrCode },
    { key: 'academics', label: 'Hall Tickets & Fees', icon: Ticket },
    { key: 'certificates', label: 'Certificates', icon: FileText },
    { key: 'helpdesk', label: 'Library & Helpdesk', icon: LifeBuoy },
    { key: 'campus', label: 'Hostel, Transport & Polls', icon: Building },
    { key: 'placement_events', label: 'Placements & Events', icon: Briefcase },
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#142B4A]">Smart Campus Hub</h1>
          <p className="text-sm text-gray-500">Digital ID, QR Attendance, Exams, Certificates, Helpdesk, Transport, Hostel, Placements & Polls</p>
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
                  <div className="pt-2">
                    <button type="button" onClick={downloadIdPdf} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#142B4A] text-white text-xs">
                      <Download size={13} /> Download PDF ID
                    </button>
                  </div>
                </div>
              </div>

              {['super_admin', 'director', 'dean', 'hod', 'teacher'].includes(role) && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    API.post('/campus/digital-id/verify', { qr_token: verifyToken })
                      .then((r) => setVerifyResult(r.data))
                      .catch((err) => setVerifyResult({ verified: false, message: err.response?.data?.message || 'Verification failed' }))
                  }}
                  className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-3"
                >
                  <h2 className="text-sm font-semibold text-[#142B4A]">Verify Digital ID Token</h2>
                  <input type="text" required value={verifyToken} onChange={(e) => setVerifyToken(e.target.value)} placeholder="Paste Digital ID QR token..." className="w-full px-3 py-2 text-xs border rounded-lg" />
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
                <form onSubmit={(e) => { e.preventDefault(); handleAction(() => API.post('/campus/qr-attendance/check-in', { token: qrTokenInput }), 'QR attendance marked').then(() => setQrTokenInput('')) }} className="flex flex-col sm:flex-row gap-3 items-end">
                  <div className="flex-1 w-full">
                    <label className="block text-xs font-medium text-gray-600 mb-1">Enter Faculty QR Attendance Token</label>
                    <input type="text" required value={qrTokenInput} onChange={(e) => setQrTokenInput(e.target.value)} placeholder="Paste active session token..." className="w-full px-3 py-2 text-xs border rounded-lg" />
                  </div>
                  <button type="submit" className="px-4 py-2 rounded-lg text-xs font-medium bg-[#7B1113] text-white">Check In</button>
                </form>
              ) : (
                <div>
                  <h2 className="text-sm font-semibold text-[#142B4A] mb-2">QR Attendance Sessions ({qrSessions.length})</h2>
                  {qrSessions.length === 0 ? <p className="text-xs text-gray-400">No QR attendance sessions created yet.</p> : (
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
              {['hod', 'dean', 'super_admin'].includes(role) && (
                <form onSubmit={(e) => { e.preventDefault(); handleAction(() => API.post('/campus/hall-tickets/issue', htForm), 'Hall ticket issued').then(() => setHtForm({ exam_id: '', student_id: '', room_number: '', seat_number: '' })) }} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
                  <input type="number" required placeholder="Exam ID" value={htForm.exam_id} onChange={(e) => setHtForm({ ...htForm, exam_id: e.target.value })} className="px-3 py-2 text-xs border rounded-lg" />
                  <input type="number" required placeholder="Student ID" value={htForm.student_id} onChange={(e) => setHtForm({ ...htForm, student_id: e.target.value })} className="px-3 py-2 text-xs border rounded-lg" />
                  <input type="text" required placeholder="Room #" value={htForm.room_number} onChange={(e) => setHtForm({ ...htForm, room_number: e.target.value })} className="px-3 py-2 text-xs border rounded-lg" />
                  <input type="text" required placeholder="Seat #" value={htForm.seat_number} onChange={(e) => setHtForm({ ...htForm, seat_number: e.target.value })} className="px-3 py-2 text-xs border rounded-lg" />
                  <button type="submit" className="px-4 py-2 rounded-lg text-xs font-medium bg-[#7B1113] text-white">Issue Hall Ticket</button>
                </form>
              )}

              <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
                <h2 className="text-sm font-semibold text-[#142B4A] mb-3">Exam Hall Tickets ({hallTickets.length})</h2>
                {hallTickets.length === 0 ? <p className="text-xs text-gray-400">No exam hall tickets issued yet.</p> : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-gray-50 text-gray-600 uppercase">
                        <tr><th className="py-2 px-3">Ticket #</th><th className="py-2 px-3">Exam</th><th className="py-2 px-3">Room / Seat</th><th className="py-2 px-3">Attendance</th></tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {hallTickets.map((ht) => (
                          <tr key={ht.id}>
                            <td className="py-2 px-3 font-mono">{ht.hall_ticket_no}</td>
                            <td className="py-2 px-3">{ht.exam_title} ({ht.subject})</td>
                            <td className="py-2 px-3">{ht.room_number} · Seat {ht.seat_number}</td>
                            <td className="py-2 px-3 flex items-center gap-1.5">
                              <span className="uppercase">{ht.attendance_status}</span>
                              {['teacher', 'hod', 'dean', 'super_admin'].includes(role) && (
                                <>
                                  <button type="button" onClick={() => handleAction(() => API.patch(`/campus/hall-tickets/${ht.id}/attendance`, { attendance_status: 'present' }), 'Marked present')} className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px]">Present</button>
                                  <button type="button" onClick={() => handleAction(() => API.patch(`/campus/hall-tickets/${ht.id}/attendance`, { attendance_status: 'absent' }), 'Marked absent')} className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[10px]">Absent</button>
                                </>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {['teacher', 'hod'].includes(role) && (
                <form onSubmit={(e) => { e.preventDefault(); handleAction(() => API.post('/campus/marks-corrections', mcForm), 'Marks correction submitted').then(() => setMcForm({ exam_id: '', student_id: '', requested_marks: '', reason: '' })) }} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
                  <input type="number" required placeholder="Exam ID" value={mcForm.exam_id} onChange={(e) => setMcForm({ ...mcForm, exam_id: e.target.value })} className="px-3 py-2 text-xs border rounded-lg" />
                  <input type="number" required placeholder="Student ID" value={mcForm.student_id} onChange={(e) => setMcForm({ ...mcForm, student_id: e.target.value })} className="px-3 py-2 text-xs border rounded-lg" />
                  <input type="number" min="0" required placeholder="Requested Marks" value={mcForm.requested_marks} onChange={(e) => setMcForm({ ...mcForm, requested_marks: e.target.value })} className="px-3 py-2 text-xs border rounded-lg" />
                  <input type="text" required placeholder="Reason" value={mcForm.reason} onChange={(e) => setMcForm({ ...mcForm, reason: e.target.value })} className="px-3 py-2 text-xs border rounded-lg" />
                  <button type="submit" className="px-4 py-2 rounded-lg text-xs font-medium bg-[#142B4A] text-white">Request Correction</button>
                </form>
              )}

              {['teacher', 'hod', 'dean', 'director', 'super_admin'].includes(role) && (
                <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-2">
                  <h2 className="text-sm font-semibold text-[#142B4A]">Marks Correction Requests ({marksCorrections.length})</h2>
                  {marksCorrections.length === 0 ? <p className="text-xs text-gray-400">No marks correction requests.</p> : (
                    marksCorrections.map((mc) => (
                      <div key={mc.id} className="p-3 rounded-lg bg-gray-50 border text-xs flex flex-wrap items-center justify-between gap-2">
                        <span>{mc.student_name} · {mc.exam_title}: {mc.current_marks ?? '-'} → {mc.requested_marks} ({mc.status})</span>
                        {['hod', 'dean', 'super_admin'].includes(role) && mc.status === 'pending' && (
                          <div className="flex gap-1.5">
                            <button type="button" onClick={() => handleAction(() => API.patch(`/campus/marks-corrections/${mc.id}/review`, { status: 'approved' }), 'Marks correction approved')} className="px-2 py-1 rounded bg-emerald-600 text-white text-[11px]">Approve</button>
                            <button type="button" onClick={() => handleAction(() => API.patch(`/campus/marks-corrections/${mc.id}/review`, { status: 'rejected' }), 'Marks correction rejected')} className="px-2 py-1 rounded bg-red-600 text-white text-[11px]">Reject</button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {role === 'student' && (
                <form onSubmit={(e) => { e.preventDefault(); handleAction(() => API.post('/campus/concessions', concessionForm), 'Concession request submitted').then(() => setConcessionForm({ concession_type: 'scholarship', amount: '', reason: '' })) }} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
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
                {concessions.length === 0 ? <p className="text-xs text-gray-400">No concession requests found.</p> : (
                  <div className="space-y-2">
                    {concessions.map((c) => (
                      <div key={c.id} className="p-3 rounded-lg bg-gray-50 border text-xs flex flex-wrap items-center justify-between gap-2">
                        <span>{c.student_name ? `${c.student_name} · ` : ''}{c.concession_type} · ₹{c.amount} — {c.reason}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold uppercase">{c.status}</span>
                          {['super_admin', 'director'].includes(role) && c.status === 'pending' && (
                            <>
                              <button type="button" onClick={() => handleAction(() => API.patch(`/campus/concessions/${c.id}/review`, { status: 'approved' }), 'Concession approved')} className="px-2 py-1 rounded bg-emerald-600 text-white text-[11px]">Approve</button>
                              <button type="button" onClick={() => handleAction(() => API.patch(`/campus/concessions/${c.id}/review`, { status: 'rejected' }), 'Concession rejected')} className="px-2 py-1 rounded bg-red-600 text-white text-[11px]">Reject</button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {subTab === 'certificates' && (
            <div className="space-y-4">
              {role === 'student' && (
                <form onSubmit={(e) => { e.preventDefault(); handleAction(() => API.post('/services/requests', certForm), 'Certificate request submitted').then(() => setCertForm({ service_type: 'bonafide', title: '', description: '' })) }} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                  <select value={certForm.service_type} onChange={(e) => setCertForm({ ...certForm, service_type: e.target.value })} className="px-3 py-2 text-xs border rounded-lg bg-white">
                    <option value="bonafide">Bonafide Certificate</option>
                    <option value="character_certificate">Character Certificate</option>
                    <option value="transfer_certificate">Transfer Certificate</option>
                  </select>
                  <input type="text" required placeholder="Purpose / Title" value={certForm.title} onChange={(e) => setCertForm({ ...certForm, title: e.target.value })} className="px-3 py-2 text-xs border rounded-lg" />
                  <input type="text" required placeholder="Details..." value={certForm.description} onChange={(e) => setCertForm({ ...certForm, description: e.target.value })} className="px-3 py-2 text-xs border rounded-lg" />
                  <button type="submit" className="px-4 py-2 rounded-lg text-xs font-medium bg-[#7B1113] text-white">Request Certificate</button>
                </form>
              )}

              <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-2">
                <h2 className="text-sm font-semibold text-[#142B4A]">Digital Certificates ({certificates.length})</h2>
                {certificates.length === 0 ? <p className="text-xs text-gray-400">No certificate requests found.</p> : (
                  certificates.map((c) => (
                    <div key={c.id} className="p-3 rounded-lg bg-gray-50 border text-xs flex flex-wrap items-center justify-between gap-2">
                      <span>[{c.service_type.replace(/_/g, ' ')}] {c.title} — {c.status}</span>
                      <div className="flex gap-1.5">
                        {c.status === 'approved' && (
                          <button type="button" onClick={() => downloadCertificatePdf(c)} className="px-2 py-1 rounded bg-[#142B4A] text-white text-[11px]">Download PDF</button>
                        )}
                        {['hod', 'dean', 'director', 'super_admin'].includes(role) && c.status === 'pending' && (
                          <>
                            <button type="button" onClick={() => handleAction(() => API.patch(`/services/requests/${c.id}/review`, { status: 'approved' }), 'Certificate approved')} className="px-2 py-1 rounded bg-emerald-600 text-white text-[11px]">Approve</button>
                            <button type="button" onClick={() => handleAction(() => API.patch(`/services/requests/${c.id}/review`, { status: 'rejected' }), 'Certificate rejected')} className="px-2 py-1 rounded bg-red-600 text-white text-[11px]">Reject</button>
                          </>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {subTab === 'helpdesk' && (
            <div className="space-y-4">
              <form onSubmit={(e) => { e.preventDefault(); handleAction(() => API.post('/campus/helpdesk', ticketForm), 'Helpdesk ticket submitted').then(() => setTicketForm({ category: 'general', priority: 'medium', subject: '', description: '', is_confidential: false })) }} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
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

              <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-2">
                <h2 className="text-sm font-semibold text-[#142B4A]">Helpdesk Tickets ({tickets.length})</h2>
                {tickets.length === 0 ? <p className="text-xs text-gray-400">No helpdesk tickets yet.</p> : (
                  tickets.map((t) => (
                    <div key={t.id} className="p-3 rounded-lg bg-gray-50 border text-xs flex flex-wrap items-center justify-between gap-2">
                      <span>[{t.category} / {t.priority}] {t.subject} {t.is_confidential ? '(Confidential)' : ''}</span>
                      <div className="flex items-center gap-2">
                        <span className="uppercase font-semibold">{t.status}</span>
                        {['super_admin', 'director', 'dean', 'hod'].includes(role) && !['resolved', 'closed'].includes(t.status) && (
                          <>
                            <button type="button" onClick={() => handleAction(() => API.patch(`/campus/helpdesk/${t.id}`, { status: 'escalated', escalation_level: (t.escalation_level || 0) + 1 }), `Ticket #${t.id} escalated`)} className="px-2 py-1 rounded bg-amber-600 text-white text-[11px]">Escalate</button>
                            <button type="button" onClick={() => handleAction(() => API.patch(`/campus/helpdesk/${t.id}`, { status: 'resolved' }), `Ticket #${t.id} resolved`)} className="px-2 py-1 rounded bg-emerald-600 text-white text-[11px]">Resolve</button>
                          </>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {['super_admin', 'college_admin', 'hod', 'teacher'].includes(role) && (
                <form onSubmit={(e) => { e.preventDefault(); handleAction(() => API.post('/campus/library/issue', issueForm), 'Book issued').then(() => setIssueForm({ book_id: '', user_id: '' })) }} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <input type="number" required placeholder="Book ID" value={issueForm.book_id} onChange={(e) => setIssueForm({ ...issueForm, book_id: e.target.value })} className="px-3 py-2 text-xs border rounded-lg" />
                  <input type="number" required placeholder="Borrower User ID" value={issueForm.user_id} onChange={(e) => setIssueForm({ ...issueForm, user_id: e.target.value })} className="px-3 py-2 text-xs border rounded-lg" />
                  <button type="submit" className="px-4 py-2 rounded-lg text-xs font-medium bg-[#142B4A] text-white">Issue Book</button>
                </form>
              )}

              <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-2">
                <h2 className="text-sm font-semibold text-[#142B4A]">Library Catalog ({libraryBooks.length}) & Transactions ({libraryTx.length})</h2>
                {libraryBooks.slice(0, 5).map((b) => (
                  <div key={b.id} className="p-2 rounded bg-gray-50 border text-xs flex justify-between items-center">
                    <span>#{b.id} {b.title} ({b.available_copies}/{b.total_copies} avail)</span>
                    {['student', 'teacher'].includes(role) && (
                      <button type="button" onClick={() => handleAction(() => API.post('/campus/library/reserve', { book_id: b.id }), `Reserved "${b.title}"`)} className="px-2 py-1 rounded bg-[#7B1113] text-white text-[11px]">Reserve</button>
                    )}
                  </div>
                ))}
                {libraryTx.map((tx) => (
                  <div key={tx.id} className="p-3 rounded-lg bg-gray-50 border text-xs flex items-center justify-between">
                    <span>{tx.book_title} · {tx.borrower_name} (Due: {String(tx.due_date).slice(0, 10)})</span>
                    <div className="flex items-center gap-2">
                      <span className="uppercase font-semibold">{tx.status} {Number(tx.fine_amount) > 0 ? `· Fine ₹${tx.fine_amount}` : ''}</span>
                      {['super_admin', 'college_admin', 'hod', 'teacher'].includes(role) && tx.status === 'issued' && (
                        <button type="button" onClick={() => handleAction(() => API.patch(`/campus/library/transactions/${tx.id}/return`), `Book #${tx.id} returned`)} className="px-2 py-1 rounded bg-[#142B4A] text-white text-[11px]">Return</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {subTab === 'campus' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-3">
                <h2 className="text-sm font-semibold text-[#142B4A] flex items-center gap-1.5"><Bus size={15} /> Transport Routes ({transport.routes?.length || 0})</h2>
                {transport.my_allocation && <p className="text-xs text-emerald-700">Assigned: {transport.my_allocation.route_code}</p>}
                {['super_admin', 'director'].includes(role) && (
                  <>
                    <form onSubmit={(e) => { e.preventDefault(); handleAction(() => API.post('/campus/transport/routes', routeForm), 'Route added').then(() => setRouteForm({ route_code: '', route_name: '', vehicle_number: '', driver_name: '', monthly_fee: 1500 })) }} className="space-y-2 border-t pt-2">
                      <input type="text" required placeholder="Code (e.g. R-01)" value={routeForm.route_code} onChange={(e) => setRouteForm({ ...routeForm, route_code: e.target.value })} className="w-full px-2.5 py-1.5 text-xs border rounded" />
                      <input type="text" required placeholder="Route Name" value={routeForm.route_name} onChange={(e) => setRouteForm({ ...routeForm, route_name: e.target.value })} className="w-full px-2.5 py-1.5 text-xs border rounded" />
                      <input type="text" required placeholder="Vehicle #" value={routeForm.vehicle_number} onChange={(e) => setRouteForm({ ...routeForm, vehicle_number: e.target.value })} className="w-full px-2.5 py-1.5 text-xs border rounded" />
                      <input type="text" required placeholder="Driver Name" value={routeForm.driver_name} onChange={(e) => setRouteForm({ ...routeForm, driver_name: e.target.value })} className="w-full px-2.5 py-1.5 text-xs border rounded" />
                      <button type="submit" className="w-full py-1.5 rounded bg-[#142B4A] text-white text-xs">Add Route</button>
                    </form>
                    <form onSubmit={(e) => { e.preventDefault(); handleAction(() => API.post('/campus/transport/allocate', trAllocForm), 'Student allocated to route').then(() => setTrAllocForm({ route_id: '', student_id: '', stop_name: '' })) }} className="space-y-2 border-t pt-2">
                      <input type="number" required placeholder="Route ID" value={trAllocForm.route_id} onChange={(e) => setTrAllocForm({ ...trAllocForm, route_id: e.target.value })} className="w-full px-2.5 py-1.5 text-xs border rounded" />
                      <input type="number" required placeholder="Student ID" value={trAllocForm.student_id} onChange={(e) => setTrAllocForm({ ...trAllocForm, student_id: e.target.value })} className="w-full px-2.5 py-1.5 text-xs border rounded" />
                      <input type="text" required placeholder="Stop Name" value={trAllocForm.stop_name} onChange={(e) => setTrAllocForm({ ...trAllocForm, stop_name: e.target.value })} className="w-full px-2.5 py-1.5 text-xs border rounded" />
                      <button type="submit" className="w-full py-1.5 rounded bg-[#7B1113] text-white text-xs">Allocate Student</button>
                    </form>
                  </>
                )}
              </div>

              <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-3">
                <h2 className="text-sm font-semibold text-[#142B4A] flex items-center gap-1.5"><Building size={15} /> Hostel ({hostel.rooms?.length || 0} rooms)</h2>
                {hostel.rooms?.slice(0, 4).map((rm) => (
                  <div key={rm.id} className="text-[11px] text-gray-600 flex justify-between">
                    <span>#{rm.id} {rm.hostel_name} {rm.room_number}</span>
                    <span>{rm.occupied}/{rm.capacity}</span>
                  </div>
                ))}
                {role === 'student' && (
                  <form onSubmit={(e) => { e.preventDefault(); handleAction(() => API.post('/campus/hostel/requests', hostelReqForm), 'Hostel request submitted').then(() => setHostelReqForm({ request_type: 'leave', details: '' })) }} className="space-y-2 border-t pt-2">
                    <select value={hostelReqForm.request_type} onChange={(e) => setHostelReqForm({ ...hostelReqForm, request_type: e.target.value })} className="w-full px-2.5 py-1.5 text-xs border rounded bg-white">
                      <option value="leave">Hostel Leave</option>
                      <option value="visitor">Visitor Pass</option>
                      <option value="maintenance">Maintenance</option>
                    </select>
                    <input type="text" required placeholder="Request details..." value={hostelReqForm.details} onChange={(e) => setHostelReqForm({ ...hostelReqForm, details: e.target.value })} className="w-full px-2.5 py-1.5 text-xs border rounded" />
                    <button type="submit" className="w-full py-1.5 rounded bg-[#7B1113] text-white text-xs">Submit Hostel Request</button>
                  </form>
                )}
                {['super_admin', 'director'].includes(role) && (
                  <>
                    <form onSubmit={(e) => { e.preventDefault(); handleAction(() => API.post('/campus/hostel/rooms', roomForm), 'Hostel room created').then(() => setRoomForm({ hostel_name: 'Boys Hostel A', room_number: '', capacity: 2, monthly_fee: 4000 })) }} className="space-y-2 border-t pt-2">
                      <input type="text" required placeholder="Room # (e.g. A-101)" value={roomForm.room_number} onChange={(e) => setRoomForm({ ...roomForm, room_number: e.target.value })} className="w-full px-2.5 py-1.5 text-xs border rounded" />
                      <button type="submit" className="w-full py-1.5 rounded bg-[#142B4A] text-white text-xs">Add Hostel Room</button>
                    </form>
                    <form onSubmit={(e) => { e.preventDefault(); handleAction(() => API.post('/campus/hostel/allocate', hoAllocForm), 'Room allocated').then(() => setHoAllocForm({ room_id: '', student_id: '' })) }} className="space-y-2 border-t pt-2">
                      <input type="number" required placeholder="Room ID" value={hoAllocForm.room_id} onChange={(e) => setHoAllocForm({ ...hoAllocForm, room_id: e.target.value })} className="w-full px-2.5 py-1.5 text-xs border rounded" />
                      <input type="number" required placeholder="Student ID" value={hoAllocForm.student_id} onChange={(e) => setHoAllocForm({ ...hoAllocForm, student_id: e.target.value })} className="w-full px-2.5 py-1.5 text-xs border rounded" />
                      <button type="submit" className="w-full py-1.5 rounded bg-[#7B1113] text-white text-xs">Allocate Room</button>
                    </form>
                  </>
                )}
                {(hostel.requests || []).slice(0, 3).map((hr) => (
                  <div key={hr.id} className="p-2 rounded bg-gray-50 border text-[11px] flex items-center justify-between gap-1">
                    <span>{hr.request_type}: {hr.details} ({hr.status})</span>
                    {['super_admin', 'director', 'hod'].includes(role) && hr.status === 'pending' && (
                      <button type="button" onClick={() => handleAction(() => API.patch(`/campus/hostel/requests/${hr.id}/review`, { status: 'approved' }), 'Hostel request approved')} className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px]">Approve</button>
                    )}
                  </div>
                ))}
              </div>

              <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-2">
                <h2 className="text-sm font-semibold text-[#142B4A] flex items-center gap-1.5"><BarChart2 size={15} /> Campus Polls</h2>
                {polls.length === 0 ? <p className="text-xs text-gray-400">No active polls right now.</p> : (
                  polls.map((pl) => (
                    <div key={pl.id} className="text-xs space-y-1 border-t pt-2">
                      <div className="font-medium text-gray-800">{pl.question}</div>
                      <div className="flex flex-wrap gap-1">
                        {(pl.options || []).map((opt) => (
                          <button key={opt} type="button" onClick={() => handleAction(() => API.post(`/campus/polls/${pl.id}/vote`, { selected_option: opt }), 'Vote recorded')} className={`px-2 py-1 rounded border text-[11px] ${pl.my_vote === opt ? 'bg-[#142B4A] text-white' : 'bg-gray-50'}`}>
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

          {subTab === 'placement_events' && (
            <div className="space-y-4">
              <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-2">
                <h2 className="text-sm font-semibold text-[#142B4A]">Placement Applications & Interviews ({placementApps.length})</h2>
                {placementApps.length === 0 ? <p className="text-xs text-gray-400">No placement applications found.</p> : (
                  placementApps.map((pa) => (
                    <div key={pa.id} className="p-3 rounded-lg bg-gray-50 border text-xs flex flex-wrap items-center justify-between gap-2">
                      <span>{pa.student_name} · {pa.company_name} ({pa.role_title}) — {pa.status}</span>
                      {['super_admin', 'director', 'dean', 'hod'].includes(role) && (
                        <div className="flex gap-1.5">
                          <button type="button" onClick={() => handleAction(() => API.patch(`/campus/placements/applications/${pa.id}`, { status: 'shortlisted' }), 'Shortlisted')} className="px-2 py-1 rounded bg-[#142B4A] text-white text-[11px]">Shortlist</button>
                          <button type="button" onClick={() => handleAction(() => API.patch(`/campus/placements/applications/${pa.id}`, { status: 'selected' }), 'Marked Selected')} className="px-2 py-1 rounded bg-emerald-600 text-white text-[11px]">Select</button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-2">
                <h2 className="text-sm font-semibold text-[#142B4A]">Event Registrations & Certificates ({eventRegs.length})</h2>
                {eventRegs.length === 0 ? <p className="text-xs text-gray-400">No event registrations found.</p> : (
                  eventRegs.map((er) => (
                    <div key={er.id} className="p-3 rounded-lg bg-gray-50 border text-xs flex flex-wrap items-center justify-between gap-2">
                      <span>{er.student_name} · {er.event_title} — {er.status}</span>
                      <div className="flex gap-1.5">
                        {er.status === 'attended' && (
                          <button type="button" onClick={() => downloadEventCertPdf(er)} className="px-2 py-1 rounded bg-[#142B4A] text-white text-[11px]">Certificate PDF</button>
                        )}
                        {['super_admin', 'director', 'dean', 'hod', 'teacher'].includes(role) && er.status !== 'attended' && (
                          <button type="button" onClick={() => handleAction(() => API.patch(`/campus/events/registrations/${er.id}/attendance`, { status: 'attended' }), 'Marked attended')} className="px-2 py-1 rounded bg-emerald-600 text-white text-[11px]">Mark Attended</button>
                        )}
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
