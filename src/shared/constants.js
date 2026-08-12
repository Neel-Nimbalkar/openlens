// Shared constants used by main, preload and tests.
const DEFAULTS = {
  apiKey: '',
  baseUrl: 'https://api.openai.com/v1',
  model: 'gpt-4o-mini',
  hotkeyToggle: 'CommandOrControl+Shift+Space',
  hotkeyAsk: 'CommandOrControl+Shift+A',
  clickThrough: false,
  transcriptionEndpoint: '', // e.g. http://localhost:8080/v1/audio/transcriptions
  seenResponsibleUseNotice: false,
};

const MAX_HISTORY_EXCHANGES = 10;

const IPC = {
  ASK: 'openlens:ask',
  CAPTURE_SCREEN: 'openlens:capture-screen',
  GET_SETTINGS: 'openlens:get-settings',
  SET_SETTINGS: 'openlens:set-settings',
  TOGGLE_WINDOW: 'openlens:toggle-window',
  SET_CLICK_THROUGH: 'openlens:set-click-through',
  TRANSCRIBE: 'openlens:transcribe',
  MEETING_NOTES: 'openlens:meeting-notes',
  ACK_NOTICE: 'openlens:ack-notice',
};

module.exports = { DEFAULTS, MAX_HISTORY_EXCHANGES, IPC };
