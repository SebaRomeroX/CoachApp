import { COOKIE_NAME, readCookie, verifyToken } from '../auth.js';

export const COACH = 'coach';
export const TRAINEE = 'trainee';

export function requireAuth(req, res, next) {
  const token = readCookie(req, COOKIE_NAME);
  const session = token ? verifyToken(token) : null;

  if (!session) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  const role = session.role ?? COACH;
  if (role !== COACH && role !== TRAINEE) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  req.user = { id: session.sub, role };
  next();
}

export function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
    if (req.user.role !== role) return res.status(403).json({ error: 'Forbidden' });
    next();
  };
}

export const requireCoach = requireRole(COACH);
export const requireTrainee = requireRole(TRAINEE);
