# Concepts: QuizForge (Viva 3 of 3)

Concepts to claim in the Project Assessor viva for this repo: 10 (maximum is 10 per viva).
Points and the required/optional split are from the official Project Score concept list.

## Required (mandatory)

| Concept | Category | Points | Where it lives |
|---|---|---|---|
| LLM API integration | AI App Eng | 0.2 | `src/llm/client.js` (Groq API) |
| Prompt engineering | AI App Eng | 0.2 | `src/prompts/quizPrompt.js` |
| Structured outputs | AI App Eng | 0.2 | `src/services/quizService.js`, `src/schemas/quizSchema.js` |

**Required total: 0.6**

## Optional

| Concept | Category | Points | Where it lives |
|---|---|---|---|
| Streaming responses | AI App Eng | 0.3 | `src/services/explainService.js`, `public/quiz.js` |
| Function calling / tool use | AI App Eng | 0.3 | `src/services/coachService.js`, `src/llm/coachTools.js` |
| Prompt injection awareness & defenses | AI App Eng | 0.3 | `src/utils/sanitizeNotes.js`, `src/prompts/quizPrompt.js` |
| Token & cost monitoring | AI App Eng | 0.3 | `src/services/usageService.js`, `src/middleware/budgetGuard.js`, `public/usage.html` |
| Request body validation | Backend & System Design | 0.2 | `src/middleware/validateBody.js`, `src/schemas/requestSchemas.js` |
| Rate limiting | Auth & Security | 0.2 | `src/middleware/rateLimiter.js` |
| Responsive layout & styling competence | Frontend | 0.2 | `public/style.css` (mobile-first, breakpoints at 600px and 960px) |

**Optional total: 1.8**

## Total points

**0.6 required + 1.8 optional = 2.4**
