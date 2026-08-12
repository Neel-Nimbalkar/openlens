// OpenLens main process.
const path = require('path');
const { app, BrowserWindow, globalShortcut, ipcMain, desktopCapturer, screen } = require('electron');
const { SettingsStore } = require('./settings');
const { createProvider } = require('./providers');
const { buildMessages, buildMeetingNotesMessages } = require('./prompts');
const { IPC } = require('../shared/constants');

let win = null;
let store = null;
const history = []; // rolling chat history (trimmed in prompts)

function currentProvider() {
  return createProvider(store.getAll());
}

function createWindow() {
  const clickThrough = !!store.get('clickThrough');
  win = new BrowserWindow({
    width: 420,
    height: 640,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: true,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.setIgnoreMouseEvents(clickThrough, { forward: true });
  win.loadFile(path.join(__dirname, '../renderer/index.html'));
  win.on('closed', () => { win = null; });
}

function toggleWindow() {
  if (!win) return createWindow();
  if (win.isVisible()) win.hide();
  else { win.show(); win.focus(); }
}

function showAndFocusAsk() {
  if (!win) createWindow();
  win.show();
  win.focus();
  win.webContents.send('openlens:focus-ask');
}

function registerHotkeys() {
  globalShortcut.unregisterAll();
  const toggle = store.get('hotkeyToggle');
  const ask = store.get('hotkeyAsk');
  if (toggle) globalShortcut.register(toggle, toggleWindow);
  if (ask) globalShortcut.register(ask, showAndFocusAsk);
}

async function captureScreen() {
  const { width, height } = screen.getPrimaryDisplay().size;
  const sources = await desktopCapturer.getSources({
    types: ['screen'],
    thumbnailSize: { width: Math.min(width, 1280), height: Math.min(height, 720) },
  });
  if (!sources.length) throw new Error('No screen source available');
  return sources[0].thumbnail.toDataURL();
}

function registerIpc() {
  ipcMain.handle(IPC.ASK, async (_e, { question, includeScreenshot }) => {
    let screenshotDataUrl = null;
    if (includeScreenshot) {
      try { screenshotDataUrl = await captureScreen(); } catch { /* proceed without */ }
    }
    const messages = buildMessages({ question, history, screenshotDataUrl });
    const answer = await currentProvider().chat({ messages });
    history.push({ role: 'user', content: question }, { role: 'assistant', content: answer });
    return { answer, demo: currentProvider().name === 'mock' };
  });

  ipcMain.handle(IPC.CAPTURE_SCREEN, () => captureScreen());
  ipcMain.handle(IPC.GET_SETTINGS, () => store.getAll());
  ipcMain.handle(IPC.SET_SETTINGS, (_e, patch) => {
    const next = store.set(patch);
    registerHotkeys();
    if (win) win.setIgnoreMouseEvents(!!next.clickThrough, { forward: true });
    return next;
  });
  ipcMain.handle(IPC.TOGGLE_WINDOW, () => toggleWindow());
  ipcMain.handle(IPC.SET_CLICK_THROUGH, (_e, flag) => {
    store.set({ clickThrough: !!flag });
    if (win) win.setIgnoreMouseEvents(!!flag, { forward: true });
  });
  ipcMain.handle(IPC.TRANSCRIBE, async (_e, audio) => {
    const provider = currentProvider();
    return provider.transcribe(audio, store.get('transcriptionEndpoint') || undefined);
  });
  ipcMain.handle(IPC.MEETING_NOTES, async (_e, { transcript }) => {
    const provider = currentProvider();
    if (provider.name === 'mock') return provider.meetingNotes(transcript);
    return provider.meetingNotes(transcript, buildMeetingNotesMessages);
  });
  ipcMain.handle(IPC.ACK_NOTICE, () => store.set({ seenResponsibleUseNotice: true }));
}

app.whenReady().then(() => {
  store = new SettingsStore(path.join(app.getPath('userData'), 'openlens-settings.json'));
  createWindow();
  registerHotkeys();
  registerIpc();
  app.on('activate', () => { if (!win) createWindow(); });
});

app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
