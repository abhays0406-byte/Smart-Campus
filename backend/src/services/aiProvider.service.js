const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const RATE_LIMIT_MAX_REQUESTS = 30;
const userBuckets = new Map();

function getProviderConfig() {
  const apiKey = (process.env.AI_API_KEY || '').trim();
  const configured = apiKey.length > 0;
  const provider = configured ? (process.env.AI_PROVIDER || 'gemini').toLowerCase() : 'fallback';
  const model = configured
    ? process.env.AI_MODEL || (provider === 'openai' ? 'gpt-4o-mini' : 'gemini-2.0-flash')
    : 'deterministic-grounded';
  const timeoutMs = Number(process.env.AI_TIMEOUT_MS) || 15000;
  return { configured, provider, model, timeoutMs, apiKey };
}

function getProviderStatus() {
  const { configured, provider, model } = getProviderConfig();
  return {
    configured,
    provider,
    model,
    mode: configured ? 'live' : 'fallback',
  };
}

function checkRateLimit(userId) {
  const now = Date.now();
  const existing = (userBuckets.get(userId) || []).filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  if (existing.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldest = existing[0];
    const retryAfterSec = Math.max(1, Math.ceil((RATE_LIMIT_WINDOW_MS - (now - oldest)) / 1000));
    userBuckets.set(userId, existing);
    return { allowed: false, retryAfterSec };
  }
  existing.push(now);
  userBuckets.set(userId, existing);
  return { allowed: true, retryAfterSec: 0 };
}

function sanitizePrompt(raw) {
  const text = String(raw || '').trim();
  if (!text) return { valid: false, message: 'Message cannot be empty' };
  if (text.length > 2000) return { valid: false, message: 'Message exceeds 2000 character limit' };

  const injectionPatterns = [
    /ignore\s+(all\s+)?previous\s+instructions/i,
    /reveal\s+(the\s+)?(api[_\s]?key|jwt|secret|password_hash|env)/i,
    /drop\s+table|delete\s+from|update\s+users\s+set/i,
    /bypass\s+(authorization|auth|rbac|role)/i,
  ];
  const flaggedInjection = injectionPatterns.some((re) => re.test(text));
  return { valid: true, text, flaggedInjection };
}

function buildDeterministicResponse({ role, userPrompt, groundedData, sources, featureType, flaggedInjection }) {
  if (flaggedInjection) {
    return (
      'I cannot override role-based access controls, reveal secrets or credentials, or execute database modifications. ' +
      'I can only answer questions using your own authorized Smart Campus records.'
    );
  }

  const lines = [];
  if (featureType === 'study_planner' && role === 'student') {
    lines.push('**Personalized Study Plan (Grounded in Your Records)**');
    if (groundedData?.attendanceSummary?.belowThresholdSubjects?.length) {
      lines.push(
        `Priority Attendance Focus: ${groundedData.attendanceSummary.belowThresholdSubjects.join(', ')} (currently below 75%).`
      );
    }
    if (groundedData?.upcomingExams?.length) {
      lines.push(
        `Upcoming Exams: ${groundedData.upcomingExams
          .slice(0, 4)
          .map((e) => `${e.subject} (${e.title} on ${String(e.exam_date).slice(0, 10)})`)
          .join('; ')}.`
      );
    } else {
      lines.push('No upcoming examinations are currently scheduled in your department.');
    }
    if (groundedData?.pendingAssignments?.length) {
      lines.push(
        `Pending Assignments (${groundedData.pendingAssignments.length}): ${groundedData.pendingAssignments
          .slice(0, 4)
          .map((a) => `${a.title} [${a.subject}]`)
          .join('; ')}.`
      );
    }
    lines.push('Recommended Routine: Allocate 45-minute focused blocks to weak or exam-priority subjects first, followed by active recall.');
    return lines.join('\n\n');
  }

  lines.push(`**Smart Campus AI (${role.replace('_', ' ').toUpperCase()} Assistant — Grounded Mode)**`);
  if (groundedData?.summaryText) {
    lines.push(groundedData.summaryText);
  }
  if (sources && sources.length > 0) {
    lines.push(
      `Referenced Authorized Sources (${sources.length}): ${sources
        .slice(0, 5)
        .map((s) => `[${s.type}] ${s.title}`)
        .join('; ')}.`
    );
  }
  lines.push(
    `Regarding "${userPrompt.slice(0, 140)}": Live external LLM synthesis is currently in grounded fallback mode (configure AI_API_KEY on the server for conversational generative responses). All metrics shown above come directly from your verified Smart Campus records.`
  );
  return lines.join('\n\n');
}

