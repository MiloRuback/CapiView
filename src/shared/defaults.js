'use strict';

const QUALITY_PROFILES = Object.freeze({
  '1080p': {
    id: '1080p',
    label: '1080p Full HD',
    width: 1920,
    height: 1080,
    crf: 19,
    videoBitrate: '12M',
    audioBitrate: '192k',
    description: 'Máxima nitidez para gameplay (1920×1080)'
  },
  '720p': {
    id: '720p',
    label: '720p HD',
    width: 1280,
    height: 720,
    crf: 20,
    videoBitrate: '6M',
    audioBitrate: '160k',
    description: 'Equilíbrio ideal entre qualidade e tamanho (1280×720)'
  },
  '360p': {
    id: '360p',
    label: '360p Compacto',
    width: 640,
    height: 360,
    crf: 23,
    videoBitrate: '2M',
    audioBitrate: '128k',
    description: 'Arquivos leves e exportação rápida (640×360)'
  }
});

const EXPORT_FORMATS = Object.freeze({
  mp4: {
    id: 'mp4',
    label: 'MP4 (H.264 + AAC)',
    extension: 'mp4',
    description: 'Compatível universalmente (Windows, celulares, editores)'
  },
  mkv: {
    id: 'mkv',
    label: 'MKV (Matroska H.264 + AAC)',
    extension: 'mkv',
    description: 'Container resiliente contra quedas de energia'
  },
  webm: {
    id: 'webm',
    label: 'WebM (VP9/VP8 + Opus)',
    extension: 'webm',
    description: 'Formato aberto leve para web'
  }
});

const PREVIEW_PRESETS = Object.freeze({
  auto: { id: 'auto', label: 'Automático (Melhor suportado pela placa)', width: null, height: null, frameRate: 60 },
  '1080p60': { id: '1080p60', label: '1080p · 60 fps (Baixa Latência)', width: 1920, height: 1080, frameRate: 60 },
  '1080p30': { id: '1080p30', label: '1080p · 30 fps (Placas USB 2.0)', width: 1920, height: 1080, frameRate: 30 },
  '720p60': { id: '720p60', label: '720p · 60 fps (Ultra Fluido)', width: 1280, height: 720, frameRate: 60 },
  '480p60': { id: '480p60', label: '480p · 60 fps (Compatibilidade)', width: 854, height: 480, frameRate: 60 }
});

const DEFAULT_HOTKEYS = Object.freeze({
  globalEnabled: true,
  recordStart: 'F9',
  recordPause: 'F10',
  recordStop: 'F11',
  toggleMute: 'M',
  toggleFullscreen: 'F',
  takeSnapshot: 'F8'
});

function createDefaultSettings(defaultOutputDir = '') {
  return {
    selectedVideoDeviceId: '',
    selectedAudioDeviceId: '',
    selectedAudioOutputId: 'default',
    previewPreset: '1080p60',
    mirrorHorizontal: false,
    volume: 100,
    muted: false,
    linkMonitorVolumeToRecording: false,
    sidebarOpen: true,
    recording: {
      quality: '1080p',
      format: 'mp4',
      fps: 60,
      outputDir: defaultOutputDir
    },
    hotkeys: { ...DEFAULT_HOTKEYS }
  };
}

