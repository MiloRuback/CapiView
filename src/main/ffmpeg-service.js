'use strict';

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { QUALITY_PROFILES, EXPORT_FORMATS } = require('../shared/defaults');

function resolveFfmpegPath() {
  const raw = require('ffmpeg-static');
  if (!raw) {
    throw new Error('Binário FFmpeg não encontrado via ffmpeg-static.');
  }
  const unpacked = raw.includes('app.asar')
    ? raw.replace('app.asar', 'app.asar.unpacked')
    : raw;

  if (fs.existsSync(unpacked)) return unpacked;
  if (fs.existsSync(raw)) return raw;
  throw new Error(`FFmpeg não encontrado em ${unpacked}`);
}

function buildFfmpegArgs({
  inputPath,
  outputPath,
  quality = '1080p',
  format = 'mp4',
  fps = 60,
  hasAudio = true
}) {
  const profile = QUALITY_PROFILES[quality] || QUALITY_PROFILES['1080p'];
  const exportFmt = EXPORT_FORMATS[format] || EXPORT_FORMATS.mp4;
  const targetFps = [30, 60].includes(Number(fps)) ? Number(fps) : 60;

  const args = [
    '-y',
    '-hide_banner',
    '-loglevel', 'info',
    '-fflags', '+genpts',
    '-i', inputPath,
    '-vf', `scale=-2:${profile.height}:flags=lanczos`,
    '-fps_mode', 'cfr',
    '-r', String(targetFps)
  ];

  if (exportFmt.id === 'webm') {
    args.push(
      '-c:v', 'libvpx',
      '-deadline', 'realtime',
      '-cpu-used', '4',
      '-crf', String(profile.crf),
      '-b:v', profile.videoBitrate
    );
    if (hasAudio) {
      args.push('-c:a', 'libopus', '-b:a', profile.audioBitrate, '-ac', '2', '-ar', '48000');
    } else {
      args.push('-an');
    }
  } else {
    args.push(
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-crf', String(profile.crf),
      '-pix_fmt', 'yuv420p',
      '-profile:v', 'high',
      '-level', '4.2'
    );
    if (hasAudio) {
      args.push('-c:a', 'aac', '-b:a', profile.audioBitrate, '-ac', '2', '-ar', '48000');
    } else {
      args.push('-an');
    }
    if (exportFmt.id === 'mp4') {
      args.push('-movflags', '+faststart');
    }
  }

  args.push(outputPath);
  return args;
}

function parseTimeToMs(timeStr) {
  const match = /time=(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(timeStr);
  if (!match) return null;
  const hours = Number(match[1]);
  const mins = Number(match[2]);
  const secs = Number(match[3]);
  return Math.round(((hours * 3600) + (mins * 60) + secs) * 1000);
}

function transcodeRecording(options, onProgress) {
  const ffmpegBin = resolveFfmpegPath();
  const args = buildFfmpegArgs(options);
  const expectedDurationMs = Math.max(500, Number(options.durationMs) || 1000);

  return new Promise((resolve, reject) => {
    const proc = spawn(ffmpegBin, args, { windowsHide: true });
    let stderrLog = '';

    proc.stderr.on('data', (chunk) => {
      const text = chunk.toString('utf8');
      stderrLog += text;
      if (stderrLog.length > 12000) {
        stderrLog = stderrLog.slice(-12000);
      }

      const encodedMs = parseTimeToMs(text);
      if (encodedMs !== null && typeof onProgress === 'function') {
        const pct = Math.min(99, Math.max(1, Math.round((encodedMs / expectedDurationMs) * 100)));
        onProgress(pct);
      }
    });

    proc.on('error', (err) => {
      reject(new Error(`Erro ao iniciar FFmpeg: ${err.message}`));
    });

    proc.on('close', (code) => {
      if (code === 0 && fs.existsSync(options.outputPath)) {
        if (typeof onProgress === 'function') onProgress(100);
        resolve(options.outputPath);
      } else {
        // Fallback: if audio stream wasn't actually present in temp container, retry without audio
        if (options.hasAudio && /matches no streams|Stream specifier .* matches no streams|does not contain any stream/i.test(stderrLog)) {
          transcodeRecording({ ...options, hasAudio: false }, onProgress)
            .then(resolve)
            .catch(reject);
          return;
        }
        reject(new Error(`FFmpeg encerrou com código ${code}. Detalhes: ${stderrLog.slice(-800)}`));
      }
    });
  });
}

function inspectMediaFile(filePath) {
  const ffmpegBin = resolveFfmpegPath();
  return new Promise((resolve, reject) => {
    const proc = spawn(ffmpegBin, ['-hide_banner', '-i', filePath], { windowsHide: true });
    let stderr = '';
    proc.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });
    proc.on('error', reject);
    proc.on('close', () => {
      resolve(stderr);
    });
  });
}

module.exports = {
  resolveFfmpegPath,
  buildFfmpegArgs,
  parseTimeToMs,
  transcodeRecording,
  inspectMediaFile
};
