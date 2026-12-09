// CONCEPT: Function calling / tool use (definitions + handlers)
import { listRecentAttempts, getTopicStats } from '../services/attemptService.js';

// What the model is ALLOWED to ask for, sent in the request's `tools` array.
// The model never runs code itself: it replies with tool_calls (name + JSON arguments),
// and our code decides what happens. Both tools are read-only, so even a manipulated
// request can't change any data.
export const coachTools = [
  {
    type: 'function',
    function: {
      name: 'get_quiz_history',
      description:
        "List the student's most recent quiz attempts with quiz title, score, total and date. Use this when the student asks about their progress or past quizzes.",
      parameters: {
        type: 'object',
        properties: {
          limit: { type: 'integer', description: 'How many recent attempts to return (1-20)' },
        },
        required: ['limit'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_topic_stats',
      description:
        'Get per-topic statistics across all attempts: questions asked, answered wrong, and wrong rate, sorted weakest first. Use this when the student asks what to revise or where they are weak.',
      parameters: { type: 'object', properties: {}, required: [], additionalProperties: false },
    },
  },
];

// What each tool actually does.
const handlers = {
  get_quiz_history: ({ limit }) => listRecentAttempts(Math.min(Math.max(Number(limit) || 5, 1), 20)),
  get_topic_stats: () => getTopicStats(),
};

// `argsJson` is the arguments STRING from the model, e.g. '{"limit":5}'.
export function runTool(name, argsJson) {
  const handler = handlers[name];
  if (!handler) throw new Error(`Unknown tool ${name}`);
  const args = argsJson ? JSON.parse(argsJson) : {}; // throws on bad JSON -> sent back as a tool error
  console.log(`[coach] tool call: ${name}(${JSON.stringify(args)})`);
  return handler(args);
}
