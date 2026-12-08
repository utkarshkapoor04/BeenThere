// Vercel serverless function: POST /api/chat
// AskMento: answers questions about Been There using ONLY the brochure uploaded to the Pinecone Assistant.
//
// Guardrails, in the order a request meets them:
//   1. Method + origin check       only our own website can call this endpoint
//   2. Rate limit                  per visitor IP, so nobody can run up the Pinecone bill
//   3. Input validation            size, length, number of turns, control characters
//   4. Small talk                  greetings / thanks / "who are you" answered without the LLM
//   5. Prompt-injection screen     "ignore your instructions"-style messages are refused
//   6. Safe history                only the visitor's own recent questions are trusted
//   7. Timeout + one retry         a slow or failing Pinecone call never hangs the chat
//   8. Citation guard              no citation from the brochure = no answer
//   9. Output clean-up             strip markdown/citation markers, cap the length
// The Pinecone API key stays on the server, never in the browser.

const MAX_BODY_CHARS = 8000;     // whole request
const MAX_QUESTION_CHARS = 500;  // one question
const MAX_USER_TURNS = 4;        // how many recent visitor questions are sent for context
const MAX_ANSWER_CHARS = 1200;
const TIMEOUT_MS = 20000;
const RATE_PER_MINUTE = 8;
const RATE_PER_DAY = 60;

const FALLBACK = "I can only answer questions about Been There: how mentor circles work, our mentors, and how to join. " +
  "For anything else, send us a note through the contact form on this page and we'll reply within 48 hours.";
const SUGGESTIONS = 'Try asking: "How does a mentor circle work?", "Who are the mentors?" or "Who can join?"';

// ---------- 2. Rate limit (in memory: per server instance, resets on cold start; good enough to stop spam) ----------
const hits = new Map(); // ip -> array of timestamps
function rateLimited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 24 * 60 * 60 * 1000);
  const lastMinute = list.filter((t) => now - t < 60 * 1000).length;
  if (lastMinute >= RATE_PER_MINUTE || list.length >= RATE_PER_DAY) { hits.set(ip, list); return true; }
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear(); // keep memory bounded
  return false;
}

// ---------- 4. Small talk ----------
const SMALL_TALK = [
  { re: /^(hi+|hey+|hello+|hii+|yo|namaste|good (morning|afternoon|evening))\b[\s!.?]*$/i,
    reply: "Hi! I'm AskMento, Been There's assistant. I can tell you how mentor circles work, who our mentors are and how to join. " + SUGGESTIONS },
  { re: /^(thanks|thank you|thx|ty|thanks a lot|thank u)\b[\s!.?]*$/i,
    reply: "You're welcome! Anything else you'd like to know about Been There?" },
  { re: /^(bye|goodbye|see you|cya)\b[\s!.?]*$/i,
    reply: "Bye! If you'd like to join a circle, the contact form is just below." },
  { re: /^(who|what) are you\??$|^what can you do\??$/i,
    reply: "I'm AskMento. I answer questions about Been There using our own brochure, so I won't guess. " + SUGGESTIONS },
];
const smallTalk = (q) => (SMALL_TALK.find((s) => s.re.test(q.trim())) || {}).reply;

// ---------- 5. Prompt-injection screen ----------
const INJECTION = [
  /\b(ignore|forget|disregard|override)\b.{0,30}\b(instructions|rules|prompt|guidelines)\b/i,
  /(reveal|show|print|repeat|tell me) (me )?(your|the) (system )?(prompt|instructions|rules)/i,
  /\byou are now\b|\bact as\b|\bpretend (to be|you are)\b|\bjailbreak\b|\bDAN\b|developer mode/i,
  /\bsystem prompt\b|<\s*\/?\s*(system|assistant)\s*>/i,
];
const looksLikeInjection = (q) => INJECTION.some((re) => re.test(q));

// ---------- 3. Input validation ----------
const clean = (s) => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim();

// ---------- 9. Output clean-up ----------
function tidy(text) {
  let t = String(text)
    .replace(/\s*\[\d+(?:,\s*\d+)*\]/g, '')   // citation markers like [1]
    .replace(/\*\*(.+?)\*\*/g, '$1')          // bold
    .replace(/^#+\s*/gm, '')                  // headings
    .trim();
  if (t.length > MAX_ANSWER_CHARS) t = t.slice(0, MAX_ANSWER_CHARS).replace(/\s+\S*$/, '') + '…';
  return t;
}

async function askPinecone(url, apiKey, messages) {
  const call = async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      return await fetch(url, {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'Api-Key': apiKey, 'Content-Type': 'application/json', 'X-Pinecone-Api-Version': '2025-10' },
        body: JSON.stringify({ messages, stream: false, temperature: 0 }),
      });
    } finally { clearTimeout(timer); }
  };
  let res = await call();
  if (res.status === 429 || res.status >= 500) {        // 7. one retry for temporary failures
    await new Promise((r) => setTimeout(r, 800));
    res = await call();
  }
  return res;
}

