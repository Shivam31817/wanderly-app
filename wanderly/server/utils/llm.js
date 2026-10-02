/**
 * Thin wrapper around the Anthropic Messages API (Node 18+ global fetch).
 * If ANTHROPIC_API_KEY is not set, callers fall back to the local AI engine.
 */
exports.llmEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY);

exports.askLLM = async ({ system, messages, maxTokens = 1800 }) => {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6',
      max_tokens: maxTokens,
      system,
      messages,
    }),
  });
  if (!res.ok) throw new Error(`LLM request failed (${res.status})`);
  const data = await res.json();
  return data.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n');
};

exports.extractJSON = (text) => {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('No JSON found');
  return JSON.parse(text.slice(start, end + 1));
};
