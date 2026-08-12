// Prompt construction for OpenLens. Pure functions so they are unit-testable.
const { MAX_HISTORY_EXCHANGES } = require('../shared/constants');

const SYSTEM_PROMPT = [
  'You are OpenLens, a desktop AI assistant that can see the user\'s screen.',
  'Answer concisely and directly. Use markdown for structure when it helps.',
  'If a screenshot is provided, ground your answer in what is visible on screen.',
  'If the request touches assessments, interviews, or meetings, help the user',
  'understand and learn — do not help them deceive others.',
].join(' ');

// history: array of { role: 'user'|'assistant', content: string }
function trimHistory(history) {
  if (!Array.isArray(history)) return [];
  const clean = history.filter(
    (m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string'
  );
  return clean.slice(-MAX_HISTORY_EXCHANGES * 2);
}

// Build the messages array for an OpenAI-compatible chat completion.
// screenshotDataUrl (optional) is attached to the final user message.
function buildMessages({ question, history = [], screenshotDataUrl = null }) {
  const messages = [{ role: 'system', content: SYSTEM_PROMPT }];
  for (const m of trimHistory(history)) {
    messages.push({ role: m.role, content: m.content });
  }
  if (screenshotDataUrl) {
    messages.push({
      role: 'user',
      content: [
        { type: 'text', text: question },
        { type: 'image_url', image_url: { url: screenshotDataUrl } },
      ],
    });
  } else {
    messages.push({ role: 'user', content: question });
  }
  return messages;
}

const MEETING_NOTES_PROMPT =
  'Summarise the following meeting transcript into concise notes with: ' +
  'key decisions, action items (with owners if mentioned), and open questions.';

function buildMeetingNotesMessages(transcript) {
  return [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: `${MEETING_NOTES_PROMPT}\n\n${transcript}` },
  ];
}

module.exports = { SYSTEM_PROMPT, MEETING_NOTES_PROMPT, trimHistory, buildMessages, buildMeetingNotesMessages };
