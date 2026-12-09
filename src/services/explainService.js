// CONCEPT: Streaming responses
import { llm, MODEL } from '../llm/client.js';
import { EXPLAIN_SYSTEM_PROMPT, buildExplainMessage } from '../prompts/explainPrompt.js';
import { findQuizOr404 } from './quizService.js';
import { recordUsage } from './usageService.js';
import { AppError } from '../utils/AppError.js';

export async function streamExplanation(req, res) {
  // These checks run BEFORE streaming starts, so they can still send a normal 404 JSON.
  const quiz = findQuizOr404(req.params.id);
  const q = quiz.questions[Number(req.params.index)];
  if (!q) throw new AppError(404, 'Question not found');

  // stream: true -> the provider sends the answer as many small chunks (SSE) instead of
  // one JSON body. stream_options.include_usage adds token counts to the LAST chunk.
  const stream = await llm.chat.completions.create({
    model: MODEL,
    messages: [
      { role: 'system', content: EXPLAIN_SYSTEM_PROMPT },
      { role: 'user', content: buildExplainMessage(q) },
    ],
    stream: true,
    stream_options: { include_usage: true },
    reasoning_effort: 'low',
    max_completion_tokens: 2000,
  });

  // Server-Sent Events to OUR browser: one long HTTP response that we keep writing to.
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });
  res.flushHeaders();

  // The student closed the tab: stop generating (and paying for) tokens.
  let finished = false;
  res.on('close', () => {
    if (!finished) {
      console.log('[explain] client disconnected, stream aborted');
      stream.controller.abort();
    }
  });

  let usage = null;
  try {
    for await (const chunk of stream) {
      const text = chunk.choices[0]?.delta?.content; // a few characters of the answer
      if (text) {
        // JSON.stringify escapes newlines, which would otherwise end the SSE event early.
        res.write(`data: ${JSON.stringify({ text })}\n\n`);
      }
      if (chunk.usage) usage = chunk.usage; // only present on the final chunk
    }
    if (usage) await recordUsage('explain', usage);
    res.write('event: done\ndata: {}\n\n');
  } catch (err) {
    if (!res.writableEnded && !res.destroyed) {
      console.error('[explain] failed:', err.message);
      res.write(`event: error\ndata: ${JSON.stringify({ message: 'Explanation failed' })}\n\n`);
    }
  } finally {
    finished = true;
    res.end();
  }
}
