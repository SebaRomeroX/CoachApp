import { Router } from 'express';
import {
  COOKIE_NAME,
  clearCookieOptions,
  cookieOptions,
  signToken,
  verifyPassword,
} from '../auth.js';
import { HttpError } from '../lib/http-error.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { User } from '../models/User.js';

const router = Router();

const attempts = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;

function isThrottled(ip) {
  const entry = attempts.get(ip);
  return Boolean(entry && entry.resetAt > Date.now() && entry.count >= MAX_ATTEMPTS);
}

function recordFailure(ip) {
  const now = Date.now();
  const entry = attempts.get(ip);

  if (!entry || entry.resetAt < now) {
    attempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

router.post('/login', async (req, res) => {
  const ip = req.ip ?? 'unknown';
  if (isThrottled(ip)) throw new HttpError(429, 'Too many attempts, try again later');

  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    throw new HttpError(400, 'email and password are required');
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    recordFailure(ip);
    throw new HttpError(401, 'Invalid email or password');
  }

  attempts.delete(ip);
  res.cookie(COOKIE_NAME, signToken(user._id.toString()), cookieOptions());
  res.json({ email: user.email });
});

router.post('/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME, clearCookieOptions());
  res.status(204).end();
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.user.id).select('email');
  if (!user) throw new HttpError(401, 'Not authenticated');
  res.json({ email: user.email });
});

export default router;
