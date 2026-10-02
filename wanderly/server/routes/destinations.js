const router = require('express').Router();
const Destination = require('../models/Destination');
const Review = require('../models/Review');
const recommender = require('../utils/recommender');
const { protect, adminOnly } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/error');

router.get('/', asyncHandler(async (req, res) => {
  const { q, category, maxPrice, sort = 'featured' } = req.query;
  const filter = {};
  if (category && category !== 'all') filter.category = category;
  if (maxPrice) filter.pricePerDay = { $lte: Number(maxPrice) };

  let items;
  if (q && q.trim()) {
    // Semantic search: TF-IDF ranking, then apply filters
    const ranked = await recommender.rank(q, { limit: 50 });
    items = ranked.filter((d) => (!filter.category || d.category === filter.category) && (!filter.pricePerDay || d.pricePerDay <= filter.pricePerDay.$lte));
    if (!items.length) {
      const rx = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      items = await Destination.find({ ...filter, $or: [{ name: rx }, { country: rx }, { region: rx }] }).lean();
    }
  } else {
    const sorts = { featured: { featured: -1, rating: -1 }, rating: { rating: -1 }, 'price-asc': { pricePerDay: 1 }, 'price-desc': { pricePerDay: -1 } };
    items = await Destination.find(filter).sort(sorts[sort] || sorts.featured).lean();
  }
  res.json(items);
}));

router.get('/featured', asyncHandler(async (req, res) => {
  res.json(await Destination.find({ featured: true }).sort({ rating: -1 }).limit(6).lean());
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const destination = await Destination.findById(req.params.id).lean();
  if (!destination) return res.status(404).json({ message: 'Destination not found' });
  const [reviews, similar] = await Promise.all([
    Review.find({ destination: destination._id }).populate('user', 'name').sort({ createdAt: -1 }).lean(),
    recommender.similarTo(destination._id, 4),
  ]);
  const counts = { positive: 0, neutral: 0, negative: 0 };
  reviews.forEach((r) => { counts[r.sentiment?.label || 'neutral'] += 1; });
  res.json({ destination, reviews, similar, sentiment: counts });
}));

router.post('/', protect, adminOnly, asyncHandler(async (req, res) => {
  const d = await Destination.create(normalise(req.body));
  recommender.invalidate();
  res.status(201).json(d);
}));

router.put('/:id', protect, adminOnly, asyncHandler(async (req, res) => {
  const d = await Destination.findByIdAndUpdate(req.params.id, normalise(req.body), { new: true, runValidators: true });
  if (!d) return res.status(404).json({ message: 'Destination not found' });
  recommender.invalidate();
  res.json(d);
}));

router.delete('/:id', protect, adminOnly, asyncHandler(async (req, res) => {
  await Destination.findByIdAndDelete(req.params.id);
  await Review.deleteMany({ destination: req.params.id });
  recommender.invalidate();
  res.json({ message: 'Deleted' });
}));

function normalise(body) {
  const b = { ...body };
  ['highlights', 'tags'].forEach((k) => {
    if (typeof b[k] === 'string') b[k] = b[k].split(',').map((s) => s.trim()).filter(Boolean);
  });
  if (b.pricePerDay !== undefined) b.pricePerDay = Number(b.pricePerDay);
  delete b._id; delete b.rating; delete b.reviewCount;
  return b;
}

module.exports = router;
