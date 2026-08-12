# OpenLens

OpenLens is an open-source, Cluely-style desktop AI assistant: a frameless,
transparent, always-on-top overlay that can see your screen and answer
questions about it. Built with Electron. MIT licensed.

## Features

- **Overlay window** — frameless, transparent, always-on-top (screen-saver
  level), visible on all workspaces, hidden from the taskbar, with optional
  click-through mode.
- **Global hotkeys**
  - `Cmd/Ctrl+Shift+Space` — toggle the overlay
  - `Cmd/Ctrl+Shift+A` — show the overlay and focus the ask box
- **Screen context** — capture a screenshot of your primary display and send
  it with your question (checkbox in the ask bar).
- **Any OpenAI-compatible provider** — OpenAI, OpenRouter, Ollama, LM Studio,
  or anything speaking the chat-completions API. Configure via Settings or
  `OPENAI_API_KEY` / `OPENAI_BASE_URL` / `OPENAI_MODEL`.
- **Demo mode** — with no API key, a mock provider answers locally so the app
  runs fully offline.
- **Chat panel** — rolling 10-exchange history, markdown-rendered answers.
- **Meeting notes (stub)** — load a transcript file and get structured notes;
  wired for a Whisper-compatible `/v1/audio/transcriptions` endpoint, with a
  mock summary in demo mode.
- **Settings** — JSON store for API key, base URL, model, hotkeys,
  click-through, and transcription endpoint.
- **Secure by default** — preload via `contextBridge`, `nodeIntegration` off,
  context isolation on, CSP in the renderer.

## Setup

```bash
npm install
```

Requires Node 20+. Electron downloads on install.

## Run

```bash
npm start
```

With no API key the app starts in demo mode. To use a real provider, either
open Settings (⚙) in the app or set environment variables:

```bash
OPENAI_API_KEY=sk-... OPENAI_BASE_URL=https://openrouter.ai/api/v1 npm start
# Ollama:    OPENAI_BASE_URL=http://localhost:11434/v1 OPENAI_MODEL=llama3
# LM Studio: OPENAI_BASE_URL=http://localhost:1234/v1
```

## Test & check

```bash
npm test        # vitest suite: providers, prompts, settings store
npm run check   # node --check syntax check of main + preload
```

## Architecture

```
src/
  main/       Electron main process
    main.js       window, hotkeys, IPC, screen capture
    providers.js  Mock + OpenAI-compatible provider abstraction
    prompts.js    system prompt, history trimming, message building
    settings.js   JSON settings store (atomic writes)
  preload/    contextBridge API (window.openlens), no nodeIntegration
  renderer/   chat UI, settings panel, first-run notice, markdown rendering
  shared/     constants shared across processes (defaults, IPC channels)
tests/        vitest unit tests (run in Node, no Electron needed)
```

Data flow: renderer → `window.openlens.*` (preload bridge) → IPC handlers in
main → provider → response rendered as markdown. Screenshots are captured in
main via `desktopCapturer` and sent as a `data:` URL image part.

## Ethics & responsible use

OpenLens makes AI assistance available invisibly, in real time, on top of
whatever is on your screen. That power is easy to abuse. **Do not use OpenLens
to cheat** on exams, interviews, assessments, or certifications; to
misrepresent your own knowledge or work; to covertly record or transcribe
people without consent; or anywhere its use would break rules, agreements, or
law. On first run the app shows a responsible-use notice that cannot be
skipped. Screen captures may contain sensitive personal data — they are sent
to whatever provider you configure, so choose one you trust. You are
responsible for how you use this software.

## License

MIT
