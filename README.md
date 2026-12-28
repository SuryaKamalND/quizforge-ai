# QuizForge: AI Quiz Maker for Exam Revision

Paste your class notes and get a multiple-choice quiz written only from them. Take the quiz, get your score, stream a step-by-step explanation for any question, and ask a Study Coach that looks at your real results before giving advice. A usage page shows tokens and cost for every AI feature, with a hard daily budget.

**Stack:** Node.js 20 · Express 5 · Groq API (OpenAI-compatible, model `openai/gpt-oss-20b`, via the `openai` npm SDK; OpenRouter as backup) · Zod · lowdb (JSON file) · plain HTML/CSS/JS frontend

Docs: [PRD.md](PRD.md) · [HLD.md](HLD.md) · [LLD.md](LLD.md)

---

## Run it

```bash
cp .env.example .env     # then put your Groq API key in GROQ_API_KEY
npm install
npm run dev              # http://localhost:3000
```

Get a free key from the [Groq console](https://console.groq.com/keys). If `GROQ_API_KEY` is already set in your system environment, you can skip it in `.env`. To use OpenRouter instead, set `LLM_PROVIDER=openrouter` and `OPENROUTER_API_KEY`. The key is only read by the server; the browser never sees it. `data/db.json` is created on first run (git-ignored).

## AI API used

All three AI features call **one endpoint**: `POST https://api.groq.com/openai/v1/chat/completions` with `Authorization: Bearer $GROQ_API_KEY`.

| Feature | Extra request fields | What comes back | Used for |
|---|---|---|---|
| Generate quiz | `response_format: json_schema` (strict) | JSON string of the quiz in `message.content` | Parsed, validated, saved |
| Explain more | `stream: true` | Chunks with `delta.content` | Forwarded live to the browser (SSE) |
| Study Coach | `tools` (2 read-only functions) | `tool_calls` or final text | Tools run on your attempts, then the final advice |

Measured cost: about $0.0004 per 5-question quiz. Full request/response examples are in [LLD.md](LLD.md) sections 4–9.

## Pages

| Page | What it does |
|---|---|
| `/` | Paste notes, pick difficulty (easy / medium / hard) and 5–15 questions, generate |
| `/quiz.html?id=…` | Take the quiz, see score and explanations, "Explain more" streams a longer explanation |
| `/coach.html` | Chat with the Study Coach (uses tools to read your quiz history and weak topics) |
| `/usage.html` | Today's calls, input/output tokens and cost per feature, budget bar |

## API

| Method | Path | Notes |
|---|---|---|
| POST | `/api/quizzes` | `{ notes, difficulty, count }` → 201 `{ id, title, questionCount }` · 400 · 422 · 429 · 502 |
| GET | `/api/quizzes` | List, newest first |
| GET | `/api/quizzes/:id` | Questions and options only (no answers) |
| POST | `/api/quizzes/:id/attempts` | `{ answers: [0-3, …] }` → score + results |
| GET | `/api/quizzes/:id/questions/:index/explain` | Server-Sent Events stream |
| POST | `/api/coach` | `{ message, history }` → `{ reply }` |
| GET | `/api/usage` | Today's tokens and cost per feature |
| GET | `/api/health` | `{ status: "ok" }` |

AI routes are rate-limited (10 requests / minute) and blocked with 429 once `DAILY_BUDGET_USD` (default $0.10) is spent.

## Where each concept lives

Each file below has a `// CONCEPT:` comment at the top.

| Concept | File |
|---|---|
| LLM API integration | `src/llm/client.js`, `src/middleware/errorHandler.js` |
| Prompt engineering | `src/prompts/quizPrompt.js` |
| Structured outputs | `src/services/quizService.js`, `src/schemas/quizSchema.js` |
| Streaming responses | `src/services/explainService.js`, `public/quiz.js` |
| Function calling / tool use | `src/llm/coachTools.js`, `src/services/coachService.js` |
| Prompt injection defenses | `src/utils/sanitizeNotes.js`, `src/prompts/quizPrompt.js` |
| Token & cost monitoring | `src/services/usageService.js`, `src/middleware/budgetGuard.js`, `public/usage.html` |
| Request body validation | `src/schemas/requestSchemas.js`, `src/middleware/validateBody.js` |
| Rate limiting | `src/middleware/rateLimiter.js` |
| Responsive layout & styling | `public/style.css` |
