import { Router } from 'express';
import { todaySummary } from '../services/usageService.js';

const router = Router();

router.get('/', (req, res) => {
  res.json(todaySummary());
});

export default router;
