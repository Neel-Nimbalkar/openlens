// Provider abstraction. Any OpenAI-compatible chat-completions API works:
// OpenAI, OpenRouter, Ollama (/v1), LM Studio, etc. When no API key is
// configured, the Mock provider is used so the app runs offline in demo mode.

class MockProvider {
  constructor() {
    this.name = 'mock';
  }

  async chat({ messages }) {
    const last = [...messages].reverse().find((m) => m.role === 'user');
    const text = typeof last?.content === 'string'
      ? last.content
      : Array.isArray(last?.content)
        ? last.content.find((c) => c.type === 'text')?.text || ''
        : '';
    const sawScreenshot = Array.isArray(last?.content) &&
      last.content.some((c) => c.type === 'image_url');
    return (
      `**Demo mode** (no API key configured).\n\n` +
      `You asked: "${text.slice(0, 200)}"\n\n` +
      (sawScreenshot ? `I received a screenshot of your screen.\n\n` : '') +
      `Set an API key in Settings (or OPENAI_API_KEY) to get real answers from ` +
      `OpenAI, OpenRouter, Ollama, or LM Studio.`
    );
  }

  async transcribe() {
    return '[demo mode] Mock transcription: no audio endpoint configured.';
  }

  async meetingNotes(transcript) {
    return (
      `**Demo meeting notes**\n\n` +
      `- Transcript received (${(transcript || '').length} chars).\n` +
      `- Key decisions: (mock) none recorded.\n` +
      `- Action items: (mock) configure a real provider.\n` +
      `- Open questions: (mock) which model will you use?`
    );
  }
}

class OpenAICompatibleProvider {
  constructor({ apiKey, baseUrl, model, fetchImpl } = {}) {
    if (!apiKey) throw new Error('OpenAICompatibleProvider requires an apiKey');
    this.name = 'openai-compatible';
    this.apiKey = apiKey;
    this.baseUrl = (baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
    this.model = model || 'gpt-4o-mini';
    this.fetch = fetchImpl || globalThis.fetch;
  }

  async chat({ messages }) {
    const res = await this.fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({ model: this.model, messages }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`Provider error ${res.status}: ${body.slice(0, 300)}`);
    }
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== 'string') throw new Error('Provider returned no message content');
    return content;
  }

  // Whisper-compatible transcription. audio: { buffer, filename, mimeType }
  async transcribe(audio, endpointOverride) {
    const endpoint = (endpointOverride || `${this.baseUrl}/audio/transcriptions`).trim();
    const form = new FormData();
    form.append('file', new Blob([audio.buffer], { type: audio.mimeType || 'audio/wav' }), audio.filename || 'audio.wav');
    form.append('model', 'whisper-1');
    const res = await this.fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.apiKey}` },
      body: form,
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`Transcription error ${res.status}: ${body.slice(0, 300)}`);
    }
    const data = await res.json();
    return data.text || '';
  }

  async meetingNotes(transcript, buildMeetingNotesMessages) {
    return this.chat({ messages: buildMeetingNotesMessages(transcript) });
  }
}

// Pick a provider from settings + environment. Env vars are fallbacks for
// the settings store; an explicit settings value wins.
function resolveConfig(settings = {}, env = process.env) {
  return {
    apiKey: settings.apiKey || env.OPENAI_API_KEY || '',
    baseUrl: settings.baseUrl || env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
    model: settings.model || env.OPENAI_MODEL || 'gpt-4o-mini',
    transcriptionEndpoint: settings.transcriptionEndpoint || '',
  };
}

function createProvider(settings = {}, env = process.env, fetchImpl) {
  const cfg = resolveConfig(settings, env);
  if (!cfg.apiKey) return new MockProvider();
  return new OpenAICompatibleProvider({ ...cfg, fetchImpl });
}

module.exports = { MockProvider, OpenAICompatibleProvider, resolveConfig, createProvider };
