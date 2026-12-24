# 02 — Arquitetura Técnica e Pipelines do CapiView

**Projeto:** CapiView  
**Stack Principal:** Electron + Node.js + HTML5/CSS3/JS Modular + WebRTC/MediaDevices + Web Audio API + FFmpeg (`ffmpeg-static`) + `electron-builder` (NSIS)

---

## 1. Visão Geral da Arquitetura Electron

O CapiView adota uma arquitetura de três camadas isoladas seguindo as melhores práticas de segurança e desempenho do Electron:

```mermaid
flowchart TB
    subgraph Main["Main Process (Node.js / Electron)"]
        WM["WindowManager (BrowserWindow + Fullscreen/Maximize)"]
        GS["GlobalShortcutManager (Hotkeys Globais/Locais)"]
        CFG["SettingsStore (JSON Atômico em userData)"]
        REC["RecordingPipeline (Stream Temp + FFmpeg MP4)"]
        DLG["NativeDialogs (Pasta de Saída / Abrir Explorer)"]
        PM["PermissionHandler (Mídia USB Automática)"]
    end

    subgraph Preload["Preload Bridge (contextIsolation: true)"]
        API["window.capiview API (IPC Tipado)"]
    end

    subgraph Renderer["Renderer Process (Chromium GPU-Accelerated)"]
        UI["UI Controller & Layout (Normal + Maximizado/HUD)"]
        VID["VideoStage (MediaStream -> <video> Direto)"]
        AUD["AudioEngine (Web Audio API: GainNode + AnalyserNode)"]
        CAP["CaptureRecorder (MediaRecorder -> Chunks IPC)"]
        ST["SettingsDrawer & HotkeyBinder"]
    end

    Main <-->|"ipcMain / ipcRenderer"| Preload
    Preload <-->|"contextBridge"| Renderer
    VID -->|"Track Vídeo"| CAP
    AUD -->|"MediaStreamAudioDestination"| CAP
    CAP -->|"Write Chunk"| REC
    GS -->|"Evento Hotkey"| UI
```

---

## 2. Pipeline de Baixa Latência (Anti-Input Lag)

A principal exigência de jogabilidade (ex.: Nintendo Switch via Dock na placa de captura) é evitar qualquer atraso perceptível entre o comando no controle e a resposta visual/sonora na tela.

### 2.1. Decisões de Engenharia para Vídeo
1. **Renderização Direta no Elemento `<video>` (Zero-Canvas Preview):**
   - O `MediaStream` obtido via `navigator.mediaDevices.getUserMedia` é atribuído diretamente a `videoElement.srcObject = videoStream`.
   - O compositor GPU do Chromium exibe cada frame diretamente sem passar por `ctx.drawImage()` em um `<canvas>`, eliminando cópias de textura e atraso de fila.
2. **Orientação Original Estrita:**
   - O `<video>` permanece sem transformação de espelhamento (`transform: none` / `scaleX(1)`). Um toggle opcional de espelhamento horizontal existe apenas para uso excepcional, sempre desligado por padrão.
3. **Negociação Inteligente de Constraints USB/UVC:**
   - Ao selecionar o dispositivo e o perfil de pré-visualização (`Auto`, `1080p 60fps`, `1080p 30fps`, `720p 60fps`, `720p 30fps`), o CapiView envia constraints explícitos (`deviceId: { exact }`, `width`, `height`, `frameRate`) para evitar que placas USB negociem modos pesados de baixa taxa de quadros.
   - Telemetria em tempo real via `video.requestVideoFrameCallback()` calcula e exibe o FPS real e a resolução nativa recebida (`1920x1080 @ 60 fps`).
4. **Flags de Baixa Latência no Processo Principal:**
   - Antes de `app.whenReady()`, o processo principal configura:
     - `disable-background-timer-throttling`
     - `disable-renderer-backgrounding`
     - `disable-backgrounding-occluded-windows`
     - `autoplay-policy=no-user-gesture-required`
   - Na `BrowserWindow`: `webPreferences.backgroundThrottling = false`.

