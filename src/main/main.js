'use strict';

const fs = require('fs');
const path = require('path');
const { app, BrowserWindow, dialog, ipcMain, session, shell } = require('electron');
const { SettingsStore } = require('./settings-store');
const { RecordingManager } = require('./recording-manager');
const { HotkeyManager } = require('./hotkey-manager');

// Disable Chromium throttling to guarantee ultra-low latency during Switch/console gameplay
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

if (process.env.CAPIVIEW_USER_DATA_DIR) {
  app.setPath('userData', process.env.CAPIVIEW_USER_DATA_DIR);
}

const allowMultiInstance = process.env.CAPIVIEW_ALLOW_MULTI_INSTANCE === '1';
if (!allowMultiInstance) {
  const gotLock = app.requestSingleInstanceLock();
  if (!gotLock) {
    app.quit();
  }
}

let mainWindow = null;
let settingsStore = null;
let recordingManager = null;
let hotkeyManager = null;

function getWindowStatePayload(win) {
  if (!win || win.isDestroyed()) {
    return { isMaximized: false, isFullScreen: false };
  }
  return {
    isMaximized: win.isMaximized(),
    isFullScreen: win.isFullScreen()
  };
}

function sendToRenderer(channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, payload);
  }
}

function createMainWindow() {
  const iconPath = path.join(__dirname, '..', '..', 'assets', 'icons', 'icon.ico');
  const iconPngPath = path.join(__dirname, '..', '..', 'assets', 'icons', 'icon.png');
  const resolvedIcon = fs.existsSync(iconPath) ? iconPath : iconPngPath;

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 780,
    minWidth: 940,
    minHeight: 600,
    backgroundColor: '#0F1218',
    frame: false,
    title: 'CapiView',
    icon: resolvedIcon,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false
    }
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  const emitWindowState = () => {
    sendToRenderer('window:state-changed', getWindowStatePayload(mainWindow));
  };

  mainWindow.on('maximize', emitWindowState);
  mainWindow.on('unmaximize', emitWindowState);
  mainWindow.on('enter-full-screen', emitWindowState);
  mainWindow.on('leave-full-screen', emitWindowState);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
}

function setupMediaPermissions() {
  const allowedPermissions = new Set(['media', 'audioCapture', 'videoCapture', 'fullscreen']);
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    const url = webContents.getURL() || '';
    const isLocalApp = url.startsWith('file://');
    callback(isLocalApp && allowedPermissions.has(permission));
  });

  session.defaultSession.setPermissionCheckHandler((webContents, permission) => {
    const url = webContents?.getURL() || '';
    return url.startsWith('file://') && allowedPermissions.has(permission);
  });
}

function registerIpcHandlers() {
  ipcMain.handle('app:get-info', () => ({
    name: 'CapiView',
    version: app.getVersion(),
    author: 'Elise de Milo',
    defaultOutputDir: settingsStore.defaultOutputDir
  }));

  ipcMain.handle('settings:get', () => ({
    settings: settingsStore.getAll(),
    hotkeyStatus: hotkeyManager.getStatus()
  }));

  ipcMain.handle('settings:update', (_event, patch) => {
    const updated = settingsStore.update(patch);
    const hotkeyStatus = hotkeyManager.apply(updated.hotkeys);
    return { settings: updated, hotkeyStatus };
  });

  ipcMain.handle('settings:reset', () => {
    const reset = settingsStore.reset();
    const hotkeyStatus = hotkeyManager.apply(reset.hotkeys);
    return { settings: reset, hotkeyStatus };
  });

  ipcMain.handle('hotkeys:set-suspended', (_event, suspended) => {
    if (suspended) {
      hotkeyManager.unregisterAll();
      return { suspended: true };
    }
    const hotkeyStatus = hotkeyManager.apply(settingsStore.getAll().hotkeys);
    return { suspended: false, hotkeyStatus };
  });

  ipcMain.handle('dialog:choose-folder', async (_event, currentDir) => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Selecionar pasta padrão para gravações e fotos',
      defaultPath: currentDir && fs.existsSync(currentDir) ? currentDir : settingsStore.defaultOutputDir,
      properties: ['openDirectory', 'createDirectory']
    });
    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }
    return result.filePaths[0];
  });

  ipcMain.handle('shell:open-folder', async (_event, folderPath) => {
    const target = folderPath || settingsStore.getAll().recording.outputDir;
    fs.mkdirSync(target, { recursive: true });
    return shell.openPath(target);
  });

  ipcMain.handle('shell:show-item', (_event, filePath) => {
    if (filePath && fs.existsSync(filePath)) {
      shell.showItemInFolder(filePath);
      return true;
    }
    return false;
  });

  ipcMain.handle('window:get-state', () => getWindowStatePayload(mainWindow));
  ipcMain.handle('window:minimize', () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.minimize();
  });
  ipcMain.handle('window:toggle-maximize', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return getWindowStatePayload(mainWindow);
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    else mainWindow.maximize();
    return getWindowStatePayload(mainWindow);
  });
  ipcMain.handle('window:set-fullscreen', (_event, enable) => {
    if (!mainWindow || mainWindow.isDestroyed()) return getWindowStatePayload(mainWindow);
    const next = typeof enable === 'boolean' ? enable : !mainWindow.isFullScreen();
    mainWindow.setFullScreen(next);
    return getWindowStatePayload(mainWindow);
  });
  ipcMain.handle('window:close', () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.close();
  });

  ipcMain.handle('recording:begin', (_event, meta) => {
    const settings = settingsStore.getAll();
    return recordingManager.begin({
      quality: meta?.quality || settings.recording.quality,
      format: meta?.format || settings.recording.format,
      fps: meta?.fps || settings.recording.fps,
      outputDir: meta?.outputDir || settings.recording.outputDir,
      hasAudio: meta?.hasAudio !== false,
      mimeType: meta?.mimeType || ''
    });
  });

  ipcMain.handle('recording:chunk', (_event, { recordingId, chunk }) => {
    return recordingManager.appendChunk(recordingId, chunk);
  });

  ipcMain.handle('recording:finish', (_event, { recordingId, durationMs }) => {
    return recordingManager.finish(recordingId, { durationMs }, (progress) => {
      sendToRenderer('recording:progress', progress);
    });
  });

  ipcMain.handle('recording:cancel', (_event, recordingId) => {
    return recordingManager.cancel(recordingId);
  });

  ipcMain.handle('recording:list', (_event, customDir) => {
    const dir = customDir || settingsStore.getAll().recording.outputDir;
    return recordingManager.listRecentFiles(dir);
  });

  ipcMain.handle('snapshot:save', (_event, { buffer, outputDir }) => {
    const dir = outputDir || settingsStore.getAll().recording.outputDir;
    return recordingManager.saveSnapshot(dir, buffer);
  });
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.whenReady().then(() => {
  setupMediaPermissions();

  settingsStore = new SettingsStore(app.getPath('userData'), app.getPath('videos'));
  recordingManager = new RecordingManager();
  hotkeyManager = new HotkeyManager((action, accelerator) => {
    sendToRenderer('hotkey:triggered', { action, accelerator, source: 'global' });
  });
  hotkeyManager.apply(settingsStore.getAll().hotkeys);

  registerIpcHandlers();
  createMainWindow();
});

app.on('will-quit', async () => {
  if (hotkeyManager) hotkeyManager.unregisterAll();
  if (recordingManager) await recordingManager.cleanupAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
