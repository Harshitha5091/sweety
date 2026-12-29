import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  createReading,
  deleteReading,
  getReadingById,
  listReadings,
  updateReading,
} from '../services/readingService.js';
import { getTodayDateString } from '../utils/dates.js';

export function createReadingsRouter({ pool, getToday = getTodayDateString }) {
  const router = Router();

  router.use(requireAuth);

  router.get('/', async (req, res, next) => {
    try {
      const data = await listReadings(pool, req.user.id, req.query);
      res.json(data);
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      const reading = await getReadingById(pool, req.user.id, req.params.id);
      res.json({ reading });
    } catch (err) {
      next(err);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const reading = await createReading(
        pool,
        req.user.id,
        req.body || {},
        getToday()
      );
      res.status(201).json({ reading });
    } catch (err) {
      next(err);
    }
  });

  router.put('/:id', async (req, res, next) => {
    try {
      const reading = await updateReading(
        pool,
        req.user.id,
        req.params.id,
        req.body || {},
        getToday()
      );
      res.json({ reading });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', async (req, res, next) => {
    try {
      const deleted = await deleteReading(pool, req.user.id, req.params.id);
      res.json({ message: 'Reading deleted.', id: deleted.id });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
