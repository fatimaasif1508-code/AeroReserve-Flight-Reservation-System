import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models.js';
import { signToken, genCode } from '../utils.js';
import { authRequired, publicUser } from '../middleware.js';

const router = Router();

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone } = req.body || {};
    if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password are required' });
    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(409).json({ error: 'An account with this email already exists' });
    const verifyCode = genCode();
    const user = await User.create({
      name, email: email.toLowerCase(), phone,
      passwordHash: bcrypt.hashSync(password, 10),
      verifyCode, verified: false,
    });
    // Email verification is simulated: the code is returned so the demo can show it.
    res.json({ token: signToken(user), user: publicUser(user), verificationCode: verifyCode, message: 'Verification code sent to your email (simulated)' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  const user = await User.findOne({ email: (email || '').toLowerCase() });
  if (!user || !bcrypt.compareSync(password || '', user.passwordHash))
    return res.status(401).json({ error: 'Invalid email or password' });
  user.lastLoginAt = new Date();
  await user.save();
  res.json({ token: signToken(user), user: publicUser(user) });
});

// Simulated Google login: signs in / creates a Google-flavoured demo account
router.post('/google', async (req, res) => {
  const { email, name } = req.body || {};
  if (!email) return res.status(400).json({ error: 'Email required' });
  let user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    user = await User.create({
      name: name || email.split('@')[0],
      email: email.toLowerCase(),
      passwordHash: bcrypt.hashSync(genCode() + genCode(), 10),
      verified: true,
    });
  }
  res.json({ token: signToken(user), user: publicUser(user) });
});

router.post('/verify', authRequired, async (req, res) => {
  const { code } = req.body || {};
  if (req.user.verified) return res.json({ user: publicUser(req.user) });
  if (code !== req.user.verifyCode) return res.status(400).json({ error: 'Invalid verification code' });
  req.user.verified = true;
  req.user.verifyCode = undefined;
  await req.user.save();
  res.json({ user: publicUser(req.user) });
});

router.post('/resend-verification', authRequired, async (req, res) => {
  req.user.verifyCode = genCode();
  await req.user.save();
  res.json({ verificationCode: req.user.verifyCode, message: 'New code sent (simulated)' });
});

router.post('/forgot', async (req, res) => {
  const { email } = req.body || {};
  const user = await User.findOne({ email: (email || '').toLowerCase() });
  if (!user) return res.status(404).json({ error: 'No account found with this email' });
  user.resetCode = genCode();
  await user.save();
  res.json({ resetCode: user.resetCode, message: 'Password reset code sent to your email (simulated)' });
});

router.post('/reset', async (req, res) => {
  const { email, code, password } = req.body || {};
  const user = await User.findOne({ email: (email || '').toLowerCase() });
  if (!user || user.resetCode !== code) return res.status(400).json({ error: 'Invalid reset code' });
  if (!password || password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
  user.passwordHash = bcrypt.hashSync(password, 10);
  user.resetCode = undefined;
  await user.save();
  res.json({ token: signToken(user), user: publicUser(user) });
});

router.get('/me', authRequired, (req, res) => res.json({ user: publicUser(req.user) }));

router.put('/me', authRequired, async (req, res) => {
  const { name, phone, savedPassengers, favoriteDestinations, password } = req.body || {};
  if (name) req.user.name = name;
  if (phone !== undefined) req.user.phone = phone;
  if (Array.isArray(savedPassengers)) req.user.savedPassengers = savedPassengers;
  if (Array.isArray(favoriteDestinations)) req.user.favoriteDestinations = favoriteDestinations;
  if (password) {
    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
    req.user.passwordHash = bcrypt.hashSync(password, 10);
  }
  await req.user.save();
  res.json({ user: publicUser(req.user) });
});

export default router;
