'use strict';

const { globalShortcut } = require('electron');
const { normalizeAccelerator, isSafeGlobalAccelerator } = require('../shared/defaults');

const HOTKEY_ACTIONS = [
  'recordStart',
  'recordPause',
  'recordStop',
  'toggleMute',
  'toggleFullscreen',
  'takeSnapshot'
];

class HotkeyManager {
  constructor(onTrigger) {
    this.onTrigger = onTrigger;
    this.status = {};
  }

  apply(hotkeysConfig = {}) {
    this.unregisterAll();
    const globalEnabled = Boolean(hotkeysConfig.globalEnabled);
    const seenAccelerators = new Set();
    const nextStatus = {};

    for (const action of HOTKEY_ACTIONS) {
      const raw = hotkeysConfig[action];
      const accel = normalizeAccelerator(raw);

      if (!accel) {
        nextStatus[action] = { accelerator: '', registeredGlobal: false, scope: 'disabled', reason: 'Não configurado' };
        continue;
      }

      if (!globalEnabled) {
        nextStatus[action] = { accelerator: accel, registeredGlobal: false, scope: 'window', reason: 'Ativo na janela/tela cheia' };
        continue;
      }

      if (!isSafeGlobalAccelerator(accel)) {
        nextStatus[action] = {
          accelerator: accel,
          registeredGlobal: false,
          scope: 'window',
          reason: 'Tecla simples ativa na janela/tela cheia (sem capturar outros apps)'
        };
        continue;
      }

      if (seenAccelerators.has(accel)) {
        nextStatus[action] = {
          accelerator: accel,
          registeredGlobal: false,
          scope: 'window',
          reason: 'Tecla compartilhada — processada na janela'
        };
        continue;
      }

      try {
        const ok = globalShortcut.register(accel, () => {
          if (typeof this.onTrigger === 'function') {
            this.onTrigger(action, accel);
          }
        });
        if (ok) {
          seenAccelerators.add(accel);
          nextStatus[action] = { accelerator: accel, registeredGlobal: true, scope: 'global', reason: 'Atalho global ativo' };
        } else {
          nextStatus[action] = {
            accelerator: accel,
            registeredGlobal: false,
            scope: 'window',
            reason: 'Em uso por outro programa — ativo na janela'
          };
        }
      } catch (err) {
        nextStatus[action] = {
          accelerator: accel,
          registeredGlobal: false,
          scope: 'window',
          reason: `Não suportado globalmente (${err.message})`
        };
      }
    }

    this.status = nextStatus;
    return this.status;
  }

  getStatus() {
    return this.status;
  }

  unregisterAll() {
    try {
      globalShortcut.unregisterAll();
    } catch (_) {
      // ignore during early init or teardown
    }
  }
}

module.exports = { HotkeyManager, HOTKEY_ACTIONS };
