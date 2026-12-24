'use strict';

const fs = require('fs');
const path = require('path');
const { createDefaultSettings, mergeSettings } = require('../shared/defaults');

class SettingsStore {
  constructor(userDataDir, videosDir) {
    this.userDataDir = userDataDir;
    this.defaultOutputDir = path.join(videosDir, 'CapiView');
    this.settingsPath = path.join(userDataDir, 'capiview-settings.json');
    this.defaults = createDefaultSettings(this.defaultOutputDir);
    this.current = this.load();
  }

  load() {
    try {
      if (fs.existsSync(this.settingsPath)) {
        const raw = fs.readFileSync(this.settingsPath, 'utf8');
        const parsed = JSON.parse(raw);
        return mergeSettings(this.defaults, parsed);
      }
    } catch (err) {
      console.warn('[SettingsStore] Falha ao carregar configurações, usando padrões:', err.message);
    }
    return mergeSettings(this.defaults, {});
  }

  getAll() {
    return JSON.parse(JSON.stringify(this.current));
  }

  update(patch = {}) {
    const merged = mergeSettings(this.defaults, {
      ...this.current,
      ...patch,
      recording: {
        ...this.current.recording,
        ...(patch.recording && typeof patch.recording === 'object' ? patch.recording : {})
      },
      hotkeys: {
        ...this.current.hotkeys,
        ...(patch.hotkeys && typeof patch.hotkeys === 'object' ? patch.hotkeys : {})
      }
    });
    this.current = merged;
    this.save(merged);
    return this.getAll();
  }

  reset() {
    this.current = mergeSettings(this.defaults, {});
    this.save(this.current);
    return this.getAll();
  }

  save(data) {
    fs.mkdirSync(this.userDataDir, { recursive: true });
    const tmpPath = `${this.settingsPath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpPath, this.settingsPath);
  }
}

module.exports = { SettingsStore };
