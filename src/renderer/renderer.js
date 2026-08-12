/* OpenLens renderer. Talks to main only via window.openlens (contextBridge). */

// Minimal safe markdown renderer (escape first, then a small subset).
function renderMarkdown(src) {
  const esc = src
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return esc
    .replace(/```([\s\S]*?)```/g, (_, code) => `<pre><code>${code.trim()}</code></pre>`)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/^### (.*)$/gm, '<h3>$1</h3>')
    .replace(/^## (.*)$/gm, '<h2>$1</h2>')
    .replace(/^# (.*)$/gm, '<h1>$1</h1>')
    .replace(/^- (.*)$/gm, '<li>$1</li>')
    .replace(/(<li>[\s\S]*?<\/li>)/g, '<ul>$1</ul>')
    .replace(/\n{2,}/g, '<br/><br/>')
    .replace(/\n/g, '<br/>');
}

const chatEl = document.getElementById('chat');
const askForm = document.getElementById('ask-form');
const askInput = document.getElementById('ask-input');
const withScreen = document.getElementById('with-screen');
const demoBadge = document.getElementById('demo-badge');

function addMessage(role, content) {
  const div = document.createElement('div');
  div.className = `msg ${role}`;
  div.innerHTML = renderMarkdown(content);
  chatEl.appendChild(div);
  chatEl.scrollTop = chatEl.scrollHeight;
  return div;
}

askForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const question = askInput.value.trim();
  if (!question) return;
  askInput.value = '';
  addMessage('user', question);
  const pending = addMessage('assistant', '_thinking…_');
  try {
    const { answer, demo } = await window.openlens.ask(question, withScreen.checked);
    demoBadge.classList.toggle('hidden', !demo);
    pending.innerHTML = renderMarkdown(answer);
  } catch (err) {
    pending.innerHTML = renderMarkdown(`**Error:** ${err.message || err}`);
  }
  chatEl.scrollTop = chatEl.scrollHeight;
});

// Settings panel
const settingsEl = document.getElementById('settings');
const fields = ['apiKey', 'baseUrl', 'model', 'hotkeyToggle', 'hotkeyAsk', 'transcriptionEndpoint'];
document.getElementById('btn-settings').addEventListener('click', async () => {
  settingsEl.classList.toggle('hidden');
  if (!settingsEl.classList.contains('hidden')) {
    const s = await window.openlens.getSettings();
    for (const f of fields) document.getElementById('s-' + f).value = s[f] || '';
    document.getElementById('s-clickThrough').checked = !!s.clickThrough;
  }
});
document.getElementById('s-save').addEventListener('click', async () => {
  const patch = {};
  for (const f of fields) patch[f] = document.getElementById('s-' + f).value.trim();
  patch.clickThrough = document.getElementById('s-clickThrough').checked;
  await window.openlens.setSettings(patch);
  settingsEl.classList.add('hidden');
});

document.getElementById('btn-close').addEventListener('click', () => window.openlens.toggleWindow());

// Meeting notes: pick a transcript text file, get a summary.
const notesFile = document.getElementById('notes-file');
document.getElementById('btn-notes').addEventListener('click', () => notesFile.click());
notesFile.addEventListener('change', async () => {
  const file = notesFile.files[0];
  if (!file) return;
  const transcript = await file.text();
  const pending = addMessage('assistant', '_summarising…_');
  try {
    const notes = await window.openlens.meetingNotes(transcript);
    pending.innerHTML = renderMarkdown(notes);
  } catch (err) {
    pending.innerHTML = renderMarkdown(`**Error:** ${err.message || err}`);
  }
});

// First-run responsible-use notice: cannot be dismissed without accepting.
(async () => {
  const s = await window.openlens.getSettings();
  if (!s.seenResponsibleUseNotice) {
    document.getElementById('notice').classList.remove('hidden');
  }
  if (!s.apiKey) demoBadge.classList.remove('hidden');
})();
document.getElementById('notice-accept').addEventListener('click', async () => {
  await window.openlens.ackNotice();
  document.getElementById('notice').classList.add('hidden');
});

window.openlens.onFocusAsk(() => askInput.focus());
