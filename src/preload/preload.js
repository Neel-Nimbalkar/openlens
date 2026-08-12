// Preload: the only bridge between renderer and main. No nodeIntegration.
const { contextBridge, ipcRenderer } = require('electron');
const { IPC } = require('../shared/constants');

contextBridge.exposeInMainWorld('openlens', {
  ask: (question, includeScreenshot) =>
    ipcRenderer.invoke(IPC.ASK, { question, includeScreenshot }),
  captureScreen: () => ipcRenderer.invoke(IPC.CAPTURE_SCREEN),
  getSettings: () => ipcRenderer.invoke(IPC.GET_SETTINGS),
  setSettings: (patch) => ipcRenderer.invoke(IPC.SET_SETTINGS, patch),
  toggleWindow: () => ipcRenderer.invoke(IPC.TOGGLE_WINDOW),
  setClickThrough: (flag) => ipcRenderer.invoke(IPC.SET_CLICK_THROUGH, flag),
  transcribe: (audio) => ipcRenderer.invoke(IPC.TRANSCRIBE, audio),
  meetingNotes: (transcript) => ipcRenderer.invoke(IPC.MEETING_NOTES, { transcript }),
  ackNotice: () => ipcRenderer.invoke(IPC.ACK_NOTICE),
  onFocusAsk: (cb) => ipcRenderer.on('openlens:focus-ask', cb),
});
