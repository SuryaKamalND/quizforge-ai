// CONCEPT: Request body validation (Zod). Limits here are also cost control:
// they cap how much text we ever send to the LLM.
import { z } from 'zod';
import { env } from '../config/env.js';

export const GenerateQuizBody = z.object({
  notes: z
    .string()
    .trim()
    .min(200, 'Paste at least 200 characters of notes')
    .max(env.MAX_NOTES_CHARS, `Notes can be at most ${env.MAX_NOTES_CHARS} characters`),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  count: z.number().int().min(5).max(15).default(10),
});

export const AttemptBody = z.object({
  answers: z.array(z.number().int().min(0).max(3)),
});

export const CoachBody = z.object({
  message: z.string().trim().min(1).max(1000),
  history: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(4000) }))
    .max(20)
    .default([]),
});
