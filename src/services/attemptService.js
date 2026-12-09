import { nanoid } from 'nanoid';
import { db } from '../db/index.js';
import { AppError } from '../utils/AppError.js';
import { findQuizOr404 } from './quizService.js';

export async function submitAttempt(quizId, answers) {
  const quiz = findQuizOr404(quizId);
  const { questions } = quiz;
  if (answers.length !== questions.length) {
    throw new AppError(400, `Expected ${questions.length} answers, got ${answers.length}`);
  }

  const results = questions.map((q, i) => ({
    correct: answers[i] === q.answerIndex,
    yourAnswer: answers[i],
    answerIndex: q.answerIndex,
    explanation: q.explanation,
    topic: q.topic,
  }));
  const score = results.filter((r) => r.correct).length;

  db.data.attempts.push({
    id: nanoid(10),
    quizId,
    quizTitle: quiz.title,
    answers,
    score,
    total: questions.length,
    topics: questions.map((q, i) => ({ topic: q.topic.toLowerCase(), correct: results[i].correct })),
    createdAt: new Date().toISOString(),
  });
  await db.write();

  return { score, total: questions.length, results };
}

// Used by the coach tool get_quiz_history
export function listRecentAttempts(limit) {
  return [...db.data.attempts]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit)
    .map(({ quizTitle, score, total, createdAt }) => ({ quizTitle, score, total, date: createdAt.slice(0, 10) }));
}

// Used by the coach tool get_topic_stats: weakest topics first
export function getTopicStats() {
  const stats = {};
  for (const attempt of db.data.attempts) {
    for (const { topic, correct } of attempt.topics) {
      stats[topic] ??= { topic, asked: 0, wrong: 0 };
      stats[topic].asked++;
      if (!correct) stats[topic].wrong++;
    }
  }
  return Object.values(stats)
    .map((s) => ({ ...s, wrongRate: Number((s.wrong / s.asked).toFixed(2)) }))
    .sort((a, b) => b.wrongRate - a.wrongRate || b.asked - a.asked);
}