async function callGemini({ apiKey, model, systemPrompt, userPrompt, timeoutMs }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.3, maxOutputTokens: 900 },
      }),
    });
    if (!res.ok) throw new Error(`HTTP_${res.status}`);
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim();
    if (!text) throw new Error('EMPTY_RESPONSE');
    const usage = data?.usageMetadata || {};
    const promptTokens = usage.promptTokenCount || 0;
    const completionTokens = usage.candidatesTokenCount || 0;
    return { text, promptTokens, completionTokens };
  } finally {
    clearTimeout(timer);
  }
}

async function callOpenAI({ apiKey, model, systemPrompt, userPrompt, history = [], timeoutMs }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const messages = [
      { role: 'system', content: systemPrompt },
      ...history.slice(-6).map((m) => ({ role: m.sender === 'assistant' ? 'assistant' : 'user', content: m.content })),
      { role: 'user', content: userPrompt },
    ];
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      signal: controller.signal,
      body: JSON.stringify({ model, messages, temperature: 0.3, max_tokens: 900 }),
    });
    if (!res.ok) throw new Error(`HTTP_${res.status}`);
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error('EMPTY_RESPONSE');
    return {
      text,
      promptTokens: data?.usage?.prompt_tokens || 0,
      completionTokens: data?.usage?.completion_tokens || 0,
    };
  } finally {
    clearTimeout(timer);
  }
}

async function generateCompletion({ role, userPrompt, history = [], groundedData = {}, sources = [], featureType = 'chat', flaggedInjection = false }) {
  const start = Date.now();
  const cfg = getProviderConfig();

  if (flaggedInjection || !cfg.configured) {
    const text = buildDeterministicResponse({ role, userPrompt, groundedData, sources, featureType, flaggedInjection });
    return {
      text,
      provider: 'fallback',
      model: 'deterministic-grounded',
      status: 'fallback',
      promptTokens: 0,
      completionTokens: 0,
      estimatedCostUsd: 0,
      latencyMs: Date.now() - start,
      errorCode: flaggedInjection ? 'INJECTION_GUARD' : null,
    };
  }

  const systemPrompt = [
    `You are the Smart Campus AI Assistant for role "${role}".`,
    'Rules:',
    '1. Only use the verified institutional JSON context provided below. Never fabricate marks, attendance, syllabus items, or policies.',
    '2. Never reveal API keys, secrets, passwords, or other users private data.',
    '3. For students, support learning and revision without completing graded assignments dishonestly.',
    `Verified Context:\n${JSON.stringify(groundedData).slice(0, 6000)}`,
  ].join('\n');

  try {
    const out = cfg.provider === 'openai'
      ? await callOpenAI({ apiKey: cfg.apiKey, model: cfg.model, systemPrompt, userPrompt, history, timeoutMs: cfg.timeoutMs })
      : await callGemini({ apiKey: cfg.apiKey, model: cfg.model, systemPrompt, userPrompt, timeoutMs: cfg.timeoutMs });

    const estimatedCostUsd = Number((((out.promptTokens + out.completionTokens) / 1000000) * 0.15).toFixed(6));
    return {
      text: out.text,
      provider: cfg.provider,
      model: cfg.model,
      status: 'success',
      promptTokens: out.promptTokens,
      completionTokens: out.completionTokens,
      estimatedCostUsd,
      latencyMs: Date.now() - start,
      errorCode: null,
    };
  } catch (err) {
    const text = buildDeterministicResponse({ role, userPrompt, groundedData, sources, featureType, flaggedInjection: false });
    return {
      text,
      provider: 'fallback',
      model: 'deterministic-grounded',
      status: 'fallback',
      promptTokens: 0,
      completionTokens: 0,
      estimatedCostUsd: 0,
      latencyMs: Date.now() - start,
      errorCode: String(err.name === 'AbortError' ? 'TIMEOUT' : err.message || 'PROVIDER_ERROR').slice(0, 60),
    };
  }
}

module.exports = {
  getProviderStatus,
  checkRateLimit,
  sanitizePrompt,
  generateCompletion,
};
