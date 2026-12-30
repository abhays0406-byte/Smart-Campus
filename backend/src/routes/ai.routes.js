const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { protect, authorize } = require('../middleware/auth.middleware');
const aiProvider = require('../services/aiProvider.service');
const aiContext = require('../services/aiContext.service');

const ALL_PORTAL_ROLES = ['super_admin', 'director', 'dean', 'hod', 'teacher', 'student', 'parent'];

const SUGGESTED_PROMPTS = {
  student: [
    'Summarize my attendance and how many classes I need for 75%',
    'Build a revision plan for my upcoming exams and pending assignments',
    'Explain key concepts in Data Structures for exam preparation',
  ],
  parent: [
    'Summarize my child’s attendance and published exam performance',
    'What assignments or upcoming exams should my child focus on?',
  ],
  teacher: [
    'Suggest a 50-minute lesson plan and classroom activity for my subject',
    'Help me structure revision questions for weak topics',
  ],
  hod: [
    'Summarize my department’s attendance, faculty strength, and pending leaves',
    'What academic risk areas need attention in my department?',
  ],
  dean: [
    'Compare attendance and student strength across my assigned departments',
    'Highlight department-level academic priorities',
  ],
  director: [
    'Provide an institution-wide summary of departments and fee collections',
    'Identify cross-department attendance trends and priorities',
  ],
  super_admin: [
    'Summarize platform user activity and AI system health',
    'Review AI usage statistics and fallback/error status',
  ],
};

router.use(protect, authorize(...ALL_PORTAL_ROLES));

router.get('/status', (req, res) => {
  res.json({
    provider: aiProvider.getProviderStatus(),
    role: req.user.role,
    suggestedPrompts: SUGGESTED_PROMPTS[req.user.role] || [],
  });
});

router.get('/conversations', async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT id, feature_type, title, created_at, updated_at
       FROM ai_conversations WHERE user_id = $1 ORDER BY updated_at DESC LIMIT 30`,
      [req.user.id]
    );
    res.json({ conversations: r.rows });
  } catch (err) {
    console.error('GET /api/ai/conversations error:', err);
    res.status(500).json({ message: 'Failed to load AI conversations' });
  }
});

router.get('/conversations/:id/messages', async (req, res) => {
  const convId = Number(req.params.id);
  if (!Number.isInteger(convId) || convId <= 0) return res.status(400).json({ message: 'Invalid conversation ID' });
  try {
    const own = await pool.query(`SELECT id, user_id, title FROM ai_conversations WHERE id = $1`, [convId]);
    if (own.rows.length === 0) return res.status(404).json({ message: 'Conversation not found' });
    if (own.rows[0].user_id !== req.user.id) return res.status(403).json({ message: 'Access denied' });

    const msgs = await pool.query(
      `SELECT id, sender, content, sources, metadata, created_at FROM ai_messages WHERE conversation_id = $1 ORDER BY created_at ASC`,
      [convId]
    );
    res.json({ conversation: own.rows[0], messages: msgs.rows });
  } catch (err) {
    console.error('GET /api/ai/conversations/:id/messages error:', err);
    res.status(500).json({ message: 'Failed to load messages' });
  }
});

router.delete('/conversations/:id', async (req, res) => {
  const convId = Number(req.params.id);
  if (!Number.isInteger(convId) || convId <= 0) return res.status(400).json({ message: 'Invalid conversation ID' });
  try {
    const own = await pool.query(`SELECT id, user_id FROM ai_conversations WHERE id = $1`, [convId]);
    if (own.rows.length === 0) return res.status(404).json({ message: 'Conversation not found' });
    if (own.rows[0].user_id !== req.user.id) return res.status(403).json({ message: 'Access denied' });

    await pool.query(`DELETE FROM ai_conversations WHERE id = $1 AND user_id = $2`, [convId, req.user.id]);
    res.json({ message: 'Conversation deleted' });
  } catch (err) {
    console.error('DELETE /api/ai/conversations/:id error:', err);
    res.status(500).json({ message: 'Failed to delete conversation' });
  }
});

router.post('/chat', async (req, res) => {
  const { message, conversationId, featureType = 'chat', studentId, departmentId } = req.body || {};
  const check = aiProvider.sanitizePrompt(message);
  if (!check.valid) return res.status(400).json({ message: check.message });

  const rl = aiProvider.checkRateLimit(req.user.id);
  if (!rl.allowed) {
    await pool.query(
      `INSERT INTO ai_usage_logs (user_id, user_role, feature_type, provider, model, status, error_code)
       VALUES ($1, $2, $3, 'system', 'rate-limiter', 'rate_limited', 'RATE_LIMIT')`,
      [req.user.id, req.user.role, String(featureType).slice(0, 50)]
    );
    return res.status(429).json({ message: `Rate limit exceeded. Retry in ${rl.retryAfterSec}s.` });
  }

  try {
    const [groundedData, sources] = await Promise.all([
      aiContext.getRoleScopedContext(req.user, { studentId, departmentId }),
      aiContext.searchAuthorizedKnowledge(req.user, check.text),
    ]);

    let convId = conversationId ? Number(conversationId) : null;
    let history = [];
    if (convId) {
      const own = await pool.query(`SELECT id, user_id FROM ai_conversations WHERE id = $1`, [convId]);
      if (own.rows.length === 0) return res.status(404).json({ message: 'Conversation not found' });
      if (own.rows[0].user_id !== req.user.id) return res.status(403).json({ message: 'Access denied to conversation' });
      history = (await pool.query(`SELECT sender, content FROM ai_messages WHERE conversation_id=$1 ORDER BY created_at ASC LIMIT 10`, [convId])).rows;
    } else {
      const title = check.text.slice(0, 80);
      const ins = await pool.query(
        `INSERT INTO ai_conversations (user_id, role, feature_type, title) VALUES ($1, $2, $3, $4) RETURNING id`,
        [req.user.id, req.user.role, String(featureType).slice(0, 50), title]
      );
      convId = ins.rows[0].id;
    }

    await pool.query(`INSERT INTO ai_messages (conversation_id, sender, content) VALUES ($1, 'user', $2)`, [convId, check.text]);

    const aiRes = await aiProvider.generateCompletion({
      role: req.user.role,
      userPrompt: check.text,
      history,
      groundedData,
      sources,
      featureType,
      flaggedInjection: check.flaggedInjection,
    });

    const msgIns = await pool.query(
      `INSERT INTO ai_messages (conversation_id, sender, content, sources, metadata)
       VALUES ($1, 'assistant', $2, $3, $4) RETURNING id, sender, content, sources, metadata, created_at`,
      [
        convId,
        aiRes.text,
        JSON.stringify(sources),
        JSON.stringify({ provider: aiRes.provider, model: aiRes.model, status: aiRes.status, latencyMs: aiRes.latencyMs }),
      ]
    );
    await pool.query(`UPDATE ai_conversations SET updated_at = NOW() WHERE id = $1`, [convId]);
    await pool.query(
      `INSERT INTO ai_usage_logs (user_id, user_role, feature_type, provider, model, status, prompt_tokens, completion_tokens, estimated_cost_usd, latency_ms, error_code)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        req.user.id,
        req.user.role,
        String(featureType).slice(0, 50),
        aiRes.provider,
        aiRes.model,
        aiRes.status,
        aiRes.promptTokens,
        aiRes.completionTokens,
        aiRes.estimatedCostUsd,
        aiRes.latencyMs,
        aiRes.errorCode,
      ]
    );

    res.json({
      conversationId: convId,
      message: msgIns.rows[0],
      sources,
      providerStatus: aiProvider.getProviderStatus(),
    });
  } catch (err) {
    if (err.statusCode === 403) return res.status(403).json({ message: err.message });
    console.error('POST /api/ai/chat error:', err);
    res.status(500).json({ message: 'Failed to process AI request' });
  }
});

