import { describe, it, expect, vi } from 'vitest';
const { MockProvider, OpenAICompatibleProvider, resolveConfig, createProvider } = require('../src/main/providers');

describe('resolveConfig', () => {
  it('uses settings values first', () => {
    const cfg = resolveConfig({ apiKey: 'sk-settings', baseUrl: 'http://x/v1', model: 'm1' }, {});
    expect(cfg).toMatchObject({ apiKey: 'sk-settings', baseUrl: 'http://x/v1', model: 'm1' });
  });
  it('falls back to env vars', () => {
    const cfg = resolveConfig({}, { OPENAI_API_KEY: 'sk-env', OPENAI_BASE_URL: 'http://env/v1' });
    expect(cfg.apiKey).toBe('sk-env');
    expect(cfg.baseUrl).toBe('http://env/v1');
  });
  it('defaults baseUrl and model', () => {
    const cfg = resolveConfig({}, {});
    expect(cfg.baseUrl).toBe('https://api.openai.com/v1');
    expect(cfg.model).toBe('gpt-4o-mini');
  });
});

describe('createProvider', () => {
  it('returns MockProvider when no key anywhere', () => {
    expect(createProvider({}, {}).name).toBe('mock');
  });
  it('returns OpenAICompatibleProvider when key present', () => {
    expect(createProvider({ apiKey: 'sk-1' }, {}).name).toBe('openai-compatible');
  });
  it('uses env key when settings key empty', () => {
    expect(createProvider({}, { OPENAI_API_KEY: 'sk-env' }).name).toBe('openai-compatible');
  });
});

describe('MockProvider', () => {
  it('echoes the question in demo mode', async () => {
    const p = new MockProvider();
    const out = await p.chat({ messages: [{ role: 'user', content: 'hello there' }] });
    expect(out).toContain('Demo mode');
    expect(out).toContain('hello there');
  });
  it('notes when a screenshot was attached', async () => {
    const p = new MockProvider();
    const out = await p.chat({ messages: [{ role: 'user', content: [
      { type: 'text', text: 'what is this' },
      { type: 'image_url', image_url: { url: 'data:image/png;base64,x' } },
    ] }] });
    expect(out).toContain('screenshot');
  });
  it('returns mock transcription and meeting notes', async () => {
    const p = new MockProvider();
    expect(await p.transcribe()).toContain('demo');
    const notes = await p.meetingNotes('some transcript');
    expect(notes).toContain('Demo meeting notes');
  });
});

describe('OpenAICompatibleProvider', () => {
  it('requires an apiKey', () => {
    expect(() => new OpenAICompatibleProvider({})).toThrow();
  });
  it('strips trailing slashes from baseUrl', () => {
    const p = new OpenAICompatibleProvider({ apiKey: 'k', baseUrl: 'http://h/v1/' });
    expect(p.baseUrl).toBe('http://h/v1');
  });
  it('posts chat completions with auth header and returns content', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ choices: [{ message: { content: 'the answer' } }] }),
    });
    const p = new OpenAICompatibleProvider({ apiKey: 'k', baseUrl: 'http://h/v1', model: 'm', fetchImpl });
    const out = await p.chat({ messages: [{ role: 'user', content: 'q' }] });
    expect(out).toBe('the answer');
    const [url, opts] = fetchImpl.mock.calls[0];
    expect(url).toBe('http://h/v1/chat/completions');
    expect(opts.headers.Authorization).toBe('Bearer k');
    expect(JSON.parse(opts.body).model).toBe('m');
  });
  it('throws on non-OK response', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: false, status: 401, text: async () => 'unauthorized' });
    const p = new OpenAICompatibleProvider({ apiKey: 'k', fetchImpl });
    await expect(p.chat({ messages: [] })).rejects.toThrow('401');
  });
  it('throws when response has no content', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ choices: [] }) });
    const p = new OpenAICompatibleProvider({ apiKey: 'k', fetchImpl });
    await expect(p.chat({ messages: [] })).rejects.toThrow('no message content');
  });
});
