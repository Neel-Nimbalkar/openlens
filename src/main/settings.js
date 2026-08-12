// JSON-file settings store. Pure Node, no Electron dependency so it is unit-testable.
const fs = require('fs');
const path = require('path');
const { DEFAULTS } = require('../shared/constants');

class SettingsStore {
  constructor(filePath) {
    this.filePath = filePath;
    this.data = { ...DEFAULTS };
    this.load();
  }

  load() {
    try {
      const raw = fs.readFileSync(this.filePath, 'utf8');
      const parsed = JSON.parse(raw);
      this.data = { ...DEFAULTS, ...parsed };
    } catch (err) {
      // Missing or corrupt file -> keep defaults and rewrite on next save.
      this.data = { ...DEFAULTS };
    }
    return this.data;
  }

  get(key) {
    return this.data[key];
  }

  getAll() {
    // Never hand out the internal object.
    return { ...this.data };
  }

  set(patch) {
    if (!patch || typeof patch !== 'object') return this.getAll();
    for (const key of Object.keys(DEFAULTS)) {
      if (key in patch) this.data[key] = patch[key];
    }
    this.save();
    return this.getAll();
  }

  save() {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    const tmp = this.filePath + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2));
    fs.renameSync(tmp, this.filePath);
  }
}

module.exports = { SettingsStore };
