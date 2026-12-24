(function () {
  'use strict';

  const MIME_CANDIDATES = [
    'video/webm;codecs=h264,opus',
    'video/webm;codecs=h264',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm'
  ];

  function pickSupportedMimeType(hasAudio) {
    if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
      return '';
    }
    const candidates = hasAudio
      ? MIME_CANDIDATES
      : MIME_CANDIDATES.filter((m) => !m.includes('opus'));
    return candidates.find((mime) => MediaRecorder.isTypeSupported(mime)) || '';
  }

  class RecorderClient {
    constructor(options = {}) {
      this.onStateChange = options.onStateChange || (() => {});
      this.onTimerTick = options.onTimerTick || (() => {});
      this.onError = options.onError || (() => {});

      this.state = 'idle'; // idle | recording | paused | exporting
      this.mediaRecorder = null;
      this.recordingId = null;
      this.writeQueue = Promise.resolve();

      this.startedAt = 0;
      this.pausedAt = 0;
      this.accumulatedPauseMs = 0;
      this.timerInterval = null;
    }

    getElapsedMs() {
      if (!this.startedAt) return 0;
      if (this.state === 'paused' && this.pausedAt) {
        return Math.max(0, this.pausedAt - this.startedAt - this.accumulatedPauseMs);
      }
      return Math.max(0, performance.now() - this.startedAt - this.accumulatedPauseMs);
    }

    startTimer() {
      this.stopTimer();
      this.onTimerTick(this.getElapsedMs());
      this.timerInterval = setInterval(() => {
        this.onTimerTick(this.getElapsedMs());
      }, 250);
    }

    stopTimer() {
      if (this.timerInterval) {
        clearInterval(this.timerInterval);
        this.timerInterval = null;
      }
    }

    setState(nextState, extra = {}) {
      this.state = nextState;
      this.onStateChange({ state: nextState, ...extra });
    }

    async start({ videoStream, audioTrack, recordingSettings }) {
      if (this.state !== 'idle') return null;
      if (!videoStream || videoStream.getVideoTracks().length === 0) {
        throw new Error('Selecione e ative um dispositivo de vídeo antes de gravar.');
      }

      const tracks = [videoStream.getVideoTracks()[0]];
      if (typeof tracks[0].requestFrame === 'function') {
        try {
          tracks[0].requestFrame();
        } catch (_) {}
      }
      const hasAudio = Boolean(audioTrack && audioTrack.readyState === 'live');
      if (hasAudio) tracks.push(audioTrack);

      const combinedStream = new MediaStream(tracks);
      const mimeType = pickSupportedMimeType(hasAudio);
      const quality = recordingSettings?.quality || '1080p';
      const format = recordingSettings?.format || 'mp4';
      const fps = recordingSettings?.fps || 60;
      const outputDir = recordingSettings?.outputDir;

      const { recordingId } = await window.capiview.beginRecording({
        quality,
        format,
        fps,
        outputDir,
        hasAudio,
        mimeType
      });

      this.recordingId = recordingId;
      this.writeQueue = Promise.resolve();
      this.startedAt = performance.now();
      this.pausedAt = 0;
      this.accumulatedPauseMs = 0;

      const recorderOpts = mimeType
        ? { mimeType, videoBitsPerSecond: quality === '1080p' ? 14000000 : quality === '720p' ? 8000000 : 3000000 }
        : {};

      const recorder = new MediaRecorder(combinedStream, recorderOpts);
      this.mediaRecorder = recorder;

      recorder.ondataavailable = (event) => {
        if (!event.data || event.data.size === 0 || !this.recordingId) return;
        const activeId = this.recordingId;
        this.writeQueue = this.writeQueue.then(async () => {
          const buf = await event.data.arrayBuffer();
          await window.capiview.sendRecordingChunk(activeId, new Uint8Array(buf));
        }).catch((err) => {
          this.onError(err);
        });
      };

      recorder.onerror = (event) => {
        this.onError(event.error || new Error('Erro durante a gravação.'));
      };

      recorder.start(1000);
      this.setState('recording', { quality, format });
      this.startTimer();
      return recordingId;
    }

    pause() {
      if (this.state !== 'recording' || !this.mediaRecorder) return false;
      if (this.mediaRecorder.state === 'recording') {
        this.mediaRecorder.pause();
        this.pausedAt = performance.now();
        this.setState('paused');
        this.onTimerTick(this.getElapsedMs());
        return true;
      }
      return false;
    }

    resume() {
      if (this.state !== 'paused' || !this.mediaRecorder) return false;
      if (this.mediaRecorder.state === 'paused') {
        if (this.pausedAt) {
          this.accumulatedPauseMs += performance.now() - this.pausedAt;
          this.pausedAt = 0;
        }
        this.mediaRecorder.resume();
        this.setState('recording');
        return true;
      }
      return false;
    }

    togglePause() {
      if (this.state === 'recording') return this.pause();
      if (this.state === 'paused') return this.resume();
      return false;
    }

    async stop() {
      if ((this.state !== 'recording' && this.state !== 'paused') || !this.mediaRecorder) {
        return null;
      }

      const finalElapsedMs = Math.max(500, Math.round(this.getElapsedMs()));
      const recorder = this.mediaRecorder;
      const activeId = this.recordingId;

      this.stopTimer();
      this.setState('exporting', { percent: 0 });

      try {
        await new Promise((resolve) => {
          if (recorder.state === 'inactive') {
            resolve();
            return;
          }
          recorder.addEventListener('stop', () => resolve(), { once: true });
          recorder.stop();
        });

        await this.writeQueue;
        const result = await window.capiview.finishRecording(activeId, finalElapsedMs);
        return result;
      } finally {
        this.mediaRecorder = null;
        this.recordingId = null;
        this.startedAt = 0;
        this.pausedAt = 0;
        this.accumulatedPauseMs = 0;
        this.setState('idle');
        this.onTimerTick(0);
      }
    }

    async cancel() {
      const activeId = this.recordingId;
      this.stopTimer();
      if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
        try {
          this.mediaRecorder.stop();
        } catch (_) {}
      }
      this.mediaRecorder = null;
      this.recordingId = null;
      this.startedAt = 0;
      this.pausedAt = 0;
      this.accumulatedPauseMs = 0;
      if (activeId) {
        await window.capiview.cancelRecording(activeId);
      }
      this.setState('idle');
      this.onTimerTick(0);
    }
  }

  window.CapiViewRecorderClient = RecorderClient;
})();
