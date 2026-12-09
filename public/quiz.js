const quizId = new URLSearchParams(location.search).get('id');
const errorBox = document.getElementById('error');
const questionsEl = document.getElementById('questions');
const form = document.getElementById('quiz-form');
let quiz = null;

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.toggle('hidden', !message);
}

function el(tag, props = {}, children = []) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

async function loadQuiz() {
  const res = await fetch(`/api/quizzes/${encodeURIComponent(quizId)}`);
  const data = await res.json();
  if (!res.ok) return showError(data.error || 'Could not load quiz');
  quiz = data;

  document.getElementById('title').textContent = quiz.title;
  document.getElementById('meta').textContent = `${quiz.questions.length} questions · ${quiz.difficulty}`;

  quiz.questions.forEach((q, i) => {
    const options = q.options.map((opt, j) =>
      el('label', { className: 'option' }, [
        el('input', { type: 'radio', name: `q${i}`, value: String(j) }),
        el('span', { textContent: opt }),
      ])
    );
    questionsEl.append(
      el('div', { className: 'card question', id: `question-${i}` }, [
        el('div', { className: 'topic', textContent: `#${q.topic}` }),
        el('h3', { textContent: `${i + 1}. ${q.question}` }),
        ...options,
      ])
    );
  });
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const answers = quiz.questions.map((_, i) => {
    const checked = form.querySelector(`input[name="q${i}"]:checked`);
    return checked ? Number(checked.value) : -1;
  });
  const missing = answers.indexOf(-1);
  if (missing !== -1) {
    showError(`Answer question ${missing + 1} before submitting.`);
    document.getElementById(`question-${missing}`).scrollIntoView({ behavior: 'smooth' });
    return;
  }

  showError('');
  const res = await fetch(`/api/quizzes/${encodeURIComponent(quizId)}/attempts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ answers }),
  });
  const data = await res.json();
  if (!res.ok) return showError(data.error || 'Could not submit');
  showResults(data);
});

function showResults({ score, total, results }) {
  document.getElementById('score').textContent = `${score} / ${total}`;
  document.getElementById('result').classList.remove('hidden');
  document.getElementById('submit').classList.add('hidden');

  results.forEach((r, i) => {
    const card = document.getElementById(`question-${i}`);
    card.querySelectorAll('input').forEach((input) => (input.disabled = true));
    const labels = card.querySelectorAll('.option');
    labels[r.answerIndex].classList.add('correct');
    if (!r.correct) labels[r.yourAnswer].classList.add('wrong');

    const box = el('div', { className: 'stream-box hidden' });
    const button = el('button', { type: 'button', textContent: 'Explain more' });
    button.addEventListener('click', () => explain(i, box, button));
    card.append(
      el('p', { className: 'explanation', textContent: `${r.correct ? '✅' : '❌'} ${r.explanation}` }),
      button,
      box
    );
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// CONCEPT: Streaming responses (client side)
// EventSource opens one long GET request and fires onmessage for every "data:" event.
function explain(index, box, button) {
  box.textContent = '';
  box.classList.remove('hidden');
  button.disabled = true;

  const es = new EventSource(`/api/quizzes/${encodeURIComponent(quizId)}/questions/${index}/explain`);
  es.onmessage = (e) => {
    box.textContent += JSON.parse(e.data).text; // append each chunk as it arrives
  };
  es.addEventListener('done', () => {
    es.close();
    button.disabled = false;
  });
  // Fires for our own "event: error" AND for network/HTTP errors (e.g. 429 budget).
  es.addEventListener('error', () => {
    es.close();
    box.textContent += box.textContent ? ' (stopped)' : 'Could not load an explanation right now.';
    button.disabled = false;
  });
}

if (!quizId) showError('No quiz id in the URL.');
else loadQuiz().catch(() => showError('Could not load quiz'));
