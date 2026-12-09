// CONCEPT: Token & cost monitoring: hard daily spending limit
import { todaySummary } from '../services/usageService.js';
import { AppError } from '../utils/AppError.js';

// Runs before every route that calls the LLM.
export function budgetGuard(req, res, next) {
  const { spentUsd, budgetUsd } = todaySummary();
  if (spentUsd >= budgetUsd) {
    return next(new AppError(429, `Daily AI budget of $${budgetUsd} reached. Try again tomorrow.`));
  }
  next();
}