router.post('/feedback', async (req, res) => {
  const { messageId, rating, comment } = req.body || {};
  const msgId = Number(messageId);
  if (!Number.isInteger(msgId) || msgId <= 0 || ![1, -1].includes(Number(rating))) {
    return res.status(400).json({ message: 'Valid messageId and rating (1 or -1) required' });
  }
  try {
    const own = await pool.query(
      `SELECT m.id FROM ai_messages m JOIN ai_conversations c ON c.id = m.conversation_id WHERE m.id = $1 AND c.user_id = $2`,
      [msgId, req.user.id]
    );
    if (own.rows.length === 0) return res.status(404).json({ message: 'Message not found' });
    await pool.query(
      `INSERT INTO ai_feedback (message_id, user_id, rating, comment) VALUES ($1, $2, $3, $4)
       ON CONFLICT (message_id, user_id) DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment`,
      [msgId, req.user.id, Number(rating), comment ? String(comment).slice(0, 500) : null]
    );
    res.json({ message: 'Feedback recorded' });
  } catch (err) {
    console.error('POST /api/ai/feedback error:', err);
    res.status(500).json({ message: 'Failed to record feedback' });
  }
});

router.get('/insights', async (req, res) => {
  try {
    const data = await aiContext.computeExplainableInsights(req.user, {
      studentId: req.query.studentId,
      departmentId: req.query.departmentId,
    });
    res.json(data);
  } catch (err) {
    if (err.statusCode === 403) return res.status(403).json({ message: err.message });
    console.error('GET /api/ai/insights error:', err);
    res.status(500).json({ message: 'Failed to compute AI insights' });
  }
});