### 2.2. Decisões de Engenharia para Áudio e Controle de Volume
Placas de captura USB no Windows expõem o vídeo (UVC) e o áudio (USB Audio / Digital Audio Interface) frequentemente como dispositivos lógicos separados.

```mermaid
flowchart LR
    USB["Placa de Captura USB (Audio Input)"] -->|"getUserMedia(audio)"| SRC["MediaStreamAudioSourceNode"]
    SRC -->|"AudioContext(interactive)"| ANA["AnalyserNode (VU Meter)"]
    ANA --> MON["GainNode Monitor (0% - 150% / Mudo)"]
    MON -->|"Monitoramento"| DEST["AudioContext.destination / setSinkId"]
    ANA --> RECG["GainNode Gravação (100% ou linkado)"]
    RECG --> RECDEST["MediaStreamAudioDestinationNode"]
    RECDEST -->|"Faixa de Áudio"| MREC["MediaRecorder"]
```

- **Pareamento Inteligente Vídeo + Áudio:** Ao selecionar um dispositivo de vídeo, o CapiView tenta localizar automaticamente o `audioinput` com o mesmo `groupId` ou palavras-chave compatíveis (ex.: `Capture`, `HDMI`, `Digital Audio`, `USB Audio`, `Switch`, `Elgato`, `AVerMedia`), permitindo sempre a troca manual pelo usuário.
- **Baixa Latência de Áudio:** `new AudioContext({ latencyHint: 'interactive' })` mantém o buffer de saída no mínimo suportado pelo Windows WASAPI.
- **Proteção contra Mudo Acidental na Gravação:** Por padrão, silenciar o som do monitor no notebook (`Mudo` / volume `0%`) **não silencia a gravação** (há uma opção nas configurações caso o usuário queira vincular o volume do monitor à gravação).

---

## 3. Pipeline de Gravação MP4 (1080p / 720p / 360p)

Para garantir **zero impacto no input lag durante a gameplay** e **100% de compatibilidade do arquivo `.mp4` final**, o pipeline opera em dois estágios:

1. **Estágio 1 — Captura Contínua em Disco (Sem sobrecarga de RAM):**
   - Cria-se um `MediaStream` combinado contendo a faixa de vídeo capturada e a faixa de áudio de gravação (`MediaStreamAudioDestinationNode`).
   - O `MediaRecorder` utiliza preferencialmente codec acelerado (`video/webm;codecs=h264,opus` → fallback `video/mp4` → `video/webm;codecs=vp8,opus`).
   - Com `timeslice = 500ms`, cada bloco (`ArrayBuffer`) é enviado imediatamente via IPC para um `fs.WriteStream` em arquivo temporário no diretório temporário do sistema.
   - Os métodos nativos `mediaRecorder.pause()` e `mediaRecorder.resume()` oferecem pausa/retomada precisas e atualização exata do cronômetro de gravação.

2. **Estágio 2 — Finalização / Exportação MP4 via FFmpeg (`ffmpeg-static`):**
   - Ao acionar **Parar**, o stream temporário é fechado e o Main Process executa o binário empacotado do `ffmpeg-static`:
     - **Perfil `1080p`:** Escala/garante altura `1080` preservando proporção par (`scale=-2:1080`), vídeo `libx264` (`-preset veryfast -crf 19 -pix_fmt yuv420p`) ou `-c:v copy` quando o fluxo nativo já for H.264 1080p sem reescala necessária.
     - **Perfil `720p`:** Escala para `1280x720` (`scale=-2:720`), `libx264 -preset veryfast -crf 20 -pix_fmt yuv420p`.
     - **Perfil `360p`:** Escala para `640x360` (`scale=-2:360`), `libx264 -preset veryfast -crf 22 -pix_fmt yuv420p`.
     - **Áudio:** AAC estéreo `192k` (`-c:a aac -b:a 192k`).
     - **Streaming / Compatibilidade:** `-movflags +faststart`.
     - Se o usuário escolher formato alternativo (`mkv` ou `webm`) nas configurações, o container correspondente é gerado; o padrão principal é **`.mp4`**.
   - Progresso da finalização (`0%–100%`) é transmitido via IPC ao Renderer e, ao concluir, o arquivo temporário é removido e o arquivo final aparece imediatamente na pasta padrão configurada.

