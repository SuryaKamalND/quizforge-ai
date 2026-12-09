// CONCEPT: Rate limiting
import { rateLimit } from 'express-rate-limit';

// Each AI call costs money, so one client may make at most 10 AI requests per minute.
export const aiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8', // sends RateLimit headers so clients know when to retry
  legacyHeaders: false,
  handler: (req, res) => res.status(429).json({ error: 'Too many AI requests. Wait a minute and try again.' }),
});
