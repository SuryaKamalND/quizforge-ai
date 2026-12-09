import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import quizRoutes from './routes/quizRoutes.js';
import coachRoutes from './routes/coachRoutes.js';
import usageRoutes from './routes/usageRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();

app.use(express.json({ limit: '64kb' })); // notes are capped at 15k chars anyway
app.use(express.static(path.join(__dirname, '../public'))); // the HTML/JS frontend

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/quizzes', quizRoutes);
app.use('/api/coach', coachRoutes);
app.use('/api/usage', usageRoutes);

app.use('/api', (req, res) => res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` }));
app.use(errorHandler); // must be last

export default app;
