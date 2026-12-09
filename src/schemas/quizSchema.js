// CONCEPT: Structured outputs (the shape the model must return)
import { z } from 'zod';

// Kept deliberately simple: the schema controls the SHAPE of the answer.
// Rules like "exactly 4 options" and "answerIndex 0-3" are checked in code
// (quizService.checkQuizRules), because strict JSON-schema mode doesn't
// support array-size or number-range keywords.
export const QuestionSchema = z.object({
  question: z.string().describe('The question text, answerable only from the notes'),
  options: z.array(z.string()).describe('Exactly 4 answer options'),
  answerIndex: z.number().describe('Index (0, 1, 2 or 3) of the correct option'),
  explanation: z.string().describe('1-2 sentences on why the answer is correct, based on the notes'),
  topic: z.string().describe('Short topic label, 1-3 words, e.g. "normalization"'),
});

export const QuizSchema = z.object({
  title: z.string().describe('Short quiz title based on the notes'),
  questions: z.array(QuestionSchema),
});

// The same schema as plain JSON Schema, in the form strict mode needs:
// every object has additionalProperties: false and lists all its keys as required.
export const QUIZ_JSON_SCHEMA = toStrict(z.toJSONSchema(QuizSchema, { target: 'draft-7' }));

function toStrict(node) {
  if (Array.isArray(node)) return node.map(toStrict);
  if (node === null || typeof node !== 'object') return node;
  const out = {};
  for (const [key, value] of Object.entries(node)) {
    if (key !== '$schema') out[key] = toStrict(value);
  }
  if (out.type === 'object') {
    out.additionalProperties = false;
    out.required = Object.keys(out.properties || {});
  }
  return out;
}
