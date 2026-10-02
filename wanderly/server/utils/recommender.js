/**
 * Content-based recommender (TF-IDF + cosine similarity).
 * Each destination becomes a weighted bag-of-words vector. A user query,
 * a user's interest profile, or another destination is vectorised the same
 * way and compared with cosine similarity.
 */
const Destination = require('../models/Destination');

const STOP = new Set('the and for with from that this you your are was were has have had but not all can will its into out our their them they about over under very more most some any also than then there here who what when where which while been being just like get got one two'.split(' '));

const tokenize = (text) =>
  (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));

// Category and tags are repeated so they weigh more than free text
const docText = (d) =>
  [d.name, d.country, d.region, d.category, d.category, ...(d.tags || []), ...(d.tags || []), ...(d.highlights || []), d.tagline, d.description, d.bestSeason].join(' ');

let cache = null;

async function getIndex() {
  if (cache && Date.now() - cache.at < 60_000) return cache;
  const destinations = await Destination.find().lean();
  const df = new Map();
  const docs = destinations.map((d) => {
    const tokens = tokenize(docText(d));
    new Set(tokens).forEach((t) => df.set(t, (df.get(t) || 0) + 1));
    return tokens;
  });
  const N = destinations.length || 1;
  const idf = new Map();
  df.forEach((count, term) => idf.set(term, Math.log((1 + N) / (1 + count)) + 1));
  const vectors = docs.map((tokens) => toVector(tokens, idf));
  cache = { at: Date.now(), destinations, idf, vectors };
  return cache;
}

function toVector(tokens, idf) {
  const tf = new Map();
  tokens.forEach((t) => tf.set(t, (tf.get(t) || 0) + 1));
  const vec = new Map();
  let norm = 0;
  tf.forEach((count, term) => {
    const w = (idf.get(term) || 0) * (1 + Math.log(count));
    if (w > 0) { vec.set(term, w); norm += w * w; }
  });
  norm = Math.sqrt(norm) || 1;
  vec.forEach((w, term) => vec.set(term, w / norm));
  return vec;
}

function cosine(a, b) {
  const [small, big] = a.size < b.size ? [a, b] : [b, a];
  let dot = 0;
  small.forEach((w, term) => { if (big.has(term)) dot += w * big.get(term); });
  return dot;
}

exports.invalidate = () => { cache = null; };

/** Rank destinations against free text (search query, interests, chat message) */
exports.rank = async (text, { limit = 6, exclude = [] } = {}) => {
  const { destinations, idf, vectors } = await getIndex();
  const q = toVector(tokenize(text), idf);
  const skip = new Set(exclude.map(String));
  return destinations
    .map((d, i) => ({ d, score: cosine(q, vectors[i]) }))
    .filter((r) => !skip.has(String(r.d._id)) && r.score > 0)
    .sort((a, b) => b.score - a.score || b.d.rating - a.d.rating)
    .slice(0, limit)
    .map((r) => ({ ...r.d, matchScore: Math.round(Math.min(r.score * 140, 99)) }));
};

/** "You might also like" for a destination page */
exports.similarTo = async (id, limit = 4) => {
  const { destinations, vectors } = await getIndex();
  const idx = destinations.findIndex((d) => String(d._id) === String(id));
  if (idx === -1) return [];
  return destinations
    .map((d, i) => ({ d, score: i === idx ? -1 : cosine(vectors[idx], vectors[i]) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((r) => ({ ...r.d, matchScore: Math.round(Math.min(r.score * 100, 99)) }));
};

/** Personalised feed built from interests + favourites + booked destinations */
exports.forUser = async (user, bookedIds = [], limit = 6) => {
  const { destinations } = await getIndex();
  const liked = destinations.filter((d) => [...user.favorites, ...bookedIds].map(String).includes(String(d._id)));
  const profileText = [...(user.interests || []), ...(user.interests || []), ...liked.map(docText)].join(' ');
  const exclude = [...bookedIds, ...user.favorites];
  if (!profileText.trim()) {
    return destinations.filter((d) => d.featured).sort((a, b) => b.rating - a.rating).slice(0, limit).map((d) => ({ ...d, matchScore: null }));
  }
  const ranked = await exports.rank(profileText, { limit, exclude });
  return ranked.length ? ranked : destinations.slice(0, limit);
};
