import { describe, it, expect } from 'vitest';
const { SYSTEM_PROMPT, trimHistory, buildMessages, buildMeetingNotesMessages } = require('../src/main/prompts');
const { MAX_HISTORY_EXCHANGES } = require('../src/shared/constants');

describe('trimHistory', () => {
  it('returns [] for non-arrays', () => {
    expect(trimHistory(null)).toEqual([]);
    expect(trimHistory('x')).toEqual([]);
  });
  it('drops malformed entries', () => {
    const out = trimHistory([
      { role: 'user', content: 'ok' },
      { role: 'system', content: 'no' },
      { role: 'user' },
      null,
    ]);
    expect(out).toEqual([{ role: 'user', content: 'ok' }]);
  });
  it('keeps only the last MAX_HISTORY_EXCHANGES exchanges', () => {
    const history = [];
    for (let i = 0; i < 20; i++) {
      history.push({ role: 'user', content: `q${i}` }, { role: 'assistant', content: `a${i}` });
    }
    const out = trimHistory(history);
    expect(out.length).toBe(MAX_HISTORY_EXCHANGES * 2);
    expect(out[0].content).toBe('q10');
    expect(out.at(-1).content).toBe('a19');
  });
});

describe('buildMessages', () => {
  it('starts with the system prompt', () => {
    const msgs = buildMessages({ question: 'hi' });
    expect(msgs[0]).toEqual({ role: 'system', content: SYSTEM_PROMPT });
  });
  it('appends plain user message without screenshot', () => {
    const msgs = buildMessages({ question: 'hi' });
    expect(msgs.at(-1)).toEqual({ role: 'user', content: 'hi' });
  });
  it('attaches screenshot as image_url content part', () => {
    const msgs = buildMessages({ question: 'look', screenshotDataUrl: 'data:image/png;base64,AAA' });
    const last = msgs.at(-1);
    expect(last.role).toBe('user');
    expect(last.content[0]).toEqual({ type: 'text', text: 'look' });
    expect(last.content[1].image_url.url).toBe('data:image/png;base64,AAA');
  });
  it('includes trimmed history between system and question', () => {
    const msgs = buildMessages({
      question: 'now',
      history: [{ role: 'user', content: 'before' }, { role: 'assistant', content: 'answer' }],
    });
    expect(msgs.map((m) => m.role)).toEqual(['system', 'user', 'assistant', 'user']);
  });
});

describe('buildMeetingNotesMessages', () => {
  it('includes the transcript', () => {
    const msgs = buildMeetingNotesMessages('we decided X');
    expect(msgs).toHaveLength(2);
    expect(msgs[1].content).toContain('we decided X');
    expect(msgs[1].content).toMatch(/action items/i);
  });
});
