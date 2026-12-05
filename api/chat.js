// Vercel serverless function: POST /api/chat
// Forwards the visitor's conversation to your Pinecone Assistant and returns its answer.
// The Pinecone API key stays on the server, never in the browser.

const MAX_TURNS = 10;        // how many past messages to send for context
const MAX_CHARS = 1000;      // longest message a visitor can send

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { PINECONE_API_KEY, PINECONE_ASSISTANT_NAME } = process.env;
  const host = (process.env.PINECONE_ASSISTANT_HOST || 'prod-1-data.ke.pinecone.io')
    .replace(/^https?:\/\//, '').replace(/\/$/, '');
  if (!PINECONE_API_KEY || !PINECONE_ASSISTANT_NAME) {
    const missing = ['PINECONE_API_KEY', 'PINECONE_ASSISTANT_NAME'].filter((k) => !process.env[k]);
    return res.status(500).json({ error: 'Missing settings: ' + missing.join(', ') });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  const incoming = Array.isArray(body && body.messages) ? body.messages : [];

  // Keep only clean user/assistant turns, newest last
  const messages = incoming
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, MAX_CHARS) }))
    .filter((m) => m.content)
    .slice(-MAX_TURNS);

  if (!messages.length || messages[messages.length - 1].role !== 'user') {
    return res.status(400).json({ error: 'Please type a question.' });
  }

  try {
    const pcRes = await fetch(
      `https://${host}/assistant/chat/${encodeURIComponent(PINECONE_ASSISTANT_NAME)}`,
      {
        method: 'POST',
        headers: {
          'Api-Key': PINECONE_API_KEY,
          'Content-Type': 'application/json',
          'X-Pinecone-Api-Version': '2025-10',
        },
        body: JSON.stringify({ messages, stream: false }),
      }
    );

    if (!pcRes.ok) {
      console.error('Pinecone error', pcRes.status, await pcRes.text());
      const hint = pcRes.status === 401 ? ' (check PINECONE_API_KEY)'
        : pcRes.status === 404 ? ' (check PINECONE_ASSISTANT_NAME / PINECONE_ASSISTANT_HOST)' : '';
      return res.status(502).json({ error: 'The assistant is unavailable right now' + hint + '.' });
    }

    const data = await pcRes.json();
    const answer = (data && data.message && data.message.content) || "Sorry, I couldn't find an answer to that.";
    return res.status(200).json({ answer });
  } catch (err) {
    console.error('Chat failed', err);
    return res.status(502).json({ error: 'The assistant is unavailable right now.' });
  }
};
