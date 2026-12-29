import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getReports } from '../services/reportService.js';
import { getTodayDateString } from '../utils/dates.js';

export function createReportsRouter({ pool, getToday = getTodayDateString }) {
  const router = Router();

  router.use(requireAuth);

  router.get('/', async (req, res, next) => {
    try {
      const report = await getReports(
        pool,
        req.user.id,
        req.query.date,
        getToday()
      );
      res.json(report);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
