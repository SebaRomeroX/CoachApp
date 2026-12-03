import { HttpError } from '../lib/http-error.js';

export function notFound(req, res) {
  res.status(404).json({ error: 'Not found' });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message });
  }

  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern ?? {})[0];
    const messages = {
      nameKey: 'An exercise with that name already exists.',
      dniKey: 'A trainee with that DNI already exists.',
    };
    return res.status(409).json({ error: messages[field] ?? 'Duplicate value' });
  }

  if (err?.name === 'ValidationError') {
    const first = Object.values(err.errors ?? {})[0];
    return res.status(400).json({ error: first?.message ?? 'Validation failed' });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid id' });
  }

  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
}