router.get('/study-planner', authorize('student'), async (req, res) => {
  try {
    const data = await aiContext.computeExplainableInsights(req.user);
    const plan = {
      studentProfile: data.context.profile,
      attendanceSummary: data.context.attendanceSummary,
      weakSubjects: data.context.attendanceSummary.belowThresholdSubjects || [],
      upcomingExams: data.context.upcomingExams || [],
      pendingAssignments: data.context.pendingAssignments || [],
      recommendations: data.recommendations || [],
    };
    res.json(plan);
  } catch (err) {
    console.error('GET /api/ai/study-planner error:', err);
    res.status(500).json({ message: 'Failed to generate study planner' });
  }
});

router.get('/teacher/assessment-drafts', authorize('teacher', 'hod'), async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT id, subject, assessment_type, difficulty, title, content, status, created_at
       FROM ai_assessment_drafts WHERE teacher_id = $1 ORDER BY created_at DESC LIMIT 25`,
      [req.user.id]
    );
    res.json({ drafts: r.rows });
  } catch (err) {
    console.error('GET /api/ai/teacher/assessment-drafts error:', err);
    res.status(500).json({ message: 'Failed to load assessment drafts' });
  }
});

router.post('/teacher/assessment-draft', authorize('teacher', 'hod'), async (req, res) => {
  const { subject, assessmentType = 'mcq', difficulty = 'medium', topic } = req.body || {};
  if (!subject || !topic) return res.status(400).json({ message: 'subject and topic are required' });
  const allowedTypes = ['mcq', 'short_answer', 'long_answer', 'mixed', 'assignment', 'rubric'];
  const allowedDiff = ['easy', 'medium', 'hard', 'mixed'];
  if (!allowedTypes.includes(assessmentType) || !allowedDiff.includes(difficulty)) {
    return res.status(400).json({ message: 'Invalid assessmentType or difficulty' });
  }

  try {
    const aiOut = await aiProvider.generateCompletion({
      role: req.user.role,
      userPrompt: `Draft a ${difficulty} ${assessmentType} assessment/rubric for subject "${String(subject).trim()}" on topic "${String(topic).trim()}". Keep as an unapproved teacher draft.`,
      groundedData: { subject, topic, assessmentType, difficulty },
      featureType: 'assessment_draft',
    });

    const content = {
      topic: String(topic).trim(),
      draftText: aiOut.text,
      note: 'Draft only — requires teacher review before classroom or examination use.',
    };
    const ins = await pool.query(
      `INSERT INTO ai_assessment_drafts (teacher_id, subject, assessment_type, difficulty, title, content, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'draft') RETURNING *`,
      [req.user.id, String(subject).trim(), assessmentType, difficulty, `${subject} - ${topic} (${assessmentType})`.slice(0, 200), JSON.stringify(content)]
    );
    await pool.query(
      `INSERT INTO ai_usage_logs (user_id, user_role, feature_type, provider, model, status, latency_ms)
       VALUES ($1, $2, 'assessment_draft', $3, $4, $5, $6)`,
      [req.user.id, req.user.role, aiOut.provider, aiOut.model, aiOut.status, aiOut.latencyMs]
    );
    res.status(201).json({ draft: ins.rows[0] });
  } catch (err) {
    console.error('POST /api/ai/teacher/assessment-draft error:', err);
    res.status(500).json({ message: 'Failed to create assessment draft' });
  }
});

// Super Admin AI Command Center (strictly separate from Director and all other roles)
router.get('/admin/analytics', authorize('super_admin'), async (req, res) => {
  try {
    const [totalsRes, byRoleRes, recentRes] = await Promise.all([
      pool.query(
        `SELECT COUNT(*)::int AS total_requests,
                COUNT(*) FILTER (WHERE status = 'success')::int AS live_success,
                COUNT(*) FILTER (WHERE status = 'fallback')::int AS fallback_count,
                COUNT(*) FILTER (WHERE status IN ('error', 'rate_limited'))::int AS error_or_limited,
                COALESCE(SUM(prompt_tokens + completion_tokens), 0)::int AS total_tokens,
                COALESCE(SUM(estimated_cost_usd), 0)::float AS total_cost_usd
         FROM ai_usage_logs`
      ),
      pool.query(
        `SELECT user_role, COUNT(*)::int AS requests FROM ai_usage_logs GROUP BY user_role ORDER BY requests DESC`
      ),
      pool.query(
        `SELECT l.id, l.user_role, l.feature_type, l.provider, l.model, l.status, l.latency_ms, l.error_code, l.created_at
         FROM ai_usage_logs l ORDER BY l.created_at DESC LIMIT 20`
      ),
    ]);
    res.json({
      providerStatus: aiProvider.getProviderStatus(),
      summary: totalsRes.rows[0],
      byRole: byRoleRes.rows,
      recentLogs: recentRes.rows,
    });
  } catch (err) {
    console.error('GET /api/ai/admin/analytics error:', err);
    res.status(500).json({ message: 'Failed to load AI analytics' });
  }
});

module.exports = router;
