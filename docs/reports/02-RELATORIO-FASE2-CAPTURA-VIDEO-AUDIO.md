# Relatório 02 — Pipeline de Captura de Vídeo e Áudio de Baixa Latência

**Data:** 2026-12-24  
**Fase:** Fase 2 — Núcleo Electron + Engine de Vídeo & Áudio  
**Status:** Concluído  

---

## 1. O que foi implementado

1. **Processo Principal, Segurança e Serviços (`src/main/`, `src/preload/`):**
   - Criado `src/main/main.js` com switches anti-throttling do Chromium (`disable-background-timer-throttling`, `disable-renderer-backgrounding`, `disable-backgrounding-occluded-windows`, `autoplay-policy=no-user-gesture-required`) e `backgroundThrottling: false`.
   - Configurada aprovação segura de permissões de mídia USB para a origem local (`file://`) e trava de instância única (com flag de teste isolado).
   - Criado `src/preload/preload.js` com `contextIsolation: true` expondo apenas a API controlada `window.capiview`.

2. **Engine de Vídeo Baixa Latência (`src/renderer/js/video-engine.js`):**
   - Descoberta dinâmica de dispositivos USB de vídeo e áudio por nome amigável com monitoramento contínuo `devicechange`.
   - Renderização direta no elemento `<video>` (`scaleX(1)` sem inversão horizontal por padrão) evitando cópia por canvas intermediário.
   - Perfis selecionáveis (`Auto`, `1080p 60fps`, `1080p 30fps`, `720p 60fps`, `480p 60fps`) e telemetria real de resolução/FPS via `requestVideoFrameCallback`.
   - Implementado **Modo Simulação HDMI / Switch** em 60 fps com marcações de orientação (`ESQUERDA (L)` / `DIREITA (R)`) para validação sem hardware conectado.

3. **Engine de Áudio e Pareamento Automático (`src/renderer/js/audio-engine.js`, `src/shared/device-pairing.js`):**
   - Pareamento inteligente de dispositivo de áudio da placa de captura por `groupId` e palavras-chave (`HDMI`, `Capture`, `Digital Audio`, etc.), evitando microfones internos do notebook.
   - Grafo Web Audio API com `latencyHint: 'interactive'`, `GainNode` dedicado para controle de volume do dispositivo (0%–150%), botão Mudo, medidor VU em tempo real e proteção para que o mudo dos alto-falantes não silencie a gravação por acidente.

---

## 2. Próxima Etapa (Fase 3)

- Concluir cliente de gravação MP4 com fila sequencial de chunks, suporte a Iniciar/Pausar/Retomar/Parar e exportação via FFmpeg nas qualidades `1080p`, `720p` e `360p`.
