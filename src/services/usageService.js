// CONCEPT: Token & cost monitoring
import { nanoid } from 'nanoid';
import { db } from '../db/index.js';
import { env } from '../config/env.js';
import { MODEL, PROVIDER } from '../llm/client.js';

// Every Chat Completions response has a `usage` object:
//   { prompt_tokens, completion_tokens, total_tokens }
// (gpt-oss "reasoning" tokens are billed as output and are included in completion_tokens.)
export async function recordUsage(feature, usage = {}) {
  const inputTokens = usage.prompt_tokens || 0;
  const outputTokens = usage.completion_tokens || 0;
  const costUsd =
    (inputTokens / 1_000_000) * env.PRICE_INPUT_PER_MTOK +
    (outputTokens / 1_000_000) * env.PRICE_OUTPUT_PER_MTOK;

  db.data.usage.push({
    id: nanoid(),
    feature,
    provider: PROVIDER,
    model: MODEL,
    inputTokens,
    outputTokens,
    costUsd: Number(costUsd.toFixed(6)),
    createdAt: new Date().toISOString(),
  });
  await db.write();
  console.log(`[usage] ${feature}: in=${inputTokens} out=${outputTokens} $${costUsd.toFixed(6)}`);
}

export function todaySummary() {
  const today = new Date().toISOString().slice(0, 10); // UTC date
  const rows = db.data.usage.filter((u) => u.createdAt.startsWith(today));

  const byFeature = {};
  for (const u of rows) {
    byFeature[u.feature] ??= { calls: 0, inputTokens: 0, outputTokens: 0, costUsd: 0 };
    const f = byFeature[u.feature];
    f.calls++;
    f.inputTokens += u.inputTokens;
    f.outputTokens += u.outputTokens;
    f.costUsd = Number((f.costUsd + u.costUsd).toFixed(6));
  }

  const spent = Number(rows.reduce((s, u) => s + u.costUsd, 0).toFixed(6));
  return {
    date: today,
    provider: PROVIDER,
    model: MODEL,
    byFeature,
    spentUsd: spent,
    budgetUsd: env.DAILY_BUDGET_USD,
    remainingUsd: Math.max(0, Number((env.DAILY_BUDGET_USD - spent).toFixed(6))),
  };
}
