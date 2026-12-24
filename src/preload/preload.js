'use strict';

const { contextBridge, ipcRenderer } = require('electron');
const {
  QUALITY_PROFILES,
  EXPORT_FORMATS,
  PREVIEW_PRESETS,
  DEFAULT_HOTKEYS,
  normalizeAccelerator,
  isSafeGlobalAccelerator
} = require('../shared/defaults');
const { findBestMatchingAudioDevice } = require('../shared/device-pairing');

function subscribe(channel, callback) {
  const listener = (_event, data) => callback(data);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('capiview', {
  constants: {
    QUALITY_PROFILES,
    EXPORT_FORMATS,
    PREVIEW_PRESETS,
    DEFAULT_HOTKEYS
  },
  utils: {
    normalizeAccelerator,
    isSafeGlobalAccelerator,
    findBestMatchingAudioDevice
  },

  getAppInfo: () => ipcRenderer.invoke('app:get-info'),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  updateSettings: (patch) => ipcRenderer.invoke('settings:update', patch),
  resetSettings: () => ipcRenderer.invoke('settings:reset'),
  setHotkeysSuspended: (suspended) => ipcRenderer.invoke('hotkeys:set-suspended', suspended),
  chooseFolder: (currentDir) => ipcRenderer.invoke('dialog:choose-folder', currentDir),
  openFolder: (folderPath) => ipcRenderer.invoke('shell:open-folder', folderPath),
  showItemInFolder: (filePath) => ipcRenderer.invoke('shell:show-item', filePath),

  getWindowState: () => ipcRenderer.invoke('window:get-state'),
  minimizeWindow: () => ipcRenderer.invoke('window:minimize'),
  toggleMaximizeWindow: () => ipcRenderer.invoke('window:toggle-maximize'),
  setFullscreen: (enable) => ipcRenderer.invoke('window:set-fullscreen', enable),
  closeWindow: () => ipcRenderer.invoke('window:close'),

  beginRecording: (meta) => ipcRenderer.invoke('recording:begin', meta),
  sendRecordingChunk: (recordingId, chunk) => ipcRenderer.invoke('recording:chunk', { recordingId, chunk }),
  finishRecording: (recordingId, durationMs) => ipcRenderer.invoke('recording:finish', { recordingId, durationMs }),
  cancelRecording: (recordingId) => ipcRenderer.invoke('recording:cancel', recordingId),
  listRecordings: (outputDir) => ipcRenderer.invoke('recording:list', outputDir),
  saveSnapshot: (buffer, outputDir) => ipcRenderer.invoke('snapshot:save', { buffer, outputDir }),

  onHotkeyTriggered: (callback) => subscribe('hotkey:triggered', callback),
  onRecordingProgress: (callback) => subscribe('recording:progress', callback),
  onWindowStateChanged: (callback) => subscribe('window:state-changed', callback)
});
