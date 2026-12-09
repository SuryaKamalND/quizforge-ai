const chat = document.getElementById('chat');
const form = document.getElementById('chat-form');
const input = document.getElementById('message');
const sendBtn = document.getElementById('send');
const errorBox = document.getElementById('error');

// Conversation so far (plain text only). The server is stateless: we send it each time.
const history = [];

function addMessage(role, text) {
  const div = document.createElement('div');
  div.className = `msg ${role}`;
  div.textContent = text;
  chat.append(div);
  div.scrollIntoView({ behavior: 'smooth', block: 'end' });
  return div;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const message = input.value.trim();
  if (!message) return;

  addMessage('user', message);
  input.value = '';
  sendBtn.disabled = true;
  errorBox.classList.add('hidden');
  const thinking = addMessage('assistant', 'Checking your quiz data…');

  try {
    const res = await fetch('/api/coach', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, history: history.slice(-20) }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Coach is unavailable');

    thinking.textContent = data.reply;
    history.push({ role: 'user', content: message }, { role: 'assistant', content: data.reply });
  } catch (err) {
    thinking.remove();
    errorBox.textContent = err.message;
    errorBox.classList.remove('hidden');
  } finally {
    sendBtn.disabled = false;
    input.focus();
  }
});
