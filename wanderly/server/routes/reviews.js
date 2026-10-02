const router = require('express').Router();
const Review = require('../models/Review');
const Destination = require('../models/Destination');
const { protect } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/error');
const { analyze } = require('../utils/sentiment');

async function refreshRating(destId) {
  const [agg] = await Review.aggregate([
    { $match: { destination: destId } },
    { $group: { _id: '$destination', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Destination.findByIdAndUpdate(destId, { rating: agg ? Number(agg.avg.toFixed(1)) : 0, reviewCount: agg ? agg.count : 0 });
}

// One review per user per destination (posting again updates it)
router.post('/:destinationId', protect, asyncHandler(async (req, res) => {
  const { rating, comment } = req.body;
  const dest = await Destination.findById(req.params.destinationId);
  if (!dest) return res.status(404).json({ message: 'Destination not found' });
  const sentiment = analyze(comment);
  const review = await Review.findOneAndUpdate(
    { user: req.user._id, destination: dest._id },
    { rating: Number(rating), comment, sentiment },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  await refreshRating(dest._id);
  res.status(201).json(await review.populate('user', 'name'));
}));

router.delete('/:id', protect, asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) return res.status(404).json({ message: 'Review not found' });
  if (String(review.user) !== String(req.user._id) && req.user.role !== 'admin') return res.status(403).json({ message: 'Not allowed' });
  await review.deleteOne();
  await refreshRating(review.destination);
  res.json({ message: 'Deleted' });
}));

module.exports = router;
