// CONCEPT: Structured outputs
import { nanoid } from 'nanoid';
import { llm, MODEL, assertUsable } from '../llm/client.js';
import { QuizSchema, QUIZ_JSON_SCHEMA } from '../schemas/quizSchema.js';
import { QUIZ_SYSTEM_PROMPT, PROMPT_VERSION, buildQuizUserMessage } from '../prompts/quizPrompt.js';
import { sanitizeNotes } from '../utils/sanitizeNotes.js';
import { recordUsage } from './usageService.js';
import { db } from '../db/index.js';
import { AppError } from '../utils/AppError.js';

export async function generateQuiz({ notes, difficulty, count }) {
  const clean = sanitizeNotes(notes); // injection defense layer 2
  let messages = [
    { role: 'system', content: QUIZ_SYSTEM_PROMPT },
    { role: 'user', content: buildQuizUserMessage(clean, { difficulty, count }) },
  ];

  for (let attempt = 1; attempt <= 2; attempt++) {
    // POST /chat/completions with response_format = our JSON schema.
    // strict: true makes the provider constrain the output so it ALWAYS matches the schema.
    const completion = await llm.chat.completions.create({
      model: MODEL,
      messages,
      response_format: {
        type: 'json_schema',
        json_schema: { name: 'quiz', strict: true, schema: QUIZ_JSON_SCHEMA },
      },
      reasoning_effort: 'medium', // gpt-oss "thinks" first; medium is a good quality/cost balance
      max_completion_tokens: 8000,
    });
    await recordUsage('quiz', completion.usage); // count tokens even for attempts we throw away

    const choice = completion.choices[0];
    assertUsable(choice);

    // The reply is a JSON string in message.content -> parse it, then validate with Zod.
    const quiz = parseQuiz(choice.message.content);
    const problems = quiz ? checkQuizRules(quiz, count) : ['the output was not valid JSON for the quiz schema'];
    if (problems.length === 0) return saveQuiz(quiz, { difficulty, clean });

    console.warn(`quiz attempt ${attempt} rejected: ${problems.join('; ')}`);

    // One retry: show the model its answer and exactly what was wrong with it.
    messages = [
      ...messages,
      { role: 'assistant', content: choice.message.content || '{}' },
      { role: 'user', content: `Fix these problems and return the full quiz again: ${problems.join('; ')}` },
    ];
  }

  throw new AppError(422, "Couldn't build a valid quiz from these notes. Try adding more detail.");
}

function parseQuiz(content) {
  try {
    const result = QuizSchema.safeParse(JSON.parse(content));
    return result.success ? result.data : null;
  } catch {
    return null; // not JSON at all
  }
}

// The schema guarantees the SHAPE. These are the rules it can't express.
export function checkQuizRules(quiz, count) {
  const problems = [];
  if (quiz.questions.length !== count) {
    problems.push(`expected ${count} questions, got ${quiz.questions.length}`);
  }
  quiz.questions.forEach((q, i) => {
    if (q.options.length !== 4) problems.push(`question ${i + 1} must have exactly 4 options`);
    if (new Set(q.options).size !== q.options.length) problems.push(`question ${i + 1} has duplicate options`);
    if (!Number.isInteger(q.answerIndex) || q.answerIndex < 0 || q.answerIndex > 3) {
      problems.push(`question ${i + 1} answerIndex must be 0, 1, 2 or 3`);
    }
  });
  return problems;
}

async function saveQuiz(quiz, { difficulty, clean }) {
  const record = {
    id: nanoid(10),
    title: quiz.title,
    difficulty,
    promptVersion: PROMPT_VERSION,
    model: MODEL,
    sourcePreview: clean.slice(0, 120),
    questions: quiz.questions,
    createdAt: new Date().toISOString(),
  };
  db.data.quizzes.push(record);
  await db.write();
  return { id: record.id, title: record.title, questionCount: record.questions.length };
}

export function findQuizOr404(id) {
  const quiz = db.data.quizzes.find((q) => q.id === id);
  if (!quiz) throw new AppError(404, 'Quiz not found');
  return quiz;
}

export function listQuizzes() {
  return [...db.data.quizzes]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(({ id, title, difficulty, questions, createdAt }) => ({
      id,
      title,
      difficulty,
      questionCount: questions.length,
      createdAt,
    }));
}

// Public view: NO answerIndex / explanation, so answers can't be read in the Network tab.
export function getPublicQuiz(id) {
  const quiz = findQuizOr404(id);
  return {
    id: quiz.id,
    title: quiz.title,
    difficulty: quiz.difficulty,
    questions: quiz.questions.map(({ question, options, topic }) => ({ question, options, topic })),
  };
}
