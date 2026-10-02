/**
 * Itinerary planner. Uses the LLM when a key is configured, otherwise a
 * rule-based generator built from the destination's highlights and category.
 * The budget is always computed server-side so numbers stay consistent.
 */
const { llmEnabled, askLLM, extractJSON } = require('./llm');

const STYLE_MULT = { budget: 0.7, standard: 1, luxury: 2.3 };

const CATEGORY_FLAVOUR = {
  beach: { morning: 'Sunrise walk and breakfast near the shore', evening: 'Sunset by the water followed by seafood dinner' },
  mountain: { morning: 'Early start with a viewpoint and hot breakfast', evening: 'Bonfire or cosy dinner with local dishes' },
  city: { morning: 'Local breakfast and a walking tour of the old quarter', evening: 'Street food crawl and evening lights' },
  heritage: { morning: 'Beat the crowds with an early monument visit', evening: 'Cultural performance or old-town stroll' },
  adventure: { morning: 'Briefing, gear check and a morning activity session', evening: 'Recovery dinner and stargazing' },
  wildlife: { morning: 'Dawn safari while animals are most active', evening: 'Naturalist talk and an early night' },
  wellness: { morning: 'Yoga or guided meditation session', evening: 'Light satvik dinner and a quiet evening' },
};

function budgetFor(dest, { days, travelers, style }) {
  const perDay = dest.pricePerDay * (STYLE_MULT[style] || 1);
  const total = Math.round(perDay * days * travelers);
  const split = { stay: 0.4, food: 0.25, transport: 0.15, activities: 0.2 };
  const breakdown = Object.fromEntries(Object.entries(split).map(([k, v]) => [k, Math.round(total * v)]));
  return { total, perPerson: Math.round(total / travelers), breakdown };
}

function localPlan(dest, { days, interests }) {
  const flavour = CATEGORY_FLAVOUR[dest.category] || CATEGORY_FLAVOUR.city;
  const hl = dest.highlights.length ? dest.highlights : [dest.name];
  const dayList = [];
  for (let d = 1; d <= days; d++) {
    const a = hl[(d - 1) % hl.length];
    const b = hl[d % hl.length];
    const activities = [];
    if (d === 1) activities.push({ time: 'Morning', text: `Arrive in ${dest.name}, check in and settle down` });
    else activities.push({ time: 'Morning', text: flavour.morning });
    activities.push({ time: 'Afternoon', text: `Explore: ${a}` });
    if (d === days && days > 1) activities.push({ time: 'Evening', text: `Last-minute shopping for souvenirs, then depart` });
    else activities.push({ time: 'Evening', text: d % 2 ? flavour.evening : `Visit: ${b}` });
    dayList.push({ day: d, title: d === 1 ? 'Arrival & first look' : d === days ? 'Final day' : a, activities });
  }
  const extra = interests ? ` Tailored around: ${interests}.` : '';
  return {
    title: `${days} days in ${dest.name}`,
    summary: `${dest.tagline || dest.description.slice(0, 120)}.${extra}`,
    days: dayList,
    tips: [`Best time to visit: ${dest.bestSeason}.`, 'Book stays and popular activities in advance.', 'Carry some cash and a power bank for remote stretches.'],
  };
}

exports.buildItinerary = async (dest, params) => {
  const budget = budgetFor(dest, params);
  let plan;
  let source = 'local';

  if (llmEnabled()) {
    try {
      const system = 'You are an expert travel planner. Reply with ONLY valid JSON, no markdown.';
      const prompt = `Plan a ${params.days}-day trip to ${dest.name}, ${dest.country} for ${params.travelers} traveller(s), travel style: ${params.style}.
Traveller interests: ${params.interests || 'general sightseeing'}.
Known highlights: ${dest.highlights.join(', ')}. Best season: ${dest.bestSeason}.
Return JSON exactly in this shape:
{"title":string,"summary":string,"days":[{"day":number,"title":string,"activities":[{"time":"Morning|Afternoon|Evening","text":string}]}],"tips":[string,string,string]}
Include exactly ${params.days} days, 3 activities per day, and practical local detail.`;
      const text = await askLLM({ system, messages: [{ role: 'user', content: prompt }], maxTokens: 2500 });
      plan = extractJSON(text);
      if (!Array.isArray(plan.days) || !plan.days.length) throw new Error('bad plan');
      source = 'llm';
    } catch (err) {
      console.warn('LLM itinerary failed, using local planner:', err.message);
    }
  }
  if (!plan) plan = localPlan(dest, params);
  return { ...plan, budget, source };
};

exports.budgetFor = budgetFor;
