const form = document.getElementById('quiz-form');
const notes = document.getElementById('notes');
const charCount = document.getElementById('char-count');
const submitBtn = document.getElementById('submit');
const errorBox = document.getElementById('error');

notes.addEventListener('input', () => {
  charCount.textContent = `${notes.value.length} characters`;
});

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.toggle('hidden', !message);
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (notes.value.trim().length < 200) return showError('Paste at least 200 characters of notes.');

  showError('');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Writing questions… (about 20–40 s)';
  try {
    const res = await fetch('/api/quizzes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        notes: notes.value,
        difficulty: document.getElementById('difficulty').value,
        count: Number(document.getElementById('count').value),
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Something went wrong');
    window.location.href = `/quiz.html?id=${encodeURIComponent(data.id)}`;
  } catch (err) {
    showError(err.message);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Generate quiz';
  }
});

async function loadQuizzes() {
  const list = document.getElementById('quiz-list');
  try {
    const quizzes = await (await fetch('/api/quizzes')).json();
    if (quizzes.length === 0) {
      list.innerHTML = '<span class="muted">No quizzes yet.</span>';
      return;
    }
    list.replaceChildren(
      ...quizzes.map((q) => {
        const a = document.createElement('a');
        a.href = `/quiz.html?id=${encodeURIComponent(q.id)}`;
        const title = document.createElement('span');
        title.textContent = q.title; // textContent, never innerHTML, for AI-generated text
        const meta = document.createElement('span');
        meta.className = 'muted small';
        meta.textContent = `${q.questionCount} questions · ${q.difficulty} · ${new Date(q.createdAt).toLocaleDateString()}`;
        a.append(title, meta);
        return a;
      })
    );
  } catch {
    list.innerHTML = '<span class="muted">Could not load quizzes.</span>';
  }
}

loadQuizzes();
