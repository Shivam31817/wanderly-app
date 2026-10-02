const router = require('express').Router();
const User = require('../models/User');
const { protect, signToken } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/error');

const publicUser = (u) => ({ _id: u._id, name: u.name, email: u.email, role: u.role, interests: u.interests, favorites: u.favorites });

router.post('/register', asyncHandler(async (req, res) => {
  const { name, email, password, interests } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
  if (await User.findOne({ email: email.toLowerCase() })) return res.status(400).json({ message: 'An account with this email already exists' });
  const list = Array.isArray(interests) ? interests : String(interests || '').split(',');
  const user = await User.create({ name, email, password, interests: list.map((s) => s.trim()).filter(Boolean) });
  res.status(201).json({ token: signToken(user._id), user: publicUser(user) });
}));

router.post('/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: (email || '').toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password || ''))) return res.status(401).json({ message: 'Incorrect email or password' });
  res.json({ token: signToken(user._id), user: publicUser(user) });
}));

router.get('/me', protect, (req, res) => res.json({ user: publicUser(req.user) }));

router.put('/me', protect, asyncHandler(async (req, res) => {
  const { name, interests } = req.body;
  if (name) req.user.name = name;
  if (interests !== undefined) {
    const list = Array.isArray(interests) ? interests : String(interests).split(',');
    req.user.interests = list.map((s) => s.trim().toLowerCase()).filter(Boolean);
  }
  await req.user.save();
  res.json({ user: publicUser(req.user) });
}));

router.post('/favorites/:id', protect, asyncHandler(async (req, res) => {
  const id = req.params.id;
  const has = req.user.favorites.some((f) => String(f) === id);
  req.user.favorites = has ? req.user.favorites.filter((f) => String(f) !== id) : [...req.user.favorites, id];
  await req.user.save();
  res.json({ user: publicUser(req.user), saved: !has });
}));

module.exports = router;