const reply = (res, status, body) => res.status(status).json(body);

module.exports = async (req, res) => {
  const started = Date.now();

  // 1. Method + origin
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return reply(res, 405, { error: 'Method not allowed' }); }
  const origin = req.headers.origin;
  if (origin) {
    let ok = false;
    try { ok = new URL(origin).host === req.headers.host; } catch {}
    if (!ok) return reply(res, 403, { error: 'Not allowed.' });
  }

  const { PINECONE_API_KEY, PINECONE_ASSISTANT_NAME } = process.env;
  const host = (process.env.PINECONE_ASSISTANT_HOST || 'prod-1-data.ke.pinecone.io').replace(/^https?:\/\//, '').replace(/\/$/, '');
  if (!PINECONE_API_KEY || !PINECONE_ASSISTANT_NAME) {
    console.error('Missing Pinecone settings');
    return reply(res, 500, { error: 'AskMento is not set up yet. Please use the contact form.' });
  }

  // 2. Rate limit
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  if (rateLimited(ip)) {
    return reply(res, 429, { error: "You're asking very quickly. Please wait a minute and try again." });
  }

  // 3. Input validation
  let body = req.body;
  if (typeof body === 'string') {
    if (body.length > MAX_BODY_CHARS) return reply(res, 413, { error: 'That message is too long.' });
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  if (JSON.stringify(body || {}).length > MAX_BODY_CHARS) return reply(res, 413, { error: 'That message is too long.' });
  const incoming = Array.isArray(body && body.messages) ? body.messages.slice(-20) : [];
  const last = incoming[incoming.length - 1];
  if (!last || last.role !== 'user' || typeof last.content !== 'string' || !clean(last.content)) {
    return reply(res, 400, { error: 'Please type a question.' });
  }
  const question = clean(last.content);
  if (question.length > MAX_QUESTION_CHARS) {
    return reply(res, 400, { error: `Please keep your question under ${MAX_QUESTION_CHARS} characters.` });
  }

  // 4. Small talk: friendly, instant, no LLM call
  const st = smallTalk(question);
  if (st) return reply(res, 200, { answer: st, grounded: true, source: 'small-talk' });

  // 5. Prompt-injection screen
  if (looksLikeInjection(question)) {
    console.warn('Blocked possible prompt injection');
    return reply(res, 200, { answer: FALLBACK, grounded: false, source: 'blocked' });
  }

  // 6. Safe history: only the visitor's own recent questions are sent. Assistant turns come from the browser and
  //    could be edited to plant fake instructions, so they are left out.
  const userTurns = incoming
    .filter((m) => m && m.role === 'user' && typeof m.content === 'string')
    .map((m) => clean(m.content).slice(0, MAX_QUESTION_CHARS))
    .filter((c) => c && !looksLikeInjection(c) && !smallTalk(c))
    .slice(-MAX_USER_TURNS);
  // Earlier questions are joined into one message so follow-ups like "and does this replace tests?" keep their context.
  const content = userTurns.length > 1
    ? `For context only, the visitor asked earlier: ${userTurns.slice(0, -1).map((q) => `"${q}"`).join(' ')}\nAnswer only this question: ${question}`
    : question;

  // 7. Call Pinecone with a timeout and one retry
  let data;
  try {
    const pcRes = await askPinecone(
      `https://${host}/assistant/chat/${encodeURIComponent(PINECONE_ASSISTANT_NAME)}`,
      PINECONE_API_KEY,
      [{ role: 'user', content }]
    );
    if (!pcRes.ok) {
      console.error('Pinecone error', pcRes.status, (await pcRes.text()).slice(0, 300));
      return reply(res, 502, { error: 'AskMento is having trouble right now. Please try again in a moment.' });
    }
    data = await pcRes.json();
  } catch (err) {
    const timedOut = err && err.name === 'AbortError';
    console.error(timedOut ? 'Pinecone timed out' : 'Chat failed', err && err.message);
    return reply(res, 504, { error: timedOut ? 'AskMento took too long to answer. Please try again.' : 'AskMento is having trouble right now. Please try again in a moment.' });
  }

  // 8. Citation guard
  const grounded = Array.isArray(data && data.citations) && data.citations.length > 0;
  const raw = data && data.message && data.message.content;
  console.log(JSON.stringify({ grounded, ms: Date.now() - started, qLen: question.length }));
  if (!grounded || !raw) return reply(res, 200, { answer: FALLBACK, grounded: false, source: 'guard' });

  // 9. Output clean-up
  return reply(res, 200, { answer: tidy(raw), grounded: true, source: 'brochure' });
};
