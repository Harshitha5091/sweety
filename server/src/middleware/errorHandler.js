import { AppError } from '../utils/errors.js';

export function notFoundHandler(req, _res, next) {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    const body = { error: err.message };
    if (err.details) {
      body.details = err.details;
    }
    return res.status(err.statusCode).json(body);
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }

  // PostgreSQL unique violation fallback
  if (err?.code === '23505') {
    return res.status(409).json({
      error: 'A record with these details already exists.',
    });
  }

  console.error('Unhandled server error:', err);
  return res.status(500).json({ error: 'Something went wrong on the server.' });
}
