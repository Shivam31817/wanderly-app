/**
 * Lexicon-based sentiment analysis with negation and intensifier handling.
 * Returns { score: -1..1, label: positive | neutral | negative }.
 */
const POS = {
  amazing: 3, awesome: 3, breathtaking: 3, stunning: 3, perfect: 3, fantastic: 3, incredible: 3, magical: 3, wonderful: 3, excellent: 3, love: 2, loved: 2, beautiful: 2, great: 2, lovely: 2, friendly: 2, clean: 1, peaceful: 2, relaxing: 2, delicious: 2, memorable: 2, recommend: 2, worth: 2, enjoyed: 2, best: 3, good: 1, nice: 1, fun: 2, safe: 1, comfortable: 2, scenic: 2, vibrant: 2, helpful: 1, affordable: 1, smooth: 1, happy: 2, calm: 1, authentic: 2,
};
const NEG = {
  terrible: -3, awful: -3, horrible: -3, worst: -3, disgusting: -3, dirty: -2, crowded: -2, overcrowded: -3, overpriced: -2, expensive: -1, scam: -3, rude: -2, boring: -2, disappointing: -2, disappointed: -2, noisy: -1, polluted: -2, unsafe: -3, bad: -2, poor: -2, slow: -1, delayed: -1, unfriendly: -2, waste: -2, avoid: -3, tiring: -1, stressful: -2, rainy: -1, touristy: -1, hassle: -2,
};
const NEGATORS = new Set(['not', 'no', 'never', "don't", 'dont', "wasn't", 'wasnt', "isn't", 'isnt', 'hardly', 'without']);
const BOOST = new Set(['very', 'really', 'extremely', 'super', 'absolutely', 'so']);

exports.analyze = (text = '') => {
  const words = text.toLowerCase().replace(/[^a-z'\s]/g, ' ').split(/\s+/).filter(Boolean);
  let total = 0;
  let hits = 0;
  words.forEach((w, i) => {
    let val = POS[w] ?? NEG[w];
    if (val === undefined) return;
    const prev = words[i - 1];
    const prev2 = words[i - 2];
    if (BOOST.has(prev)) val *= 1.5;
    if (NEGATORS.has(prev) || NEGATORS.has(prev2)) val *= -0.8;
    total += val;
    hits += 1;
  });
  const score = hits ? Math.max(-1, Math.min(1, total / (hits * 3))) : 0;
  const label = score > 0.15 ? 'positive' : score < -0.15 ? 'negative' : 'neutral';
  return { score: Number(score.toFixed(2)), label };
};
