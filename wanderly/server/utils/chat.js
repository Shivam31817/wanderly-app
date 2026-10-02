/**
 * Travel assistant. Grounds the answer in destinations retrieved from MongoDB
 * (retrieval-augmented generation). Falls back to a rule-based responder.
 */
const recommender = require('./recommender');
const { llmEnabled, askLLM } = require('./llm');

const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');

function localReply(text, matches) {
  const t = text.toLowerCase();
  if (/^(hi|hello|hey|namaste)\b/.test(t)) {
    return 'Hi! I can suggest places, compare destinations, and estimate costs. Try "beach trip under ₹4000 a day" or "best time to visit Ladakh".';
  }
  if (!matches.length) {
    return "I couldn't find a close match. Try describing the mood (peaceful, adventurous, cultural), a place type (beach, mountain), or a budget.";
  }
  const budgetMatch = t.match(/(?:under|below|within|budget(?: of)?)\s*(?:rs\.?|₹|inr)?\s*(\d[\d,]*)/);
  let list = matches;
  let note = '';
  if (budgetMatch) {
    const cap = Number(budgetMatch[1].replace(/,/g, ''));
    const within = matches.filter((d) => d.pricePerDay <= cap);
    if (within.length) { list = within; note = ` within ${inr(cap)} per day`; }
  }
  if (/best time|when to (go|visit)|season/.test(t)) {
    const d = list[0];
    return `The best time to visit ${d.name} is ${d.bestSeason}. ${d.tagline || ''}`.trim();
  }
  const lines = list.slice(0, 3).map((d) => `• ${d.name} (${d.country}) — ${d.tagline || d.category}, about ${inr(d.pricePerDay)}/day, best in ${d.bestSeason}`);
  return `Here are my top picks${note}:\n${lines.join('\n')}\nOpen any card below, or use the AI Planner for a day-by-day plan.`;
}

exports.reply = async (messages) => {
  const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
  const history = messages.filter((m) => m.role === 'user').slice(-3).map((m) => m.content).join(' ');
  const matches = await recommender.rank(history || lastUser, { limit: 4 });
  let reply;
  let source = 'local';

  if (llmEnabled()) {
    try {
      const context = matches.map((d) => `${d.name}, ${d.country} | ${d.category} | ${inr(d.pricePerDay)}/person/day | best: ${d.bestSeason} | ${d.tagline}`).join('\n');
      const system = `You are Wanderly's friendly travel assistant. Be concise (max 120 words). Prefer recommending from the catalogue below; mention prices in INR per person per day.\nCatalogue matches:\n${context || 'none'}`;
      reply = await askLLM({ system, messages: messages.slice(-8), maxTokens: 500 });
      source = 'llm';
    } catch (err) {
      console.warn('LLM chat failed, using local reply:', err.message);
    }
  }
  if (!reply) reply = localReply(lastUser, matches);
  return { reply, source, suggestions: matches.slice(0, 3).map(({ _id, name, country, category, pricePerDay, image, matchScore }) => ({ _id, name, country, category, pricePerDay, image, matchScore })) };
};
