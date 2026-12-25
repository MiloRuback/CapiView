(function () {
  'use strict';

  const api = window.capiview;

  const dom = {
    appRoot: document.getElementById('appRoot'),
    btnMenuToggle: document.getElementById('btnMenuToggle'),
    btnOpenSettings: document.getElementById('btnOpenSettings'),
    btnSidebarToggle: document.getElementById('btnSidebarToggle'),
    btnWinMin: document.getElementById('btnWinMin'),
    btnWinMax: document.getElementById('btnWinMax'),
    btnWinClose: document.getElementById('btnWinClose'),

    streamStatusPill: document.getElementById('streamStatusPill'),
    streamStatusText: document.getElementById('streamStatusText'),
    orientationBadge: document.getElementById('orientationBadge'),
    headerRecBadge: document.getElementById('headerRecBadge'),
    headerRecText: document.getElementById('headerRecText'),

    videoStage: document.getElementById('videoStage'),
    previewVideo: document.getElementById('previewVideo'),
    stageEmptyState: document.getElementById('stageEmptyState'),
    emptyDeviceHint: document.getElementById('emptyDeviceHint'),
    btnEmptyRefresh: document.getElementById('btnEmptyRefresh'),
    btnEmptySimulation: document.getElementById('btnEmptySimulation'),

    fullscreenTopHud: document.getElementById('fullscreenTopHud'),
    hudStreamMeta: document.getElementById('hudStreamMeta'),
    hudVideoSelect: document.getElementById('hudVideoSelect'),
    btnHudSettings: document.getElementById('btnHudSettings'),
    btnHudExitFullscreen: document.getElementById('btnHudExitFullscreen'),
    fullscreenRecPill: document.getElementById('fullscreenRecPill'),
    fullscreenRecText: document.getElementById('fullscreenRecText'),

    exportProgressBanner: document.getElementById('exportProgressBanner'),
    exportBannerLabel: document.getElementById('exportBannerLabel'),
    exportBannerPct: document.getElementById('exportBannerPct'),
    exportBannerFill: document.getElementById('exportBannerFill'),

    controlDock: document.getElementById('controlDock'),
    btnRecStart: document.getElementById('btnRecStart'),
    btnRecPause: document.getElementById('btnRecPause'),
    btnRecStop: document.getElementById('btnRecStop'),
    pauseBtnIcon: document.getElementById('pauseBtnIcon'),
    pauseBtnLabel: document.getElementById('pauseBtnLabel'),
    badgeKeyStart: document.getElementById('badgeKeyStart'),
    badgeKeyPause: document.getElementById('badgeKeyPause'),
    badgeKeyStop: document.getElementById('badgeKeyStop'),
    recTimer: document.getElementById('recTimer'),
    recQualityTag: document.getElementById('recQualityTag'),

    btnMute: document.getElementById('btnMute'),
    iconVolumeOn: document.getElementById('iconVolumeOn'),
    iconVolumeMuted: document.getElementById('iconVolumeMuted'),
    volumeSlider: document.getElementById('volumeSlider'),
    volumeValue: document.getElementById('volumeValue'),
    vuMeterFill: document.getElementById('vuMeterFill'),

    btnSnapshot: document.getElementById('btnSnapshot'),
    btnFullscreen: document.getElementById('btnFullscreen'),
    fullscreenBtnLabel: document.getElementById('fullscreenBtnLabel'),

    sidePanel: document.getElementById('sidePanel'),
    btnRefreshDevices: document.getElementById('btnRefreshDevices'),
    videoDeviceSelect: document.getElementById('videoDeviceSelect'),
    btnToggleSimulation: document.getElementById('btnToggleSimulation'),
    videoDriverHint: document.getElementById('videoDriverHint'),
    btnAutoPairAudio: document.getElementById('btnAutoPairAudio'),
    audioDeviceSelect: document.getElementById('audioDeviceSelect'),
    audioStatusLabel: document.getElementById('audioStatusLabel'),
    previewPresetSelect: document.getElementById('previewPresetSelect'),
    chkMirrorHorizontal: document.getElementById('chkMirrorHorizontal'),
    btnQuickSettings: document.getElementById('btnQuickSettings'),
    summaryQualityFormat: document.getElementById('summaryQualityFormat'),
    summaryHotkeys: document.getElementById('summaryHotkeys'),
    summaryOutputDir: document.getElementById('summaryOutputDir'),
    btnOpenOutputFolderSide: document.getElementById('btnOpenOutputFolderSide'),
    btnRefreshFiles: document.getElementById('btnRefreshFiles'),
    recentFilesList: document.getElementById('recentFilesList'),

    settingsModal: document.getElementById('settingsModal'),
    btnCloseSettings: document.getElementById('btnCloseSettings'),
    btnResetSettings: document.getElementById('btnResetSettings'),
    btnDoneSettings: document.getElementById('btnDoneSettings'),
    qualityCardGroup: document.getElementById('qualityCardGroup'),
    cfgExportFormat: document.getElementById('cfgExportFormat'),
    cfgRecordingFps: document.getElementById('cfgRecordingFps'),
    cfgOutputDir: document.getElementById('cfgOutputDir'),
    btnChooseFolder: document.getElementById('btnChooseFolder'),
    btnOpenFolderModal: document.getElementById('btnOpenFolderModal'),
    cfgGlobalHotkeys: document.getElementById('cfgGlobalHotkeys'),
    cfgAudioOutput: document.getElementById('cfgAudioOutput'),
    cfgLinkMonitorVolume: document.getElementById('cfgLinkMonitorVolume'),
    toastContainer: document.getElementById('toastContainer')
  };

  let settings = null;
  let hotkeyStatus = {};
  let devices = { videoDevices: [], audioDevices: [], audioOutputDevices: [] };
  let capturingHotkeyAction = null;
  let isStageFullscreen = false;
  let hudHideTimer = null;
  const HUD_AUTO_HIDE_DELAY_MS = 2500;

  const videoEngine = new window.CapiViewVideoEngine(dom.previewVideo, {
    onTelemetry: (meta) => {
      if (!videoEngine.stream) return;
      const modePrefix = videoEngine.isSimulation ? 'Simulação' : 'USB';
      const label = meta.width && meta.height
        ? `${modePrefix} · ${meta.width}×${meta.height}${meta.fps ? ` @ ${meta.fps} fps` : ''}`
        : `${modePrefix} conectado`;
      dom.streamStatusText.textContent = label;
      dom.hudStreamMeta.textContent = label;
    },
    onDevicesChanged: async (nextDevices) => {
      devices = nextDevices;
      renderDeviceLists();
    },
    onStatusChange: (status) => {
      dom.streamStatusPill.classList.remove('status-live', 'status-sim');
      if (status.active) {
        dom.stageEmptyState.classList.add('hidden');
        dom.streamStatusPill.classList.add(status.mode === 'simulation' ? 'status-sim' : 'status-live');
        dom.streamStatusText.textContent = status.label;
        dom.hudStreamMeta.textContent = status.label;
        dom.btnToggleSimulation.classList.toggle('active', status.mode === 'simulation');
      } else {
        dom.stageEmptyState.classList.remove('hidden');
        dom.streamStatusText.textContent = status.message || 'Aguardando dispositivo';
        dom.hudStreamMeta.textContent = 'Sem sinal';
        dom.btnToggleSimulation.classList.remove('active');
      }
    }
  });

  const audioEngine = new window.CapiViewAudioEngine({
    onLevel: (pct) => {
      dom.vuMeterFill.style.width = `${pct}%`;
    },
    onAudioStatus: (status) => {
      dom.audioStatusLabel.textContent = status.label;
    }
  });

  const recorderClient = new window.CapiViewRecorderClient({
    onStateChange: ({ state }) => updateRecordingUi(state),
    onTimerTick: (ms) => {
      const formatted = formatDuration(ms);
      dom.recTimer.textContent = formatted;
      dom.headerRecText.textContent = recorderClient.state === 'paused' ? `PAUSADO ${formatted}` : `REC ${formatted}`;
      dom.fullscreenRecText.textContent = dom.headerRecText.textContent;
    },
    onError: (err) => {
      showToast(`Erro na gravação: ${err.message}`, 'error');
    }
  });

  function formatDuration(ms) {
    const totalSec = Math.floor(Math.max(0, ms) / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function showToast(message, type = 'info') {
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.textContent = message;
    dom.toastContainer.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3600);
  }

  function updateRecordingUi(state) {
    const isRec = state === 'recording';
    const isPaused = state === 'paused';
    const isExporting = state === 'exporting';
    const active = isRec || isPaused;

    dom.btnRecStart.disabled = active || isExporting;
    dom.btnRecStart.classList.toggle('is-recording', isRec);
    dom.btnRecPause.disabled = !active || isExporting;
    dom.btnRecPause.classList.toggle('is-paused', isPaused);
    dom.btnRecStop.disabled = !active || isExporting;

    dom.pauseBtnIcon.textContent = isPaused ? '▶' : '⏸';
    dom.pauseBtnLabel.textContent = isPaused ? 'Retomar' : 'Pausar';

    dom.headerRecBadge.classList.toggle('hidden', !active);
    dom.headerRecBadge.classList.toggle('paused', isPaused);
    dom.fullscreenRecPill.classList.toggle('hidden', !active);
    dom.fullscreenRecPill.classList.toggle('paused', isPaused);

    if (!isExporting) {
      dom.exportProgressBanner.classList.add('hidden');
    }
  }

  function applySettingsToUi() {
    if (!settings) return;

    // Preview & orientation (never mirrored by default)
    dom.previewPresetSelect.value = settings.previewPreset;
    dom.chkMirrorHorizontal.checked = Boolean(settings.mirrorHorizontal);
    videoEngine.setMirror(Boolean(settings.mirrorHorizontal));
    dom.orientationBadge.textContent = settings.mirrorHorizontal
      ? 'Espelhado Horizontalmente'
      : 'Orientação Original';
    dom.videoDriverHint.textContent = settings.mirrorHorizontal ? 'Espelhado' : 'Sem inversão';

    // Sidebar visibility
    dom.sidePanel.classList.toggle('collapsed', !settings.sidebarOpen);

    // Volume & mute
    dom.volumeSlider.value = String(settings.volume);
    dom.volumeValue.textContent = `${settings.volume}%`;
    dom.btnMute.classList.toggle('is-muted', settings.muted);
    dom.iconVolumeOn.classList.toggle('hidden', settings.muted || settings.volume === 0);
    dom.iconVolumeMuted.classList.toggle('hidden', !settings.muted && settings.volume > 0);
    audioEngine.setVolume(settings.volume);
    audioEngine.setMuted(settings.muted);
    audioEngine.setLinkMonitorToRecording(settings.linkMonitorVolumeToRecording);
    audioEngine.setOutputDevice(settings.selectedAudioOutputId);

    // Recording settings summary & modal fields
    const q = settings.recording.quality;
    const fmt = settings.recording.format.toUpperCase();
    dom.recQualityTag.textContent = `${q} · ${fmt}`;
    dom.summaryQualityFormat.textContent = `${q} · ${fmt}`;
    dom.summaryOutputDir.textContent = `Pasta: ${settings.recording.outputDir}`;
    dom.summaryOutputDir.title = settings.recording.outputDir;

    dom.cfgExportFormat.value = settings.recording.format;
    dom.cfgRecordingFps.value = String(settings.recording.fps);
    dom.cfgOutputDir.value = settings.recording.outputDir;
    dom.cfgGlobalHotkeys.checked = Boolean(settings.hotkeys.globalEnabled);
    dom.cfgLinkMonitorVolume.checked = Boolean(settings.linkMonitorVolumeToRecording);

    document.querySelectorAll('.quality-card').forEach((card) => {
      card.classList.toggle('active', card.dataset.quality === q);
    });

    // Hotkeys labels
    const hk = settings.hotkeys;
    dom.badgeKeyStart.textContent = hk.recordStart || '—';
    dom.badgeKeyPause.textContent = hk.recordPause || '—';
    dom.badgeKeyStop.textContent = hk.recordStop || '—';
    dom.summaryHotkeys.textContent = `${hk.recordStart || '—'} / ${hk.recordPause || '—'} / ${hk.recordStop || '—'}`;

    document.querySelectorAll('.hotkey-capture-btn').forEach((btn) => {
      const action = btn.dataset.hotkeyAction;
      if (capturingHotkeyAction !== action) {
        btn.textContent = hk[action] || 'Não definido';
      }
      const badgeEl = document.getElementById(`hkStatus-${action}`);
      if (badgeEl) {
        badgeEl.textContent = hotkeyStatus[action]?.reason || 'Ativo na janela';
      }
    });
  }

  function populatePreviewPresets() {
    const presets = api.constants.PREVIEW_PRESETS;
    dom.previewPresetSelect.innerHTML = '';
    for (const preset of Object.values(presets)) {
      const opt = document.createElement('option');
      opt.value = preset.id;
      opt.textContent = preset.label;
      dom.previewPresetSelect.appendChild(opt);
    }
  }

  function renderDeviceLists() {
    // Video selects (sidebar + fullscreen HUD)
    const videoTargets = [dom.videoDeviceSelect, dom.hudVideoSelect];
    for (const selectEl of videoTargets) {
      selectEl.innerHTML = '';
      const placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.textContent = devices.videoDevices.length > 0
        ? 'Selecione um dispositivo USB...'
        : 'Nenhum dispositivo USB encontrado';
      selectEl.appendChild(placeholder);

      for (const dev of devices.videoDevices) {
        const opt = document.createElement('option');
        opt.value = dev.deviceId;
        opt.textContent = dev.label;
        selectEl.appendChild(opt);
      }

      const simOpt = document.createElement('option');
      simOpt.value = '__simulation__';
      simOpt.textContent = '★ Sinal de Teste HDMI (Simulação)';
      selectEl.appendChild(simOpt);

      if (videoEngine.isSimulation) {
        selectEl.value = '__simulation__';
      } else if (settings?.selectedVideoDeviceId && devices.videoDevices.some((d) => d.deviceId === settings.selectedVideoDeviceId)) {
        selectEl.value = settings.selectedVideoDeviceId;
      } else {
        selectEl.value = '';
      }
    }

    // Audio inputs
    dom.audioDeviceSelect.innerHTML = '';
    if (videoEngine.isSimulation) {
      const simAudioOpt = document.createElement('option');
      simAudioOpt.value = '__simulation_audio__';
      simAudioOpt.textContent = '★ Áudio de Teste (Simulação)';
      dom.audioDeviceSelect.appendChild(simAudioOpt);
    }
    const noneOpt = document.createElement('option');
    noneOpt.value = '__none__';
    noneOpt.textContent = 'Sem áudio (Mudo)';
    dom.audioDeviceSelect.appendChild(noneOpt);

    for (const dev of devices.audioDevices) {
      const opt = document.createElement('option');
      opt.value = dev.deviceId;
      opt.textContent = dev.label;
      dom.audioDeviceSelect.appendChild(opt);
    }

    if (videoEngine.isSimulation) {
      dom.audioDeviceSelect.value = '__simulation_audio__';
    } else if (settings?.selectedAudioDeviceId && devices.audioDevices.some((d) => d.deviceId === settings.selectedAudioDeviceId)) {
      dom.audioDeviceSelect.value = settings.selectedAudioDeviceId;
    } else {
      dom.audioDeviceSelect.value = '__none__';
    }

    // Audio outputs
    dom.cfgAudioOutput.innerHTML = '';
    const defOut = document.createElement('option');
    defOut.value = 'default';
    defOut.textContent = 'Saída Padrão do Windows';
    dom.cfgAudioOutput.appendChild(defOut);
    for (const out of devices.audioOutputDevices) {
      if (out.deviceId === 'default') continue;
      const opt = document.createElement('option');
      opt.value = out.deviceId;
      opt.textContent = out.label;
      dom.cfgAudioOutput.appendChild(opt);
    }
    dom.cfgAudioOutput.value = settings?.selectedAudioOutputId || 'default';

    // Update empty-state helper hint
    dom.emptyDeviceHint.textContent = devices.videoDevices.length > 0
      ? `${devices.videoDevices.length} dispositivo(s) detectado(s). Escolha pelo nome no painel ao lado.`
      : 'Nenhuma placa USB detectada no momento. Conecte o cabo ou use o Sinal de Teste.';
  }

  async function persistPatch(patch) {
    const res = await api.updateSettings(patch);
    settings = res.settings;
    hotkeyStatus = res.hotkeyStatus;
    applySettingsToUi();
  }

  async function activateVideoDevice(deviceId, autoPairAudio = true) {
    if (deviceId === '__simulation__') {
      videoEngine.startSimulation(settings.previewPreset);
      audioEngine.startSimulationAudio();
      renderDeviceLists();
      return;
    }

    await persistPatch({ selectedVideoDeviceId: deviceId });

    if (!deviceId) {
      videoEngine.stopCapture();
      audioEngine.disconnectSource();
      return;
    }

    try {
      await videoEngine.startCapture(deviceId, settings.previewPreset);
      // Re-enumerate after opening stream to guarantee full friendly USB names
      devices = await videoEngine.enumerateDevices();

      if (autoPairAudio) {
        const videoDev = devices.videoDevices.find((d) => d.deviceId === deviceId);
        const matchedAudioId = api.utils.findBestMatchingAudioDevice(videoDev, devices.audioDevices);
        if (matchedAudioId) {
          await persistPatch({ selectedAudioDeviceId: matchedAudioId });
          await audioEngine.connectInputDevice(matchedAudioId);
        }
      }
      renderDeviceLists();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function refreshDevices({ autoConnectIfSaved = false } = {}) {
    devices = await videoEngine.enumerateDevices();
    renderDeviceLists();

    if (autoConnectIfSaved && settings.selectedVideoDeviceId) {
      const exists = devices.videoDevices.some((d) => d.deviceId === settings.selectedVideoDeviceId);
      if (exists) {
        await activateVideoDevice(settings.selectedVideoDeviceId, false);
        if (settings.selectedAudioDeviceId) {
          await audioEngine.connectInputDevice(settings.selectedAudioDeviceId);
        }
      }
    }
  }

  async function refreshRecentFiles() {
    const files = await api.listRecordings(settings?.recording?.outputDir);
    dom.recentFilesList.innerHTML = '';

    if (!files || files.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'recent-empty';
      empty.textContent = 'Nenhuma gravação ou foto salva ainda.';
      dom.recentFilesList.appendChild(empty);
      return;
    }

    for (const file of files) {
      const item = document.createElement('div');
      item.className = 'recent-file-item';
      item.title = 'Clique para mostrar na pasta';

      const meta = document.createElement('div');
      meta.className = 'recent-file-meta';
      const nameEl = document.createElement('span');
      nameEl.className = 'recent-file-name';
      nameEl.textContent = file.name;
      const subEl = document.createElement('span');
      subEl.className = 'recent-file-sub';
      subEl.textContent = `${file.ext.toUpperCase()} · ${formatBytes(file.sizeBytes)}`;
      meta.append(nameEl, subEl);

      const icon = document.createElement('span');
      icon.textContent = '📁';
      item.append(meta, icon);

      item.addEventListener('click', () => api.showItemInFolder(file.path));
      dom.recentFilesList.appendChild(item);
    }
  }

  async function handleStartRecording() {
    if (recorderClient.state !== 'idle') return;
    if (!videoEngine.stream) {
      showToast('Ative um dispositivo ou o Sinal de Teste antes de gravar.', 'error');
      return;
    }
    try {
      await recorderClient.start({
        videoStream: videoEngine.stream,
        audioTrack: audioEngine.hasActiveInput() ? audioEngine.getRecordingAudioTrack() : null,
        recordingSettings: settings.recording
      });
      showToast(`Gravação iniciada (${settings.recording.quality} · ${settings.recording.format.toUpperCase()})`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function handlePauseRecording() {
    if (recorderClient.state === 'recording') {
      recorderClient.pause();
      showToast('Gravação pausada', 'info');
    } else if (recorderClient.state === 'paused') {
      recorderClient.resume();
      showToast('Gravação retomada', 'success');
    }
  }

  async function handleStopRecording() {
    if (recorderClient.state !== 'recording' && recorderClient.state !== 'paused') return;
    try {
      dom.exportProgressBanner.classList.remove('hidden');
      dom.exportBannerLabel.textContent = `Exportando ${settings.recording.quality} ${settings.recording.format.toUpperCase()}...`;
      dom.exportBannerPct.textContent = '0%';
      dom.exportBannerFill.style.width = '0%';

      const result = await recorderClient.stop();
      if (result) {
        showToast(`Salvo: ${result.fileName}`, 'success');
        await refreshRecentFiles();
      }
    } catch (err) {
      showToast(`Falha ao exportar vídeo: ${err.message}`, 'error');
    }
  }

  async function handleTakeSnapshot() {
    if (!videoEngine.stream) {
      showToast('Nenhuma imagem ativa para fotografar.', 'error');
      return;
    }
    const pngBytes = await videoEngine.captureSnapshotPngBlob();
    if (!pngBytes) {
      showToast('Aguardando o primeiro quadro de vídeo.', 'error');
      return;
    }
    const saved = await api.saveSnapshot(pngBytes, settings.recording.outputDir);
    showToast(`Foto salva: ${saved.fileName}`, 'success');
    await refreshRecentFiles();
  }

  async function toggleMute() {
    await persistPatch({ muted: !settings.muted });
  }

  function scheduleHudAutoHide() {
    clearTimeout(hudHideTimer);
    dom.appRoot.classList.remove('hud-hidden');
    if (!isStageFullscreen) return;

    hudHideTimer = setTimeout(() => {
      const settingsOpen = !dom.settingsModal.classList.contains('hidden');
      const overDock = dom.controlDock.matches(':hover') || dom.fullscreenTopHud.matches(':hover');
      if (isStageFullscreen && !settingsOpen && !overDock) hideStageHud();
    }, HUD_AUTO_HIDE_DELAY_MS);
  }

  function hideStageHud() {
    clearTimeout(hudHideTimer);
    if (!isStageFullscreen) return;

    // A focused HUD button used to block later auto-hide cycles after fullscreen
    // was entered a second time. Release that focus before hiding every overlay.
    const activeElement = document.activeElement;
    if (dom.controlDock.contains(activeElement) || dom.fullscreenTopHud.contains(activeElement)) {
      activeElement.blur();
    }
    dom.appRoot.classList.add('hud-hidden');
  }

  async function setStageFullscreen(enable) {
    const next = typeof enable === 'boolean' ? enable : !isStageFullscreen;
    isStageFullscreen = next;
    dom.appRoot.classList.toggle('is-stage-fullscreen', next);
    dom.fullscreenBtnLabel.textContent = next ? 'Restaurar' : 'Maximizar Tela';

    await api.setFullscreen(next);
    if (next) {
      scheduleHudAutoHide();
    } else {
      clearTimeout(hudHideTimer);
      dom.appRoot.classList.remove('hud-hidden');
    }
  }

  function openSettingsModal(initialTab = 'recording') {
    dom.settingsModal.classList.remove('hidden');
    dom.appRoot.classList.remove('hud-hidden');
    switchSettingsTab(initialTab);
  }

  function closeSettingsModal() {
    if (capturingHotkeyAction) {
      capturingHotkeyAction = null;
      api.setHotkeysSuspended(false).catch(() => {});
    }
    document.querySelectorAll('.hotkey-capture-btn').forEach((b) => b.classList.remove('capturing'));
    applySettingsToUi();
    dom.settingsModal.classList.add('hidden');
    if (isStageFullscreen) scheduleHudAutoHide();
  }

  function switchSettingsTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === `tab-${tabName}`);
    });
  }

  function keyEventToAccelerator(e) {
    const ignored = new Set(['Control', 'Shift', 'Alt', 'Meta', 'OS']);
    if (ignored.has(e.key)) return '';

    const parts = [];
    if (e.ctrlKey) parts.push('Ctrl');
    if (e.altKey) parts.push('Alt');
    if (e.shiftKey) parts.push('Shift');
    if (e.metaKey) parts.push('Super');

    let keyToken = e.key;
    if (e.code === 'Space') keyToken = 'Space';
    parts.push(keyToken);

    return api.utils.normalizeAccelerator(parts.join('+'));
  }

  function handleTriggeredAction(action) {
    switch (action) {
      case 'recordStart':
        handleStartRecording();
        break;
      case 'recordPause':
        handlePauseRecording();
        break;
      case 'recordStop':
        handleStopRecording();
        break;
      case 'toggleMute':
        toggleMute();
        break;
      case 'toggleFullscreen':
        setStageFullscreen(!isStageFullscreen);
        break;
      case 'takeSnapshot':
        handleTakeSnapshot();
        break;
      default:
        break;
    }
  }

  function bindEvents() {
    // Top bar & window controls
    dom.btnMenuToggle.addEventListener('click', () => {
      if (dom.settingsModal.classList.contains('hidden')) openSettingsModal('recording');
      else closeSettingsModal();
    });
    dom.btnOpenSettings.addEventListener('click', () => openSettingsModal('recording'));
    dom.btnQuickSettings.addEventListener('click', () => openSettingsModal('recording'));
    dom.btnHudSettings.addEventListener('click', () => openSettingsModal('recording'));

    dom.btnSidebarToggle.addEventListener('click', () => {
      persistPatch({ sidebarOpen: !settings.sidebarOpen });
    });

    dom.btnWinMin.addEventListener('click', () => api.minimizeWindow());
    dom.btnWinMax.addEventListener('click', () => api.toggleMaximizeWindow());
    dom.btnWinClose.addEventListener('click', () => api.closeWindow());

    // Stage & simulation
    dom.btnEmptyRefresh.addEventListener('click', () => refreshDevices());
    dom.btnRefreshDevices.addEventListener('click', () => refreshDevices());
    dom.btnEmptySimulation.addEventListener('click', () => activateVideoDevice('__simulation__'));
    dom.btnToggleSimulation.addEventListener('click', () => {
      if (videoEngine.isSimulation) {
        activateVideoDevice('');
      } else {
        activateVideoDevice('__simulation__');
      }
    });

    dom.previewVideo.addEventListener('dblclick', () => setStageFullscreen(!isStageFullscreen));

    // Device selectors
    dom.videoDeviceSelect.addEventListener('change', (e) => activateVideoDevice(e.target.value, true));
    dom.hudVideoSelect.addEventListener('change', (e) => activateVideoDevice(e.target.value, true));

    dom.audioDeviceSelect.addEventListener('change', async (e) => {
      const id = e.target.value;
      if (id === '__simulation_audio__') {
        audioEngine.startSimulationAudio();
        return;
      }
      await persistPatch({ selectedAudioDeviceId: id });
      await audioEngine.connectInputDevice(id);
    });

    dom.btnAutoPairAudio.addEventListener('click', async () => {
      const videoDev = devices.videoDevices.find((d) => d.deviceId === settings.selectedVideoDeviceId);
      const matched = api.utils.findBestMatchingAudioDevice(videoDev, devices.audioDevices);
      if (matched) {
        await persistPatch({ selectedAudioDeviceId: matched });
        await audioEngine.connectInputDevice(matched);
        showToast('Áudio pareado automaticamente com o dispositivo.', 'success');
      } else {
        showToast('Nenhum dispositivo de áudio correspondente encontrado.', 'info');
      }
    });

    dom.previewPresetSelect.addEventListener('change', async (e) => {
      await persistPatch({ previewPreset: e.target.value });
      if (videoEngine.isSimulation) {
        videoEngine.startSimulation(e.target.value);
      } else if (settings.selectedVideoDeviceId) {
        await videoEngine.startCapture(settings.selectedVideoDeviceId, e.target.value);
      }
    });

    dom.chkMirrorHorizontal.addEventListener('change', (e) => {
      persistPatch({ mirrorHorizontal: e.target.checked });
    });

    // Recording & dock actions
    dom.btnRecStart.addEventListener('click', handleStartRecording);
    dom.btnRecPause.addEventListener('click', handlePauseRecording);
    dom.btnRecStop.addEventListener('click', handleStopRecording);
    dom.btnSnapshot.addEventListener('click', handleTakeSnapshot);
    dom.btnFullscreen.addEventListener('click', () => setStageFullscreen(!isStageFullscreen));
    dom.btnHudExitFullscreen.addEventListener('click', () => setStageFullscreen(false));

    // Volume slider & mute
    dom.volumeSlider.addEventListener('input', (e) => {
      const vol = Number(e.target.value);
      dom.volumeValue.textContent = `${vol}%`;
      audioEngine.setVolume(vol);
      if (vol > 0 && settings.muted) {
        audioEngine.setMuted(false);
      }
    });

    dom.volumeSlider.addEventListener('change', (e) => {
      const vol = Number(e.target.value);
      persistPatch({ volume: vol, muted: vol === 0 ? true : false });
    });

    dom.btnMute.addEventListener('click', toggleMute);

    // Folders & files
    dom.btnOpenOutputFolderSide.addEventListener('click', () => api.openFolder(settings.recording.outputDir));
    dom.btnOpenFolderModal.addEventListener('click', () => api.openFolder(settings.recording.outputDir));
    dom.btnRefreshFiles.addEventListener('click', () => refreshRecentFiles());

    // Settings modal
    dom.btnCloseSettings.addEventListener('click', closeSettingsModal);
    dom.btnDoneSettings.addEventListener('click', closeSettingsModal);
    dom.settingsModal.addEventListener('click', (e) => {
      if (e.target === dom.settingsModal) closeSettingsModal();
    });

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchSettingsTab(btn.dataset.tab));
    });

    dom.qualityCardGroup.addEventListener('click', (e) => {
      const card = e.target.closest('.quality-card');
      if (!card) return;
      persistPatch({ recording: { quality: card.dataset.quality } });
    });

    dom.cfgExportFormat.addEventListener('change', (e) => {
      persistPatch({ recording: { format: e.target.value } });
    });

    dom.cfgRecordingFps.addEventListener('change', (e) => {
      persistPatch({ recording: { fps: Number(e.target.value) } });
    });

    dom.btnChooseFolder.addEventListener('click', async () => {
      const chosen = await api.chooseFolder(settings.recording.outputDir);
      if (chosen) {
        await persistPatch({ recording: { outputDir: chosen } });
        await refreshRecentFiles();
        showToast('Pasta padrão atualizada.', 'success');
      }
    });

    dom.cfgGlobalHotkeys.addEventListener('change', (e) => {
      persistPatch({ hotkeys: { globalEnabled: e.target.checked } });
    });

    dom.cfgAudioOutput.addEventListener('change', (e) => {
      persistPatch({ selectedAudioOutputId: e.target.value });
    });

    dom.cfgLinkMonitorVolume.addEventListener('change', (e) => {
      persistPatch({ linkMonitorVolumeToRecording: e.target.checked });
    });

    dom.btnResetSettings.addEventListener('click', async () => {
      const res = await api.resetSettings();
      settings = res.settings;
      hotkeyStatus = res.hotkeyStatus;
      applySettingsToUi();
      showToast('Configurações restauradas para o padrão.', 'info');
    });

    // Hotkey capture buttons
    document.querySelectorAll('.hotkey-capture-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        document.querySelectorAll('.hotkey-capture-btn').forEach((b) => b.classList.remove('capturing'));
        capturingHotkeyAction = btn.dataset.hotkeyAction;
        btn.classList.add('capturing');
        btn.textContent = 'Pressione a tecla...';
        await api.setHotkeysSuspended(true);
      });
    });

    document.querySelectorAll('.hotkey-clear-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.hotkeyClear;
        persistPatch({ hotkeys: { [action]: '' } });
      });
    });

    // Mouse, pointer, and keyboard activity wakes HUD in fullscreen
    ['mousemove', 'mousedown', 'pointerdown', 'keydown'].forEach((evtName) => {
      document.addEventListener(evtName, () => {
        if (isStageFullscreen) scheduleHudAutoHide();
      });
    });

    // Leaving the application window must clear every overlay immediately,
    // including recording and export status. The next activity wakes the HUD.
    document.addEventListener('mouseout', (e) => {
      if (isStageFullscreen && !e.relatedTarget) hideStageHud();
    });

    // Local window key handler (works in normal, maximized & fullscreen stage)
    window.addEventListener('keydown', async (e) => {
      if (capturingHotkeyAction) {
        e.preventDefault();
        e.stopPropagation();
        if (e.key === 'Escape') {
          capturingHotkeyAction = null;
          document.querySelectorAll('.hotkey-capture-btn').forEach((b) => b.classList.remove('capturing'));
          await api.setHotkeysSuspended(false);
          applySettingsToUi();
          return;
        }
        const accel = keyEventToAccelerator(e);
        if (!accel) return;
        const targetAction = capturingHotkeyAction;
        capturingHotkeyAction = null;
        document.querySelectorAll('.hotkey-capture-btn').forEach((b) => b.classList.remove('capturing'));
        await persistPatch({ hotkeys: { [targetAction]: accel } });
        return;
      }

      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        if (e.key === 'Escape' && isStageFullscreen) {
          setStageFullscreen(false);
        }
        return;
      }

      if (e.key === 'Escape') {
        if (!dom.settingsModal.classList.contains('hidden')) {
          closeSettingsModal();
          return;
        }
        if (isStageFullscreen) {
          setStageFullscreen(false);
          return;
        }
      }

      if (e.repeat) return;
      const pressed = keyEventToAccelerator(e);
      if (!pressed || !settings?.hotkeys) return;

      const actions = ['recordStart', 'recordPause', 'recordStop', 'toggleMute', 'toggleFullscreen', 'takeSnapshot'];
      for (const action of actions) {
        const configured = api.utils.normalizeAccelerator(settings.hotkeys[action]);
        if (!configured || configured !== pressed) continue;

        // Avoid double-firing if Electron globalShortcut already handled this accelerator globally
        if (hotkeyStatus[action]?.registeredGlobal) {
          return;
        }
        e.preventDefault();
        handleTriggeredAction(action);
        return;
      }
    });

    // IPC Subscriptions
    api.onHotkeyTriggered(({ action }) => {
      if (capturingHotkeyAction) return;
      handleTriggeredAction(action);
    });

    api.onRecordingProgress(({ percent }) => {
      dom.exportProgressBanner.classList.remove('hidden');
      dom.exportBannerPct.textContent = `${percent}%`;
      dom.exportBannerFill.style.width = `${percent}%`;
    });

    api.onWindowStateChanged(({ isFullScreen }) => {
      if (typeof isFullScreen === 'boolean' && isFullScreen !== isStageFullscreen) {
        isStageFullscreen = isFullScreen;
        dom.appRoot.classList.toggle('is-stage-fullscreen', isFullScreen);
        dom.fullscreenBtnLabel.textContent = isFullScreen ? 'Restaurar' : 'Maximizar Tela';
        if (isFullScreen) scheduleHudAutoHide();
        else {
          clearTimeout(hudHideTimer);
          dom.appRoot.classList.remove('hud-hidden');
        }
      }
    });
  }

  async function init() {
    populatePreviewPresets();
    renderDeviceLists();
    const initial = await api.getSettings();
    settings = initial.settings;
    hotkeyStatus = initial.hotkeyStatus;

    videoEngine.initDeviceWatcher();
    bindEvents();
    applySettingsToUi();
    await refreshDevices({ autoConnectIfSaved: true });
    await refreshRecentFiles();
    dom.appRoot.dataset.ready = 'true';
  }

  init().catch((err) => {
    console.error('[CapiView] Falha ao inicializar:', err);
    showToast(`Erro ao inicializar: ${err.message}`, 'error');
  });
})();
