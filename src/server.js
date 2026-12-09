import { env } from './config/env.js'; // first import: fails fast if the API key is missing
import app from './app.js';

app.listen(env.PORT, () => {
  console.log(`QuizForge running on http://localhost:${env.PORT} (provider: ${env.LLM_PROVIDER}, model: ${env.LLM_MODEL})`);
});
