const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const Destination = require('../models/Destination');
const Booking = require('../models/Booking');
const Itinerary = require('../models/Itinerary');
const recommender = require('../utils/recommender');
const chat = require('../utils/chat');
const { buildItinerary } = require('../utils/planner');
const { llmEnabled } = require('../utils/llm');
const { protect, optionalAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/error');

router.use(rateLimit({ windowMs: 60_000, max: 30, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many AI requests, slow down a little' } }));

router.get('/status', (req, res) => res.json({ llm: llmEnabled(), engine: llmEnabled() ? 'Claude + local ML' : 'Local ML engine' }));

// Generate and save an AI itinerary
router.post('/itinerary', protect, asyncHandler(async (req, res) => {
  const { destinationId, days = 3, travelers = 2, style = 'standard', interests = '' } = req.body;
  const dest = await Destination.findById(destinationId).lean();
  if (!dest) return res.status(404).json({ message: 'Pick a destination first' });
  const params = {
    days: Math.min(Math.max(parseInt(days, 10) || 3, 1), 10),
    travelers: Math.min(Math.max(parseInt(travelers, 10) || 1, 1), 20),
    style: ['budget', 'standard', 'luxury'].includes(style) ? style : 'standard',
    interests: String(interests).slice(0, 300),
  };
  const plan = await buildItinerary(dest, params);
  const saved = await Itinerary.create({ user: req.user._id, destination: dest._id, params, ...plan });
  res.status(201).json(await saved.populate('destination', 'name country category image'));
}));

router.get('/itineraries', protect, asyncHandler(async (req, res) => {
  res.json(await Itinerary.find({ user: req.user._id }).populate('destination', 'name country category image').sort({ createdAt: -1 }));
}));

router.delete('/itineraries/:id', protect, asyncHandler(async (req, res) => {
  await Itinerary.deleteOne({ _id: req.params.id, user: req.user._id });
  res.json({ message: 'Deleted' });
}));

// Personalised destination feed
router.get('/recommendations', optionalAuth, asyncHandler(async (req, res) => {
  if (!req.user) {
    const items = await Destination.find({ featured: true }).sort({ rating: -1 }).limit(6).lean();
    return res.json({ personalised: false, items });
  }
  const booked = await Booking.find({ user: req.user._id, status: 'confirmed' }).distinct('destination');
  const items = await recommender.forUser(req.user, booked, 6);
  res.json({ personalised: Boolean(req.user.interests.length || req.user.favorites.length || booked.length), items });
}));

// Travel assistant chat
router.post('/chat', asyncHandler(async (req, res) => {
  const messages = (req.body.messages || [])
    .filter((m) => ['user', 'assistant'].includes(m.role) && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.slice(0, 1000) }))
    .slice(-10);
  if (!messages.length || messages[messages.length - 1].role !== 'user') return res.status(400).json({ message: 'Send a message to chat' });
  res.json(await chat.reply(messages));
}));

module.exports = router;
