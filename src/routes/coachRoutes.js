import { Router } from 'express';
import { validateBody } from '../middleware/validateBody.js';
import { budgetGuard } from '../middleware/budgetGuard.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';
import { CoachBody } from '../schemas/requestSchemas.js';
import { askCoach } from '../services/coachService.js';

const router = Router();

router.post('/', aiRateLimiter, budgetGuard, validateBody(CoachBody), async (req, res) => {
  res.json(await askCoach(req.body));
});

export default router;
