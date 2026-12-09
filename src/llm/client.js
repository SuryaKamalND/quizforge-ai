// CONCEPT: LLM API integration
//
// QuizForge talks to Groq (default) or OpenRouter. Both expose the same
// "OpenAI-compatible" Chat Completions API:
//   POST {baseURL}/chat/completions
//   Header: Authorization: Bearer <API key>
//   Body:   { model, messages, ...options }
// so one SDK (the official `openai` npm package) works for both: only the
// baseURL and the API key change.
import OpenAI from 'openai';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export const PROVIDERS = {
  groq: {
    baseURL: 'https://api.groq.com/openai/v1',
    apiKey: () => process.env.GROQ_API_KEY,
  },
  openrouter: {
    baseURL: 'https://openrouter.ai/api/v1',
    apiKey: () => process.env.OPENROUTER_API_KEY,
  },
};

const provider = PROVIDERS[env.LLM_PROVIDER];

// One shared client for the whole app. The key stays on the server:
// the browser only ever talks to OUR backend.
export const llm = new OpenAI({
  baseURL: provider.baseURL,
  apiKey: provider.apiKey(),
  maxRetries: 2,   // the SDK retries 429, 5xx and connection errors with backoff
  timeout: 60_000, // ms
});

export const MODEL = env.LLM_MODEL;
export const PROVIDER = env.LLM_PROVIDER;

// Check WHY the model stopped before using its output.
// finish_reason: "stop" = finished normally, "length" = hit the token limit,
// "tool_calls" = wants a tool, "content_filter" = blocked by a safety filter.
export function assertUsable(choice) {
  if (!choice) throw new AppError(502, 'The AI returned an empty response');
  if (choice.finish_reason === 'content_filter' || choice.message?.refusal) {
    throw new AppError(422, 'The AI declined this request. Try different notes.');
  }
  if (choice.finish_reason === 'length') {
    throw new AppError(422, 'The AI response was cut off. Try fewer questions or shorter notes.');
  }
}

export { OpenAI };
