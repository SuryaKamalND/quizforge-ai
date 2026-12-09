import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const LLM_PROVIDER = (process.env.LLM_PROVIDER || 'groq').toLowerCase();
const KEY_NAMES = { groq: 'GROQ_API_KEY', openrouter: 'OPENROUTER_API_KEY' };

if (!KEY_NAMES[LLM_PROVIDER]) {
  throw new Error(`LLM_PROVIDER must be "groq" or "openrouter" (got "${LLM_PROVIDER}")`);
}
if (!process.env[KEY_NAMES[LLM_PROVIDER]]) {
  // Fail fast: the app is useless without a key, so refuse to start with a clear message.
  throw new Error(`Missing ${KEY_NAMES[LLM_PROVIDER]}. Copy .env.example to .env and add your API key.`);
}

export const env = {
  PORT: Number(process.env.PORT || 3000),
  LLM_PROVIDER,
  // Cheapest Groq model that supports JSON-schema output, tool calling and streaming.
  // OpenRouter uses the same model id.
  LLM_MODEL: process.env.LLM_MODEL || 'openai/gpt-oss-20b',
  // USD per 1 million tokens (Groq price for gpt-oss-20b; check groq.com/pricing)
  PRICE_INPUT_PER_MTOK: Number(process.env.PRICE_INPUT_PER_MTOK || 0.075),
  PRICE_OUTPUT_PER_MTOK: Number(process.env.PRICE_OUTPUT_PER_MTOK || 0.3),
  DAILY_BUDGET_USD: Number(process.env.DAILY_BUDGET_USD || 0.1),
  MAX_NOTES_CHARS: Number(process.env.MAX_NOTES_CHARS || 15000),
};
