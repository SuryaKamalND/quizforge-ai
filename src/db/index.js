import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSONFilePreset } from 'lowdb/node';

// Simple JSON-file storage: data/db.json (created automatically, git-ignored).
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(__dirname, '../../data/db.json');

export const db = await JSONFilePreset(file, { quizzes: [], attempts: [], usage: [] });
