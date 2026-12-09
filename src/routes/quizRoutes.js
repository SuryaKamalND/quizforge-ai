import { Router } from 'express';
import { validateBody } from '../middleware/validateBody.js';
import { budgetGuard } from '../middleware/budgetGuard.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';
import { GenerateQuizBody, AttemptBody } from '../schemas/requestSchemas.js';
import { generateQuiz, listQuizzes, getPublicQuiz } from '../services/quizService.js';
import { submitAttempt } from '../services/attemptService.js';
import { streamExplanation } from '../services/explainService.js';

// Express 5 passes errors thrown in async handlers to the error handler automatically.
const router = Router();

// AI route: rate limit -> budget -> validation -> LLM
router.post('/', aiRateLimiter, budgetGuard, validateBody(GenerateQuizBody), async (req, res) => {
  res.status(201).json(await generateQuiz(req.body));
});

router.get('/', (req, res) => {
  res.json(listQuizzes());
});

router.get('/:id', (req, res) => {
  res.json(getPublicQuiz(req.params.id));
});

router.post('/:id/attempts', validateBody(AttemptBody), async (req, res) => {
  res.json(await submitAttempt(req.params.id, req.body.answers));
});

router.get('/:id/questions/:index/explain', aiRateLimiter, budgetGuard, streamExplanation);

export default router;
