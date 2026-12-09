// CONCEPT: Function calling: the tool-use loop
import { llm, MODEL, assertUsable } from '../llm/client.js';
import { coachTools, runTool } from '../llm/coachTools.js';
import { COACH_SYSTEM_PROMPT } from '../prompts/coachPrompt.js';
import { recordUsage } from './usageService.js';

const MAX_ROUNDS = 5; // safety limit so a confused model can't loop forever

export async function askCoach({ message, history }) {
  const messages = [
    { role: 'system', content: COACH_SYSTEM_PROMPT },
    ...history,
    { role: 'user', content: message },
  ];
  const usageTotal = { prompt_tokens: 0, completion_tokens: 0 }; // summed across all rounds

  try {
    for (let round = 1; round <= MAX_ROUNDS; round++) {
      const completion = await llm.chat.completions.create({
        model: MODEL,
        messages,
        tools: coachTools,
        tool_choice: 'auto', // the model decides whether it needs a tool
        reasoning_effort: 'low',
        max_completion_tokens: 2000,
      });
      usageTotal.prompt_tokens += completion.usage?.prompt_tokens || 0;
      usageTotal.completion_tokens += completion.usage?.completion_tokens || 0;

      const choice = completion.choices[0];
      assertUsable(choice);
      const reply = choice.message;

      // Finished: the model answered instead of asking for a tool.
      if (choice.finish_reason !== 'tool_calls' || !reply.tool_calls?.length) {
        return { reply: (reply.content || '').trim() };
      }

      // Keep the assistant turn (with its tool_calls) in the conversation.
      messages.push({ role: 'assistant', content: reply.content || '', tool_calls: reply.tool_calls });

      // Run EVERY requested tool; each result goes back as a "tool" message,
      // matched to its request by tool_call_id.
      for (const call of reply.tool_calls) {
        let content;
        try {
          content = JSON.stringify(runTool(call.function.name, call.function.arguments));
        } catch (err) {
          content = JSON.stringify({ error: `Tool failed: ${err.message}` });
        }
        messages.push({ role: 'tool', tool_call_id: call.id, content });
      }
    }

    return { reply: "I couldn't finish that. Try asking a simpler question." };
  } finally {
    // Record usage once, whether we returned normally or threw.
    if (usageTotal.prompt_tokens || usageTotal.completion_tokens) {
      await recordUsage('coach', usageTotal);
    }
  }
}
