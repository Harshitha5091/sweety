import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  getCurrentUser,
  loginUser,
  registerUser,
} from '../services/authService.js';

export function createAuthRouter({ pool }) {
  const router = Router();

  router.post('/register', async (req, res, next) => {
    try {
      const result = await registerUser(pool, req.body || {});
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/login', async (req, res, next) => {
    try {
      const result = await loginUser(pool, req.body || {});
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/me', requireAuth, async (req, res, next) => {
    try {
      const user = await getCurrentUser(pool, req.user.id);
      res.json({ user });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
