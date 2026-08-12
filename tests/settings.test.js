import { describe, it, expect, beforeEach, afterEach } from 'vitest';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { SettingsStore } = require('../src/main/settings');
const { DEFAULTS } = require('../src/shared/constants');

let dir, file;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'openlens-test-'));
  file = path.join(dir, 'settings.json');
});
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

describe('SettingsStore', () => {
  it('starts with defaults when file is missing', () => {
    const s = new SettingsStore(file);
    expect(s.getAll()).toEqual(DEFAULTS);
  });
  it('persists set() to disk and reloads', () => {
    const s = new SettingsStore(file);
    s.set({ model: 'llama3', clickThrough: true });
    const s2 = new SettingsStore(file);
    expect(s2.get('model')).toBe('llama3');
    expect(s2.get('clickThrough')).toBe(true);
  });
  it('merges stored values over defaults', () => {
    fs.writeFileSync(file, JSON.stringify({ model: 'custom' }));
    const s = new SettingsStore(file);
    expect(s.get('model')).toBe('custom');
    expect(s.get('baseUrl')).toBe(DEFAULTS.baseUrl);
  });
  it('survives a corrupt file by falling back to defaults', () => {
    fs.writeFileSync(file, '{not json');
    const s = new SettingsStore(file);
    expect(s.getAll()).toEqual(DEFAULTS);
  });
  it('ignores unknown keys in set()', () => {
    const s = new SettingsStore(file);
    s.set({ hacker: true, model: 'm' });
    expect(s.getAll()).not.toHaveProperty('hacker');
    expect(s.get('model')).toBe('m');
  });
  it('getAll returns a copy, not the internal object', () => {
    const s = new SettingsStore(file);
    const a = s.getAll();
    a.model = 'mutated';
    expect(s.get('model')).toBe(DEFAULTS.model);
  });
  it('creates parent directories on save', () => {
    const nested = path.join(dir, 'a/b/c/settings.json');
    const s = new SettingsStore(nested);
    s.set({ model: 'x' });
    expect(fs.existsSync(nested)).toBe(true);
  });
  it('set() with no argument is a no-op', () => {
    const s = new SettingsStore(file);
    expect(s.set()).toEqual(DEFAULTS);
  });
});
