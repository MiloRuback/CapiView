(function () {
  'use strict';

  class AudioEngine {
    constructor(options = {}) {
      this.onLevel = options.onLevel || (() => {});
      this.onAudioStatus = options.onAudioStatus || (() => {});

      this.audioCtx = null;
      this.sourceNode = null;
      this.analyserNode = null;
      this.monitorGainNode = null;
      this.recordGainNode = null;
      this.recordDestNode = null;
      this.rawStream = null;
      this.simOscillators = null;

      this.volume = 100;
      this.muted = false;
      this.linkMonitorToRecording = false;
      this.outputDeviceId = 'default';
      this.levelRaf = null;
      this.dataArray = null;
    }

    ensureContext() {
      if (!this.audioCtx) {
        this.audioCtx = new AudioContext({ latencyHint: 'interactive' });
        this.analyserNode = this.audioCtx.createAnalyser();
        this.analyserNode.fftSize = 256;
        this.analyserNode.smoothingTimeConstant = 0.72;
        this.dataArray = new Uint8Array(this.analyserNode.frequencyBinCount);

        this.monitorGainNode = this.audioCtx.createGain();
        this.recordGainNode = this.audioCtx.createGain();
        this.recordDestNode = this.audioCtx.createMediaStreamDestination();

        this.analyserNode.connect(this.monitorGainNode);
        this.monitorGainNode.connect(this.audioCtx.destination);

        this.analyserNode.connect(this.recordGainNode);
        this.recordGainNode.connect(this.recordDestNode);

        this.applyGains();
      }
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      return this.audioCtx;
    }

    async setOutputDevice(outputDeviceId = 'default') {
      this.outputDeviceId = outputDeviceId || 'default';
      if (this.audioCtx && typeof this.audioCtx.setSinkId === 'function') {
        try {
          await this.audioCtx.setSinkId(this.outputDeviceId === 'default' ? '' : this.outputDeviceId);
        } catch (err) {
          console.warn('[AudioEngine] Falha ao trocar saída de áudio:', err.message);
        }
      }
    }

    setVolume(volumePercent) {
      const clamped = Math.max(0, Math.min(150, Math.round(Number(volumePercent) || 0)));
      this.volume = clamped;
      this.applyGains();
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      this.applyGains();
    }

    setLinkMonitorToRecording(linked) {
      this.linkMonitorToRecording = Boolean(linked);
      this.applyGains();
    }

    applyGains() {
      if (!this.audioCtx || !this.monitorGainNode || !this.recordGainNode) return;
      const now = this.audioCtx.currentTime;
      const monitorLinear = this.muted ? 0 : this.volume / 100;
      const recordLinear = this.linkMonitorToRecording ? monitorLinear : 1.0;

      this.monitorGainNode.gain.setTargetAtTime(monitorLinear, now, 0.015);
      this.recordGainNode.gain.setTargetAtTime(recordLinear, now, 0.015);
    }

    async connectInputDevice(deviceId) {
      this.disconnectSource();

      if (!deviceId || deviceId === '__none__') {
        this.onAudioStatus({ active: false, label: 'Áudio desativado' });
        return;
      }

      const ctx = this.ensureContext();
      await this.setOutputDevice(this.outputDeviceId);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: false,
          audio: {
            deviceId: { exact: deviceId },
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
            channelCount: { ideal: 2 },
            sampleRate: { ideal: 48000 }
          }
        });

        this.rawStream = stream;
        this.sourceNode = ctx.createMediaStreamSource(stream);
        this.sourceNode.connect(this.analyserNode);

        const track = stream.getAudioTracks()[0];
        this.onAudioStatus({ active: true, label: track?.label || 'Áudio USB ativo' });
        this.startLevelMeter();
      } catch (err) {
        this.onAudioStatus({ active: false, label: `Erro no áudio: ${err.message}` });
      }
    }

    startSimulationAudio() {
      this.disconnectSource();
      const ctx = this.ensureContext();

      // Gentle low-level cozy ambient chord so volume slider & VU meter visibly/audibly respond
      const masterSimGain = ctx.createGain();
      masterSimGain.gain.value = 0.04;
      masterSimGain.connect(this.analyserNode);

      const freqs = [261.63, 329.63, 392.0]; // C major soft triad
      const oscs = freqs.map((f) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = f;
        osc.connect(masterSimGain);
        osc.start();
        return osc;
      });

      this.simOscillators = { oscs, masterSimGain };
      this.onAudioStatus({ active: true, label: 'Áudio de Teste (Simulação)' });
      this.startLevelMeter();
    }

    getRecordingAudioTrack() {
      if (!this.recordDestNode) return null;
      const tracks = this.recordDestNode.stream.getAudioTracks();
      return tracks[0] || null;
    }

    hasActiveInput() {
      return Boolean(this.rawStream || this.simOscillators);
    }

    startLevelMeter() {
      this.stopLevelMeter();
      const tick = () => {
        if (!this.analyserNode || !this.dataArray || (!this.rawStream && !this.simOscillators)) {
          this.onLevel(0);
          return;
        }
        this.analyserNode.getByteTimeDomainData(this.dataArray);
        let sumSq = 0;
        for (let i = 0; i < this.dataArray.length; i += 1) {
          const centered = (this.dataArray[i] - 128) / 128;
          sumSq += centered * centered;
        }
        const rms = Math.sqrt(sumSq / this.dataArray.length);
        const scaled = this.muted ? 0 : Math.min(100, Math.round(rms * 240 * (this.volume / 100)));
        this.onLevel(scaled);
        this.levelRaf = requestAnimationFrame(tick);
      };
      this.levelRaf = requestAnimationFrame(tick);
    }

    stopLevelMeter() {
      if (this.levelRaf !== null) {
        cancelAnimationFrame(this.levelRaf);
        this.levelRaf = null;
      }
      this.onLevel(0);
    }

    disconnectSource() {
      this.stopLevelMeter();

      if (this.sourceNode) {
        try {
          this.sourceNode.disconnect();
        } catch (_) {}
        this.sourceNode = null;
      }
      if (this.rawStream) {
        for (const track of this.rawStream.getTracks()) {
          track.stop();
        }
        this.rawStream = null;
      }
      if (this.simOscillators) {
        for (const osc of this.simOscillators.oscs) {
          try {
            osc.stop();
            osc.disconnect();
          } catch (_) {}
        }
        try {
          this.simOscillators.masterSimGain.disconnect();
        } catch (_) {}
        this.simOscillators = null;
      }
    }
  }

  window.CapiViewAudioEngine = AudioEngine;
})();
