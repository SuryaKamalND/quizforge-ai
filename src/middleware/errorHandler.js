import { OpenAI } from '../llm/client.js';
import { AppError } from '../utils/AppError.js';

// Centralized error handler. Most specific error classes first:
// RateLimitError, AuthenticationError and APIConnectionError are all subclasses of APIError.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    // Streaming already started (SSE); we can't send a JSON error any more.
    return res.end();
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body is too large' });
  }
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message, details: err.details });
  }
  if (err instanceof OpenAI.RateLimitError) {
    return res.status(429).json({ error: 'AI is busy, try again in a minute' });
  }
  if (err instanceof OpenAI.APIConnectionError) {
    return res.status(502).json({ error: "Can't reach the AI service" });
  }
  if (err instanceof OpenAI.AuthenticationError) {
    console.error('LLM auth failed: check the API key for LLM_PROVIDER');
    return res.status(502).json({ error: 'AI service error (server misconfigured)' });
  }
  if (err instanceof OpenAI.APIError) {
    console.error(`LLM API error ${err.status}: ${err.message}`);
    return res.status(502).json({ error: 'AI service error' });
  }

  console.error(err);
  return res.status(500).json({ error: 'Something went wrong' });
}
