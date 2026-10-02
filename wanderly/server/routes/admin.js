const router = require('express').Router();
const User = require('../models/User');
const Booking = require('../models/Booking');
const Destination = require('../models/Destination');
const Review = require('../models/Review');
const { protect, adminOnly } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/error');

router.use(protect, adminOnly);

router.get('/stats', asyncHandler(async (req, res) => {
  const [users, destinations, bookings, reviews] = await Promise.all([User.countDocuments(), Destination.countDocuments(), Booking.countDocuments(), Review.countDocuments()]);

  const [rev] = await Booking.aggregate([{ $match: { status: 'confirmed' } }, { $group: { _id: null, total: { $sum: '$totalPrice' } } }]);

  const byCategory = await Booking.aggregate([
    { $match: { status: 'confirmed' } },
    { $lookup: { from: 'destinations', localField: 'destination', foreignField: '_id', as: 'd' } },
    { $unwind: '$d' },
    { $group: { _id: '$d.category', bookings: { $sum: 1 }, revenue: { $sum: '$totalPrice' } } },
    { $sort: { revenue: -1 } },
  ]);

  const topDestinations = await Booking.aggregate([
    { $match: { status: 'confirmed' } },
    { $group: { _id: '$destination', bookings: { $sum: 1 } } },
    { $sort: { bookings: -1 } },
    { $limit: 5 },
    { $lookup: { from: 'destinations', localField: '_id', foreignField: '_id', as: 'd' } },
    { $unwind: '$d' },
    { $project: { _id: 0, name: '$d.name', bookings: 1 } },
  ]);

  const sentimentAgg = await Review.aggregate([{ $group: { _id: '$sentiment.label', count: { $sum: 1 } } }]);
  const sentiment = { positive: 0, neutral: 0, negative: 0 };
  sentimentAgg.forEach((s) => { if (s._id) sentiment[s._id] = s.count; });

  res.json({ users, destinations, bookings, reviews, revenue: rev?.total || 0, byCategory, topDestinations, sentiment });
}));

router.get('/bookings', asyncHandler(async (req, res) => {
  res.json(await Booking.find().populate('user', 'name email').populate('destination', 'name').sort({ createdAt: -1 }).limit(50));
}));

router.get('/users', asyncHandler(async (req, res) => {
  res.json(await User.find().select('-favorites').sort({ createdAt: -1 }).limit(100));
}));

module.exports = router;
