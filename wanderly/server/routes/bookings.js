const router = require('express').Router();
const Booking = require('../models/Booking');
const Destination = require('../models/Destination');
const { protect } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/error');

router.post('/', protect, asyncHandler(async (req, res) => {
  const { destinationId, startDate, nights, travelers, notes } = req.body;
  const dest = await Destination.findById(destinationId);
  if (!dest) return res.status(404).json({ message: 'Destination not found' });
  const start = new Date(startDate);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  if (isNaN(start) || start < today) return res.status(400).json({ message: 'Choose a start date that is today or later' });

  const n = Number(nights);
  const t = Number(travelers);
  const booking = await Booking.create({
    user: req.user._id,
    destination: dest._id,
    startDate: start,
    nights: n,
    travelers: t,
    totalPrice: dest.pricePerDay * n * t, // always computed on the server
    notes,
  });
  res.status(201).json(await booking.populate('destination', 'name country category image'));
}));

router.get('/mine', protect, asyncHandler(async (req, res) => {
  const list = await Booking.find({ user: req.user._id }).populate('destination', 'name country category image').sort({ startDate: -1 });
  res.json(list);
}));

router.patch('/:id/cancel', protect, asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id });
  if (!booking) return res.status(404).json({ message: 'Booking not found' });
  booking.status = 'cancelled';
  await booking.save();
  res.json(booking);
}));

module.exports = router;
