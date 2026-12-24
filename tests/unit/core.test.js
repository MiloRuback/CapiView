import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const {
  QUALITY_PROFILES,
  createDefaultSettings,
  mergeSettings,
  normalizeAccelerator,
  isSafeGlobalAccelerator,
  buildRecordingFilename
} = require('../../src/shared/defaults');
const { findBestMatchingAudioDevice } = require('../../src/shared/device-pairing');
const { SettingsStore } = require('../../src/main/settings-store');
const { resolveFfmpegPath, buildFfmpegArgs, parseTimeToMs } = require('../../src/main/ffmpeg-service');

describe('defaults & configuration schema', () => {
  it('defaults mirrorHorizontal to false and mp4 / 1080p quality', () => {
    const def = createDefaultSettings('C:\\Videos\\CapiView');
    expect(def.mirrorHorizontal).toBe(false);
    expect(def.recording.quality).toBe('1080p');
    expect(def.recording.format).toBe('mp4');
    expect(def.hotkeys.recordStart).toBe('F9');
    expect(def.hotkeys.recordPause).toBe('F10');
    expect(def.hotkeys.recordStop).toBe('F11');
  });

  it('clamps volume and rejects unknown quality/format safely', () => {
    const def = createDefaultSettings('C:\\Videos\\CapiView');
    const merged = mergeSettings(def, {
      volume: 250,
      recording: { quality: '999p', format: 'avi', fps: 99 }
    });
    expect(merged.volume).toBe(150);
    expect(merged.recording.quality).toBe('1080p');
    expect(merged.recording.format).toBe('mp4');
    expect(merged.recording.fps).toBe(60);
  });

  it('normalizes keyboard accelerators and classifies safe global hotkeys', () => {
    expect(normalizeAccelerator('ctrl+shift+r')).toBe('Ctrl+Shift+R');
    expect(normalizeAccelerator('f9')).toBe('F9');
    expect(normalizeAccelerator('m')).toBe('M');
    expect(isSafeGlobalAccelerator('F9')).toBe(true);
    expect(isSafeGlobalAccelerator('Ctrl+Shift+R')).toBe(true);
    expect(isSafeGlobalAccelerator('M')).toBe(false);
  });

  it('builds deterministic formatted filenames with expected extension', () => {
    const date = new Date(2026, 11, 24, 18, 5, 9);
    expect(buildRecordingFilename('CapiView', 'mp4', date)).toBe('CapiView_2026-12-24_18-05-09.mp4');
    expect(buildRecordingFilename('CapiView', 'mkv', date)).toBe('CapiView_2026-12-24_18-05-09.mkv');
  });
});

describe('USB video + audio device pairing', () => {
  it('matches by exact USB composite groupId first', () => {
    const video = { deviceId: 'vid-1', groupId: 'usb-grp-42', label: 'USB3.0 Capture' };
    const audios = [
      { deviceId: 'mic-1', groupId: 'int-1', label: 'Microfone Array (Realtek)' },
      { deviceId: 'aud-1', groupId: 'usb-grp-42', label: 'Digital Audio Interface (USB3.0 Capture)' }
    ];
    expect(findBestMatchingAudioDevice(video, audios)).toBe('aud-1');
  });

  it('matches by capture keywords and avoids laptop built-in microphone when groupId differs', () => {
    const video = { deviceId: 'vid-1', groupId: 'grp-a', label: 'Elgato Cam Link HDMI' };
    const audios = [
      { deviceId: 'mic-1', groupId: 'grp-b', label: 'Microfone Realtek High Definition' },
      { deviceId: 'aud-2', groupId: 'grp-c', label: 'Digital Audio Interface (HDMI Capture)' }
    ];
    expect(findBestMatchingAudioDevice(video, audios)).toBe('aud-2');
  });
});

describe('SettingsStore atomic persistence', () => {
  let tmpDir;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'capiview-store-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('persists and reloads custom recording settings and hotkeys', () => {
    const store = new SettingsStore(tmpDir, path.join(tmpDir, 'Videos'));
    store.update({
      volume: 65,
      recording: { quality: '720p', format: 'mp4', outputDir: path.join(tmpDir, 'Custom') },
      hotkeys: { recordStart: 'Ctrl+F9' }
    });

    const reloaded = new SettingsStore(tmpDir, path.join(tmpDir, 'Videos'));
    const all = reloaded.getAll();
    expect(all.volume).toBe(65);
    expect(all.recording.quality).toBe('720p');
    expect(all.recording.outputDir).toBe(path.join(tmpDir, 'Custom'));
    expect(all.hotkeys.recordStart).toBe('Ctrl+F9');
  });
});

describe('FFmpeg service & quality profiles', () => {
  it('resolves valid ffmpeg-static binary on disk', () => {
    const binPath = resolveFfmpegPath();
    expect(fs.existsSync(binPath)).toBe(true);
  });

  it('generates exact FFmpeg scaling args for 1080p, 720p, and 360p MP4', () => {
    for (const q of ['1080p', '720p', '360p']) {
      const args = buildFfmpegArgs({
        inputPath: 'in.webm',
        outputPath: `out_${q}.mp4`,
        quality: q,
        format: 'mp4',
        fps: 60,
        hasAudio: true
      });
      const expectedHeight = QUALITY_PROFILES[q].height;
      expect(args).toContain(`scale=-2:${expectedHeight}:flags=lanczos`);
      expect(args).toContain('libx264');
      expect(args).toContain('aac');
      expect(args).toContain('+faststart');
    }
  });

  it('parses FFmpeg stderr time progress cleanly', () => {
    expect(parseTimeToMs('frame=  60 fps=60 time=00:00:02.50 bitrate=1200kbits/s')).toBe(2500);
  });
});