---

## 4. Sistema de Atalhos (Hotkeys) e Modo Maximizado

- **Teclas Configuráveis Independentes:**
  - `recordStart` (padrão: `F9`)
  - `recordPause` (padrão: `F10`)
  - `recordStop` (padrão: `F11`)
  - Atalhos auxiliares configuráveis: `toggleMute` (`M`), `toggleFullscreen` (`F`), `takeSnapshot` (`F8`).
- **Camada Dupla de Execução:**
  1. **Atalhos Globais (`globalShortcut`):** Registrados no sistema operacional quando habilitados nas configurações (para teclas de função `F1–F12`, multimídia ou combinações com modificadores `Ctrl/Alt/Shift`), funcionando mesmo quando outra janela estiver em foco.
  2. **Atalhos na Janela (Normal, Maximizada e Tela Cheia):** Capturados via listener de teclado no Renderer (ignorados automaticamente quando campos de texto ou o capturador de nova tecla estão ativos), garantindo funcionamento instantâneo em modo maximizado/fullscreen.

---

## 5. Persistência de Configurações

As configurações são armazenadas de forma atômica em `app.getPath('userData')/capiview-settings.json` (escrita em `.tmp` seguida de `rename`):

```json
{
  "selectedVideoDeviceId": "",
  "selectedAudioDeviceId": "",
  "selectedAudioOutputId": "default",
  "previewPreset": "1080p60",
  "mirrorHorizontal": false,
  "volume": 100,
  "muted": false,
  "linkMonitorVolumeToRecording": false,
  "recording": {
    "quality": "1080p",
    "format": "mp4",
    "fps": 60,
    "outputDir": "C:\\Users\\...\\Videos\\CapiView"
  },
  "hotkeys": {
    "globalEnabled": true,
    "recordStart": "F9",
    "recordPause": "F10",
    "recordStop": "F11",
    "toggleMute": "M",
    "toggleFullscreen": "F",
    "takeSnapshot": "F8"
  }
}
```

---

## 6. Empacotamento e Instalador Windows (`.exe` / NSIS)

Utilizando `electron-builder` com alvo `nsis`:
- **Modo Assistido (`oneClick: false`):** Exibe o fluxo tradicional de instalação passo a passo no Windows.
- **Seleção de Diretório (`allowToChangeInstallationDirectory: true`):** Permite ao usuário escolher onde o CapiView será instalado.
- **Opções de Atalho Interativas:** Script NSIS customizado (`build/installer.nsh`) garante seleção explícita pelo usuário para criar ou não atalho na **Área de Trabalho** e no **Menu Iniciar**.
- **Empacotamento do FFmpeg:** `ffmpeg-static` é descompactado via `asarUnpack` (ou `extraResources`) para que o binário `ffmpeg.exe` execute diretamente a partir da instalação final sem dependências externas no computador da usuária.
- **Nome Determinístico do Artefato & Prevenção de 404 no GitHub:** O `electron-builder` é configurado com `artifactName: "CapiView-Setup.exe"` (sem espaços ou números de versão variáveis no arquivo de download direto), idêntico ao ativo anexado ao GitHub Release e ao link do botão de Download no `README.md` (`https://github.com/MiloRuback/CapiView/releases/latest/download/CapiView-Setup.exe` e página `releases/latest`). O pipeline inclui validação HTTP do link de download para garantir ausência total de `404 Not Found`.
