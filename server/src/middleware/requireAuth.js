import { COOKIE_NAME, readCookie, verifyToken } from '../auth.js';

export function requireAuth(req, res, next) {
  const token = readCookie(req, COOKIE_NAME);
  const session = token ? verifyToken(token) : null;

  if (!session) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  req.user = { id: session.sub };
  next();
}
