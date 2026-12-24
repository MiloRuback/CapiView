'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { buildRecordingFilename, EXPORT_FORMATS } = require('../shared/defaults');
const { transcodeRecording } = require('./ffmpeg-service');

class RecordingManager {
  constructor() {
    this.sessions = new Map();
  }

  ensureUniqueOutputPath(outputDir, format = 'mp4') {
    fs.mkdirSync(outputDir, { recursive: true });
    const ext = EXPORT_FORMATS[format]?.extension || 'mp4';
    const baseName = buildRecordingFilename('CapiView', format).replace(new RegExp(`\\.${ext}$`), '');

    let candidate = path.join(outputDir, `${baseName}.${ext}`);
    let counter = 1;
    while (fs.existsSync(candidate)) {
      candidate = path.join(outputDir, `${baseName}_${counter}.${ext}`);
      counter += 1;
    }
    return candidate;
  }

  begin({ quality = '1080p', format = 'mp4', fps = 60, outputDir, hasAudio = true, mimeType = '' }) {
    const recordingId = crypto.randomUUID();
    const tempExt = mimeType.includes('mp4') ? 'mp4' : 'webm';
    const tempPath = path.join(os.tmpdir(), `capiview-rec-${recordingId}.${tempExt}`);
    const stream = fs.createWriteStream(tempPath);

    this.sessions.set(recordingId, {
      recordingId,
      tempPath,
      stream,
      quality,
      format,
      fps,
      outputDir,
      hasAudio,
      bytesWritten: 0
    });

    return { recordingId, tempPath };
  }

  appendChunk(recordingId, chunkData) {
    const session = this.sessions.get(recordingId);
    if (!session) {
      throw new Error(`Sessão de gravação inválida: ${recordingId}`);
    }
    const buf = Buffer.isBuffer(chunkData) ? chunkData : Buffer.from(chunkData);
    session.bytesWritten += buf.length;

    return new Promise((resolve, reject) => {
      const ok = session.stream.write(buf, (err) => {
        if (err) reject(err);
      });
      if (ok) {
        resolve(session.bytesWritten);
      } else {
        session.stream.once('drain', () => resolve(session.bytesWritten));
      }
    });
  }

  closeStream(stream) {
    return new Promise((resolve, reject) => {
      if (!stream || stream.closed) {
        resolve();
        return;
      }
      stream.once('error', reject);
      stream.end(() => resolve());
    });
  }

  async finish(recordingId, { durationMs = 1000 } = {}, onProgress) {
    const session = this.sessions.get(recordingId);
    if (!session) {
      throw new Error(`Sessão de gravação não encontrada: ${recordingId}`);
    }
    this.sessions.delete(recordingId);

    try {
      await this.closeStream(session.stream);

      if (!fs.existsSync(session.tempPath) || fs.statSync(session.tempPath).size === 0) {
        throw new Error('Nenhum dado de vídeo foi capturado para exportação.');
      }

      const outputPath = this.ensureUniqueOutputPath(session.outputDir, session.format);
      if (typeof onProgress === 'function') {
        onProgress({ recordingId, stage: 'transcoding', percent: 0 });
      }

      await transcodeRecording(
        {
          inputPath: session.tempPath,
          outputPath,
          quality: session.quality,
          format: session.format,
          fps: session.fps,
          hasAudio: session.hasAudio,
          durationMs
        },
        (percent) => {
          if (typeof onProgress === 'function') {
            onProgress({ recordingId, stage: 'transcoding', percent });
          }
        }
      );

      const stat = fs.statSync(outputPath);
      return {
        recordingId,
        filePath: outputPath,
        fileName: path.basename(outputPath),
        sizeBytes: stat.size,
        durationMs,
        quality: session.quality,
        format: session.format
      };
    } finally {
      this.safeDelete(session.tempPath);
    }
  }

  async cancel(recordingId) {
    const session = this.sessions.get(recordingId);
    if (!session) return false;
    this.sessions.delete(recordingId);
    try {
      await this.closeStream(session.stream);
    } catch (_) {
      // ignore stream close error during cancel
    }
    this.safeDelete(session.tempPath);
    return true;
  }

  async cleanupAll() {
    for (const id of [...this.sessions.keys()]) {
      await this.cancel(id);
    }
  }

  safeDelete(targetPath) {
    try {
      if (targetPath && fs.existsSync(targetPath)) {
        fs.unlinkSync(targetPath);
      }
    } catch (err) {
      console.warn('[RecordingManager] Não foi possível limpar arquivo temporário:', err.message);
    }
  }

  saveSnapshot(outputDir, pngBuffer) {
    fs.mkdirSync(outputDir, { recursive: true });
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
    let filePath = path.join(outputDir, `CapiView_Foto_${stamp}.png`);
    let count = 1;
    while (fs.existsSync(filePath)) {
      filePath = path.join(outputDir, `CapiView_Foto_${stamp}_${count}.png`);
      count += 1;
    }
    const buf = Buffer.isBuffer(pngBuffer) ? pngBuffer : Buffer.from(pngBuffer);
    fs.writeFileSync(filePath, buf);
    return {
      filePath,
      fileName: path.basename(filePath),
      sizeBytes: buf.length
    };
  }

  listRecentFiles(outputDir, limit = 12) {
    try {
      if (!outputDir || !fs.existsSync(outputDir)) return [];
      const allowedExt = new Set(['.mp4', '.mkv', '.webm', '.png']);
      const entries = fs.readdirSync(outputDir, { withFileTypes: true });
      const files = [];

      for (const entry of entries) {
        if (!entry.isFile()) continue;
        const ext = path.extname(entry.name).toLowerCase();
        if (!allowedExt.has(ext)) continue;
        const fullPath = path.join(outputDir, entry.name);
        const stat = fs.statSync(fullPath);
        files.push({
          name: entry.name,
          path: fullPath,
          ext: ext.slice(1),
          sizeBytes: stat.size,
          mtimeMs: stat.mtimeMs
        });
      }

      files.sort((a, b) => b.mtimeMs - a.mtimeMs);
      return files.slice(0, limit);
    } catch (_) {
      return [];
    }
  }
}

module.exports = { RecordingManager };
