# Relatório 03 — Gravação MP4, Perfis de Qualidade, Configurações e Atalhos

**Data:** 2026-12-24  
**Fases:** Fases 3 e 4 — Pipeline de Gravação MP4, Persistência e Hotkeys  
**Status:** Concluído  

---

## 1. O que foi implementado

1. **Cliente de Gravação (`src/renderer/js/recorder-client.js`) e Gerenciador no Main (`src/main/recording-manager.js`):**
   - Gravação baseada em `MediaRecorder` com envio ordenado de blocos a cada `500ms` via fila sequencial IPC (`writeQueue`) direto para arquivo temporário em disco, evitando acúmulo de vídeo na memória RAM.
   - Suporte completo a **Iniciar**, **Pausar/Retomar** (descontando intervalos pausados do cronômetro) e **Parar**.
   - Cancelamento seguro com limpeza automática de arquivos temporários ao encerrar o aplicativo.

2. **Exportação Garantida em MP4 via FFmpeg (`src/main/ffmpeg-service.js`):**
   - Integração com `ffmpeg-static` (`FFmpeg 6.1.1`) preparado tanto para execução em desenvolvimento quanto desempacotado em produção (`app.asar.unpacked`).
   - Perfis exatos implementados para **`1080p`** (`scale=-2:1080`), **`720p`** (`scale=-2:720`) e **`360p`** (`scale=-2:360`), com `libx264`, `yuv420p`, `aac` e `-movflags +faststart` para `.mp4` (além de opções `mkv` e `webm`).
   - Transmissão em tempo real do progresso de exportação (`0%–100%`) e captura instantânea de fotos PNG (`saveSnapshot`).

3. **Persistência e Gerenciador de Atalhos (`src/main/settings-store.js`, `src/main/hotkey-manager.js`):**
   - Gravação atômica em JSON (`capiview-settings.json.tmp` → `capiview-settings.json`) preservando dispositivo de vídeo/áudio, volume, mudo, qualidade, formato, pasta padrão e teclas configuradas.
   - Atalhos configuráveis para **Iniciar (`F9`)**, **Pausar/Retomar (`F10`)**, **Parar (`F11`)**, **Mudo (`M`)**, **Tela Cheia (`F`)** e **Foto (`F8`)**, operando em camada dupla (`globalShortcut` do Windows + eventos locais na janela e em modo maximizado).

---

## 2. Próxima Etapa (Fase 5)

- Construir a interface principal (`index.html`, `main.css`, `app.js`) com a tela de visualização central dominante, painel lateral, barra de volume/gravação, aba de configurações e HUD flutuante para modo maximizado/tela cheia.