function mergeSettings(baseDefaults, stored = {}) {
  const safe = stored && typeof stored === 'object' ? stored : {};
  const quality = QUALITY_PROFILES[safe?.recording?.quality] ? safe.recording.quality : baseDefaults.recording.quality;
  const format = EXPORT_FORMATS[safe?.recording?.format] ? safe.recording.format : baseDefaults.recording.format;
  const preset = PREVIEW_PRESETS[safe.previewPreset] ? safe.previewPreset : baseDefaults.previewPreset;
  const volumeNum = Number(safe.volume);

  return {
    ...baseDefaults,
    ...safe,
    previewPreset: preset,
    mirrorHorizontal: Boolean(safe.mirrorHorizontal ?? baseDefaults.mirrorHorizontal),
    volume: Number.isFinite(volumeNum) ? Math.max(0, Math.min(150, Math.round(volumeNum))) : baseDefaults.volume,
    muted: Boolean(safe.muted ?? baseDefaults.muted),
    linkMonitorVolumeToRecording: Boolean(
      safe.linkMonitorVolumeToRecording ?? baseDefaults.linkMonitorVolumeToRecording
    ),
    sidebarOpen: safe.sidebarOpen === undefined ? baseDefaults.sidebarOpen : Boolean(safe.sidebarOpen),
    recording: {
      ...baseDefaults.recording,
      ...(safe.recording && typeof safe.recording === 'object' ? safe.recording : {}),
      quality,
      format,
      fps: [30, 60].includes(Number(safe?.recording?.fps)) ? Number(safe.recording.fps) : baseDefaults.recording.fps,
      outputDir: typeof safe?.recording?.outputDir === 'string' && safe.recording.outputDir.trim()
        ? safe.recording.outputDir.trim()
        : baseDefaults.recording.outputDir
    },
    hotkeys: {
      ...baseDefaults.hotkeys,
      ...(safe.hotkeys && typeof safe.hotkeys === 'object' ? safe.hotkeys : {})
    }
  };
}

/**
 * Normalizes a DOM KeyboardEvent or accelerator string into an Electron-compatible accelerator.
 */
function normalizeAccelerator(input) {
  if (!input || typeof input !== 'string') return '';
  const parts = input
    .split('+')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return '';

  const modifiers = [];
  let key = '';
  const modOrder = ['Ctrl', 'Alt', 'Shift', 'Super'];
  const modMap = {
    control: 'Ctrl',
    ctrl: 'Ctrl',
    commandorcontrol: 'Ctrl',
    cmdorctrl: 'Ctrl',
    alt: 'Alt',
    option: 'Alt',
    shift: 'Shift',
    meta: 'Super',
    super: 'Super',
    win: 'Super'
  };

  const specialKeys = {
    ' ': 'Space',
    spacebar: 'Space',
    space: 'Space',
    escape: 'Escape',
    esc: 'Escape',
    enter: 'Return',
    return: 'Return',
    arrowup: 'Up',
    arrowdown: 'Down',
    arrowleft: 'Left',
    arrowright: 'Right',
    backspace: 'Backspace',
    delete: 'Delete',
    insert: 'Insert',
    home: 'Home',
    end: 'End',
    pageup: 'PageUp',
    pagedown: 'PageDown',
    tab: 'Tab',
    plus: 'Plus'
  };

  for (const part of parts) {
    const lower = part.toLowerCase();
    if (modMap[lower]) {
      const canonical = modMap[lower];
      if (!modifiers.includes(canonical)) modifiers.push(canonical);
    } else if (/^f([1-9]|1[0-9]|2[0-4])$/i.test(part)) {
      key = part.toUpperCase();
    } else if (specialKeys[lower]) {
      key = specialKeys[lower];
    } else if (part.length === 1) {
      key = part.toUpperCase();
    } else {
      key = part[0].toUpperCase() + part.slice(1);
    }
  }

  if (!key) return '';
  const orderedMods = modOrder.filter((m) => modifiers.includes(m));
  return [...orderedMods, key].join('+');
}

function isSafeGlobalAccelerator(accelerator) {
  if (!accelerator) return false;
  if (/^(Ctrl|Alt|Shift|Super)\+/i.test(accelerator)) return true;
  if (/^F([1-9]|1[0-9]|2[0-4])$/i.test(accelerator)) return true;
  if (/^Media(PlayPause|Stop|NextTrack|PreviousTrack)$/i.test(accelerator)) return true;
  return false;
}

function buildRecordingFilename(prefix = 'CapiView', format = 'mp4', date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate())
  ].join('-') + '_' + [
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds())
  ].join('-');
  const ext = EXPORT_FORMATS[format]?.extension || 'mp4';
  return `${prefix}_${stamp}.${ext}`;
}

module.exports = {
  QUALITY_PROFILES,
  EXPORT_FORMATS,
  PREVIEW_PRESETS,
  DEFAULT_HOTKEYS,
  createDefaultSettings,
  mergeSettings,
  normalizeAccelerator,
  isSafeGlobalAccelerator,
  buildRecordingFilename
};
