import { useState, useEffect, useCallback } from 'react'
import API from '../../services/api'
import {
  Sparkles, Send, Trash2, ThumbsUp, ThumbsDown, Plus,
  BookOpen, ShieldCheck, Activity, CalendarCheck, FileEdit
} from 'lucide-react'

const ROLE_TITLES = {
  student: 'Student AI Academic Assistant',
  parent: 'Parent AI Progress Assistant',
  teacher: 'Teacher AI & Assessment Studio',
  hod: 'HOD Department Intelligence',
  dean: 'Dean Academic Intelligence',
  director: 'Director Institutional Intelligence',
  super_admin: 'Super Admin AI Command Center',
}

export default function SmartCampusAIHub({ role = 'student', studentId = null }) {
  const [subTab, setSubTab] = useState('chat')
  const [statusData, setStatusData] = useState(null)
  const [conversations, setConversations] = useState([])
  const [activeConvId, setActiveConvId] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [loadingInit, setLoadingInit] = useState(true)
  const [error, setError] = useState('')

  const [insights, setInsights] = useState({ indicators: [], recommendations: [] })
  const [studyPlan, setStudyPlan] = useState(null)
  const [drafts, setDrafts] = useState([])
  const [draftForm, setDraftForm] = useState({ subject: '', topic: '', assessmentType: 'mcq', difficulty: 'medium' })
  const [creatingDraft, setCreatingDraft] = useState(false)
  const [adminAnalytics, setAdminAnalytics] = useState(null)

  const loadBase = useCallback(async () => {
    setLoadingInit(true)
    setError('')
    try {
      const [sRes, cRes, iRes] = await Promise.all([
        API.get('/ai/status'),
        API.get('/ai/conversations'),
        API.get('/ai/insights', { params: studentId ? { studentId } : {} }),
      ])
      setStatusData(sRes.data)
      setConversations(cRes.data.conversations || [])
      setInsights(iRes.data || { indicators: [], recommendations: [] })

      if (role === 'student') {
        const sp = await API.get('/ai/study-planner')
        setStudyPlan(sp.data)
      }
      if (role === 'teacher' || role === 'hod') {
        const dr = await API.get('/ai/teacher/assessment-drafts')
        setDrafts(dr.data.drafts || [])
      }
      if (role === 'super_admin') {
        const aa = await API.get('/ai/admin/analytics')
        setAdminAnalytics(aa.data)
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to initialize AI Assistant')
    } finally {
      setLoadingInit(false)
    }
  }, [role, studentId])

  useEffect(() => {
    loadBase()
  }, [loadBase])

  const openConversation = async (id) => {
    setActiveConvId(id)
    setError('')
    try {
      const res = await API.get(`/ai/conversations/${id}/messages`)
      setMessages(res.data.messages || [])
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load conversation')
    }
  }

  const handleSend = async (promptText) => {
    const text = String(promptText ?? input).trim()
    if (!text || sending) return
    setSending(true)
    setError('')
    try {
      const res = await API.post('/ai/chat', {
        message: text,
        conversationId: activeConvId,
        featureType: subTab === 'planner' ? 'study_planner' : 'chat',
        ...(studentId ? { studentId } : {}),
      })
      const newConvId = res.data.conversationId
      if (!activeConvId) {
        setActiveConvId(newConvId)
        const cRes = await API.get('/ai/conversations')
        setConversations(cRes.data.conversations || [])
      }
      setMessages((prev) => [
        ...prev,
        { id: `u-${Date.now()}`, sender: 'user', content: text },
        res.data.message,
      ])
      if (promptText === undefined) setInput('')
    } catch (err) {
      setError(err.response?.data?.message || 'AI request failed')
    } finally {
      setSending(false)
    }
  }

  const handleDeleteConv = async (id) => {
    try {
      await API.delete(`/ai/conversations/${id}`)
      setConversations((prev) => prev.filter((c) => c.id !== id))
      if (activeConvId === id) {
        setActiveConvId(null)
        setMessages([])
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete conversation')
    }
  }

  const handleFeedback = async (messageId, rating) => {
    if (typeof messageId !== 'number') return
    try {
      await API.post('/ai/feedback', { messageId, rating })
    } catch {
      // ignore non-blocking feedback errors
    }
  }

  const handleCreateDraft = async (e) => {
    e.preventDefault()
    setCreatingDraft(true)
    setError('')
    try {
      const res = await API.post('/ai/teacher/assessment-draft', draftForm)
      setDrafts((prev) => [res.data.draft, ...prev])
      setDraftForm({ subject: '', topic: '', assessmentType: 'mcq', difficulty: 'medium' })
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate draft')
    } finally {
      setCreatingDraft(false)
    }
  }

  const subTabs = [
    { key: 'chat', label: 'AI Chat', icon: Sparkles },
    { key: 'insights', label: 'Predictive Insights', icon: Activity },
    ...(role === 'student' ? [{ key: 'planner', label: 'Smart Study Planner', icon: CalendarCheck }] : []),
    ...(role === 'teacher' || role === 'hod' ? [{ key: 'assessments', label: 'Assessment Studio', icon: FileEdit }] : []),
    ...(role === 'super_admin' ? [{ key: 'admin', label: 'AI Command Center', icon: ShieldCheck }] : []),
  ]

  const provider = statusData?.provider || { mode: 'fallback', model: 'deterministic-grounded' }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#142B4A] flex items-center gap-2">
            <Sparkles size={22} className="text-[#7B1113]" />
            {ROLE_TITLES[role] || 'Smart Campus AI'}
          </h1>
          <p className="text-sm text-gray-500">
            Role-scoped, data-grounded campus intelligence ({provider.mode === 'live' ? `Live: ${provider.model}` : 'Grounded Fallback Mode'})
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {subTabs.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setSubTab(key)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                subTab === key ? 'bg-[#7B1113] text-white' : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Icon size={13} /> {label}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}

      {loadingInit ? (
        <div className="bg-white rounded-xl shadow-sm p-8 text-center text-xs text-gray-500">
          Loading Smart Campus AI...
        </div>
      ) : (
        <>
          {subTab === 'chat' && (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#142B4A]">Conversations</span>
                  <button
                    type="button"
                    onClick={() => { setActiveConvId(null); setMessages([]) }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] bg-[#142B4A] text-white"
                  >
                    <Plus size={12} /> New
                  </button>
                </div>
                <div className="space-y-1.5 max-h-72 overflow-y-auto">
                  {conversations.map((c) => (
                    <div
                      key={c.id}
                      className={`flex items-center justify-between gap-2 p-2 rounded-lg text-xs cursor-pointer ${
                        activeConvId === c.id ? 'bg-blue-50 text-[#142B4A] font-medium' : 'hover:bg-gray-50 text-gray-700'
                      }`}
                    >
                      <button type="button" onClick={() => openConversation(c.id)} className="truncate flex-1 text-left">
                        {c.title}
                      </button>
                      <button type="button" onClick={() => handleDeleteConv(c.id)} className="text-gray-400 hover:text-red-600" title="Delete">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                  {conversations.length === 0 && (
                    <p className="text-[11px] text-gray-400 py-3 text-center">No saved conversations yet.</p>
                  )}
                </div>
              </div>

              <div className="lg:col-span-3 bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col min-h-[420px]">
                <div className="p-4 border-b border-gray-100 flex flex-wrap gap-1.5">
                  {(statusData?.suggestedPrompts || []).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => handleSend(p)}
                      className="text-[11px] px-2.5 py-1 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 text-left"
                    >
                      {p}
                    </button>
                  ))}
                </div>

                <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-96">
                  {messages.length === 0 && (
                    <div className="text-center text-xs text-gray-400 py-12">
                      Ask a question or select a suggested prompt above to begin.
                    </div>
                  )}
                  {messages.map((m) => (
                    <div key={m.id} className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs whitespace-pre-wrap ${
                          m.sender === 'user' ? 'bg-[#142B4A] text-white' : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {m.content}
                      </div>
                      {m.sender === 'assistant' && Array.isArray(m.sources) && m.sources.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {m.sources.map((s, idx) => (
                            <span key={idx} className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                              <BookOpen size={10} /> {s.type}: {s.title}
                            </span>
                          ))}
                        </div>
                      )}
                      {m.sender === 'assistant' && typeof m.id === 'number' && (
                        <div className="mt-1 flex items-center gap-2 text-gray-400">
                          <button type="button" onClick={() => handleFeedback(m.id, 1)} className="hover:text-emerald-600" title="Helpful">
                            <ThumbsUp size={12} />
                          </button>
                          <button type="button" onClick={() => handleFeedback(m.id, -1)} className="hover:text-red-600" title="Not helpful">
                            <ThumbsDown size={12} />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                  {sending && <div className="text-xs text-gray-400">Generating grounded response...</div>}
                </div>

                <form
                  onSubmit={(e) => { e.preventDefault(); handleSend() }}
                  className="p-3 border-t border-gray-100 flex gap-2"
                >
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask Smart Campus AI..."
                    maxLength={2000}
                    className="flex-1 px-3 py-2 text-xs border rounded-lg"
                  />
                  <button
                    type="submit"
                    disabled={sending || !input.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-[#7B1113] text-white hover:opacity-90 disabled:opacity-40"
                  >
                    <Send size={13} /> Send
                  </button>
                </form>
              </div>
            </div>
          )}

          {subTab === 'insights' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(insights.indicators || []).map((ind) => (
                  <div key={ind.key} className="bg-white rounded-xl shadow-sm p-4 border border-gray-100 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#142B4A]">{ind.label}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium uppercase ${
                        ind.level === 'high' ? 'bg-red-50 text-red-700' :
                        ind.level === 'medium' ? 'bg-amber-50 text-amber-700' :
                        ind.level === 'low' ? 'bg-emerald-50 text-emerald-700' :
                        'bg-slate-100 text-slate-600'
                      }`}>
                        {ind.level}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-gray-800">{ind.metric}</div>
                    <div className="text-[11px] text-gray-400">Logic: {ind.formula}</div>
                  </div>
                ))}
              </div>

              <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-2">
                <h2 className="text-sm font-semibold text-[#142B4A]">Smart Recommendations</h2>
                {(insights.recommendations || []).length === 0 ? (
                  <p className="text-xs text-gray-400">No active risk alerts or recommendations right now.</p>
                ) : (
                  insights.recommendations.map((rec, idx) => (
                    <div key={idx} className="p-3 rounded-lg bg-amber-50/70 border border-amber-200 text-xs">
                      <div className="font-semibold text-amber-900">{rec.title}</div>
                      <div className="text-amber-800 mt-0.5">{rec.summary}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {subTab === 'planner' && role === 'student' && studyPlan && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-2">
                <h2 className="text-sm font-semibold text-[#142B4A]">Attendance & Weak Subjects</h2>
                <p className="text-xs text-gray-600">
                  Overall: {studyPlan.attendanceSummary?.overallPct != null ? `${studyPlan.attendanceSummary.overallPct}%` : 'No attendance records'}
                </p>
                <p className="text-xs text-gray-600">
                  Subjects below 75%: {studyPlan.weakSubjects?.length ? studyPlan.weakSubjects.join(', ') : 'None'}
                </p>
              </div>
              <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-2">
                <h2 className="text-sm font-semibold text-[#142B4A]">Upcoming Exams & Pending Assignments</h2>
                <p className="text-xs text-gray-600">Upcoming Exams: {studyPlan.upcomingExams?.length || 0}</p>
                <p className="text-xs text-gray-600">Pending Assignments: {studyPlan.pendingAssignments?.length || 0}</p>
              </div>
            </div>
          )}

          {subTab === 'assessments' && (role === 'teacher' || role === 'hod') && (
            <div className="space-y-4">
              <form onSubmit={handleCreateDraft} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Subject</label>
                  <input
                    type="text"
                    required
                    value={draftForm.subject}
                    onChange={(e) => setDraftForm({ ...draftForm, subject: e.target.value })}
                    placeholder="e.g. Data Structures"
                    className="w-full px-3 py-2 text-xs border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Topic</label>
                  <input
                    type="text"
                    required
                    value={draftForm.topic}
                    onChange={(e) => setDraftForm({ ...draftForm, topic: e.target.value })}
                    placeholder="e.g. Binary Trees"
                    className="w-full px-3 py-2 text-xs border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Type</label>
                  <select
                    value={draftForm.assessmentType}
                    onChange={(e) => setDraftForm({ ...draftForm, assessmentType: e.target.value })}
                    className="w-full px-3 py-2 text-xs border rounded-lg bg-white"
                  >
                    <option value="mcq">MCQ</option>
                    <option value="short_answer">Short Answer</option>
                    <option value="long_answer">Long Answer</option>
                    <option value="mixed">Mixed Paper</option>
                    <option value="assignment">Assignment</option>
                    <option value="rubric">Rubric</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Difficulty</label>
                  <select
                    value={draftForm.difficulty}
                    onChange={(e) => setDraftForm({ ...draftForm, difficulty: e.target.value })}
                    className="w-full px-3 py-2 text-xs border rounded-lg bg-white"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                    <option value="mixed">Mixed</option>
                  </select>
                </div>
                <button type="submit" disabled={creatingDraft} className="px-4 py-2 rounded-lg text-xs font-medium bg-[#7B1113] text-white">
                  {creatingDraft ? 'Drafting...' : 'Generate Draft'}
                </button>
              </form>

              <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-3">
                <h2 className="text-sm font-semibold text-[#142B4A]">Saved Assessment Drafts (Unpublished)</h2>
                {drafts.length === 0 ? (
                  <p className="text-xs text-gray-400">No assessment drafts created yet.</p>
                ) : (
                  drafts.map((d) => (
                    <div key={d.id} className="p-3 rounded-lg bg-gray-50 border border-gray-100 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#142B4A]">{d.title}</span>
                        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 text-[10px] uppercase">{d.status} · {d.difficulty}</span>
                      </div>
                      <div className="text-[11px] text-gray-600 whitespace-pre-wrap">{d.content?.draftText}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {subTab === 'admin' && role === 'super_admin' && adminAnalytics && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
                  <div className="text-xs text-gray-500">Total AI Requests</div>
                  <div className="text-xl font-bold text-[#142B4A] mt-1">{adminAnalytics.summary?.total_requests ?? 0}</div>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
                  <div className="text-xs text-gray-500">Live / Fallback</div>
                  <div className="text-xl font-bold text-[#7B1113] mt-1">
                    {adminAnalytics.summary?.live_success ?? 0} / {adminAnalytics.summary?.fallback_count ?? 0}
                  </div>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
                  <div className="text-xs text-gray-500">Errors / Rate Limited</div>
                  <div className="text-xl font-bold text-amber-700 mt-1">{adminAnalytics.summary?.error_or_limited ?? 0}</div>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
                  <div className="text-xs text-gray-500">Total Tokens</div>
                  <div className="text-xl font-bold text-emerald-700 mt-1">{adminAnalytics.summary?.total_tokens ?? 0}</div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
                <h2 className="text-sm font-semibold text-[#142B4A] mb-3">Recent AI Usage Logs</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-gray-50 text-gray-600 uppercase">
                      <tr>
                        <th className="py-2 px-3">Role</th>
                        <th className="py-2 px-3">Feature</th>
                        <th className="py-2 px-3">Provider / Model</th>
                        <th className="py-2 px-3">Status</th>
                        <th className="py-2 px-3">Latency</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {(adminAnalytics.recentLogs || []).map((l) => (
                        <tr key={l.id}>
                          <td className="py-2 px-3 font-medium">{l.user_role}</td>
                          <td className="py-2 px-3">{l.feature_type}</td>
                          <td className="py-2 px-3">{l.provider} / {l.model}</td>
                          <td className="py-2 px-3">{l.status}</td>
                          <td className="py-2 px-3">{l.latency_ms}ms</td>
                        </tr>
                      ))}
                      {(adminAnalytics.recentLogs || []).length === 0 && (
                        <tr><td colSpan={5} className="py-6 text-center text-gray-400">No AI usage logs yet.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
