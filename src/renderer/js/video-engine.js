(function () {
  'use strict';

  class VideoEngine {
    constructor(videoEl, options = {}) {
      this.videoEl = videoEl;
      this.onTelemetry = options.onTelemetry || (() => {});
      this.onDevicesChanged = options.onDevicesChanged || (() => {});
      this.onStatusChange = options.onStatusChange || (() => {});

      this.stream = null;
      this.activeDeviceId = '';
      this.isSimulation = false;
      this.simulationTimer = null;
      this.simulationCanvas = null;

      this.frameCounter = 0;
      this.lastFpsCheck = performance.now();
      this.currentFps = 0;
      this.vfcHandle = null;
      this.deviceChangeDebounce = null;
    }

    initDeviceWatcher() {
      if (navigator.mediaDevices?.addEventListener) {
        navigator.mediaDevices.addEventListener('devicechange', () => {
          clearTimeout(this.deviceChangeDebounce);
          this.deviceChangeDebounce = setTimeout(async () => {
            const devices = await this.enumerateDevices();
            this.onDevicesChanged(devices);
          }, 300);
        });
      }
    }

    async enumerateDevices() {
      if (!navigator.mediaDevices?.enumerateDevices) {
        return { videoDevices: [], audioDevices: [], audioOutputDevices: [] };
      }
      const all = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = all
        .filter((d) => d.kind === 'videoinput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          groupId: d.groupId,
          label: d.label || `Dispositivo de Vídeo USB ${idx + 1}`
        }));

      const audioDevices = all
        .filter((d) => d.kind === 'audioinput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          groupId: d.groupId,
          label: d.label || `Entrada de Áudio ${idx + 1}`
        }));

      const audioOutputDevices = all
        .filter((d) => d.kind === 'audiooutput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          groupId: d.groupId,
          label: d.label || `Saída de Áudio ${idx + 1}`
        }));

      return { videoDevices, audioDevices, audioOutputDevices };
    }

    buildVideoConstraints(deviceId, presetId) {
      const presets = window.capiview.constants.PREVIEW_PRESETS;
      const preset = presets[presetId] || presets.auto;

      const constraints = {
        deviceId: { exact: deviceId },
        resizeMode: 'none'
      };

      if (preset.width && preset.height) {
        constraints.width = { ideal: preset.width };
        constraints.height = { ideal: preset.height };
      } else {
        constraints.width = { ideal: 1920 };
        constraints.height = { ideal: 1080 };
      }

      if (preset.frameRate) {
        constraints.frameRate = { ideal: preset.frameRate };
      }

      return constraints;
    }

    async startCapture(deviceId, presetId = '1080p60') {
      this.stopCapture();

      if (!deviceId) {
        this.onStatusChange({ active: false, mode: 'idle', message: 'Nenhum dispositivo selecionado' });
        return null;
      }

      const constraints = this.buildVideoConstraints(deviceId, presetId);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: constraints,
          audio: false
        });

        this.stream = stream;
        this.activeDeviceId = deviceId;
        this.isSimulation = false;

        this.attachStreamToVideo(stream);
        this.startTelemetryLoop();

        const track = stream.getVideoTracks()[0];
        const settings = track?.getSettings ? track.getSettings() : {};
        this.onStatusChange({
          active: true,
          mode: 'usb',
          deviceId,
          label: track?.label || 'Dispositivo USB',
          width: settings.width || 0,
          height: settings.height || 0
        });

        return stream;
      } catch (err) {
        this.onStatusChange({
          active: false,
          mode: 'error',
          message: `Não foi possível abrir o dispositivo: ${err.message || err.name}`
        });
        throw err;
      }
    }

    startSimulation(presetId = '1080p60') {
      this.stopCapture();

      const presets = window.capiview.constants.PREVIEW_PRESETS;
      const preset = presets[presetId] || presets['1080p60'];
      const width = preset.width || 1280;
      const height = preset.height || 720;
      const fps = preset.frameRate || 60;

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { alpha: false });
      this.simulationCanvas = canvas;

      // Pre-render static background layers once for smooth 60fps rendering with minimal CPU
      const bgCanvas = document.createElement('canvas');
      bgCanvas.width = width;
      bgCanvas.height = height;
      const bg = bgCanvas.getContext('2d', { alpha: false });

      const grad = bg.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#121826');
      grad.addColorStop(0.55, '#1B253B');
      grad.addColorStop(1, '#102A2A');
      bg.fillStyle = grad;
      bg.fillRect(0, 0, width, height);

      bg.strokeStyle = 'rgba(255,255,255,0.05)';
      bg.lineWidth = 1;
      const step = Math.round(width / 16);
      for (let x = step; x < width; x += step) {
        bg.beginPath();
        bg.moveTo(x, 0);
        bg.lineTo(x, height);
        bg.stroke();
      }
      for (let y = step; y < height; y += step) {
        bg.beginPath();
        bg.moveTo(0, y);
        bg.lineTo(width, y);
        bg.stroke();
      }

      const barColors = ['#E09145', '#3EC9A7', '#38BDF8', '#F43F5E', '#A855F7', '#FACC15'];
      const barW = Math.floor((width * 0.6) / barColors.length);
      const startX = Math.floor(width * 0.2);
      barColors.forEach((col, i) => {
        bg.fillStyle = col;
        bg.fillRect(startX + i * barW, Math.round(height * 0.08), barW - 4, Math.round(height * 0.025));
      });

      bg.textAlign = 'center';
      bg.fillStyle = '#F3F5F8';
      bg.font = `700 ${Math.round(height * 0.058)}px "Segoe UI", sans-serif`;
      bg.fillText('CAPIVIEW · MODO SIMULAÇÃO HDMI / SWITCH', width / 2, height * 0.34);

      bg.fillStyle = '#E09145';
      bg.font = `600 ${Math.round(height * 0.034)}px "Segoe UI", sans-serif`;
      bg.fillText('ORIENTAÇÃO ORIGINAL (SEM ESPELHAMENTO) · TEXTO 100% LEGÍVEL', width / 2, height * 0.44);

      bg.fillStyle = 'rgba(224, 145, 69, 0.22)';
      bg.fillRect(width * 0.05, height * 0.42, width * 0.13, height * 0.12);
      bg.fillStyle = '#E09145';
      bg.font = `700 ${Math.round(height * 0.026)}px "Segoe UI", sans-serif`;
      bg.fillText('ESQUERDA (L)', width * 0.115, height * 0.49);

      bg.fillStyle = 'rgba(56, 189, 248, 0.22)';
      bg.fillRect(width * 0.82, height * 0.42, width * 0.13, height * 0.12);
      bg.fillStyle = '#38BDF8';
      bg.fillText('DIREITA (R)', width * 0.885, height * 0.49);

      let tick = 0;
      const drawFrame = () => {
        if (!this.isSimulation) return;
        tick += 1;
        const w = canvas.width;
        const h = canvas.height;

        ctx.drawImage(bgCanvas, 0, 0);

        const progress = (tick % 120) / 120;
        const xPos = startX + Math.sin(progress * Math.PI * 2) * (w * 0.24) + (w * 0.3);
        const yPos = h * 0.72 + Math.cos(progress * Math.PI * 4) * (h * 0.05);

        ctx.fillStyle = 'rgba(62, 201, 167, 0.18)';
        ctx.beginPath();
        ctx.arc(xPos, yPos, Math.round(h * 0.055), 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#3EC9A7';
        ctx.beginPath();
        ctx.arc(xPos, yPos, Math.round(h * 0.028), 0, Math.PI * 2);
        ctx.fill();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#9CA6B8';
        ctx.font = `500 ${Math.round(h * 0.027)}px Consolas, monospace`;
        ctx.fillText(
          `${w}×${h} · ALVO ${fps} FPS · FRAME #${String(tick).padStart(5, '0')} · BAIXA LATÊNCIA`,
          w / 2,
          h * 0.53
        );
      };

      this.isSimulation = true;
      drawFrame();
      const stream = canvas.captureStream(fps);
      this.simulationTimer = setInterval(drawFrame, Math.max(16, Math.round(1000 / fps)));
      this.stream = stream;
      this.activeDeviceId = '__simulation__';

      this.attachStreamToVideo(stream);
      this.startTelemetryLoop();

      this.onStatusChange({
        active: true,
        mode: 'simulation',
        deviceId: '__simulation__',
        label: 'Sinal de Teste HDMI (Simulação)',
        width,
        height
      });

      return stream;
    }

    attachStreamToVideo(stream) {
      this.videoEl.srcObject = stream;
      this.videoEl.muted = true; // Audio is routed through Web Audio API for interactive volume control
      const playPromise = this.videoEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    }

    setMirror(enabled) {
      this.videoEl.style.transform = enabled ? 'scaleX(-1)' : 'none';
    }

    startTelemetryLoop() {
      this.stopTelemetryLoop();
      this.frameCounter = 0;
      this.lastFpsCheck = performance.now();

      if (typeof this.videoEl.requestVideoFrameCallback === 'function') {
        const onFrame = (now) => {
          if (!this.stream) return;
          this.frameCounter += 1;
          const elapsed = now - this.lastFpsCheck;
          if (elapsed >= 750) {
            this.currentFps = Math.round((this.frameCounter * 1000) / elapsed);
            this.frameCounter = 0;
            this.lastFpsCheck = now;
            this.onTelemetry({
              width: this.videoEl.videoWidth || 0,
              height: this.videoEl.videoHeight || 0,
              fps: this.currentFps
            });
          }
          this.vfcHandle = this.videoEl.requestVideoFrameCallback(onFrame);
        };
        this.vfcHandle = this.videoEl.requestVideoFrameCallback(onFrame);
      }
    }

    stopTelemetryLoop() {
      if (this.vfcHandle !== null && typeof this.videoEl.cancelVideoFrameCallback === 'function') {
        this.videoEl.cancelVideoFrameCallback(this.vfcHandle);
      }
      this.vfcHandle = null;
    }

    captureSnapshotPngBlob() {
      const w = this.videoEl.videoWidth;
      const h = this.videoEl.videoHeight;
      if (!w || !h) return Promise.resolve(null);

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (this.videoEl.style.transform === 'scaleX(-1)') {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(this.videoEl, 0, 0, w, h);

      return new Promise((resolve) => {
        canvas.toBlob(async (blob) => {
          if (!blob) {
            resolve(null);
            return;
          }
          resolve(new Uint8Array(await blob.arrayBuffer()));
        }, 'image/png');
      });
    }

    stopCapture() {
      this.isSimulation = false;
      if (this.simulationTimer) {
        clearInterval(this.simulationTimer);
        this.simulationTimer = null;
      }
      this.stopTelemetryLoop();

      if (this.stream) {
        for (const track of this.stream.getTracks()) {
          track.stop();
        }
        this.stream = null;
      }
      this.videoEl.srcObject = null;
      this.activeDeviceId = '';
      this.onTelemetry({ width: 0, height: 0, fps: 0 });
    }
  }

  window.CapiViewVideoEngine = VideoEngine;
})();
