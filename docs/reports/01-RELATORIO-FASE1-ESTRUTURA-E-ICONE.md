# Relatório 01 — Estrutura do Projeto, Ícone Oficial e Configuração NSIS

**Data:** 2026-12-24  
**Fase:** Fase 1 — Identidade Visual, Dependências e Estrutura Base  
**Status:** Concluído  

---

## 1. O que foi implementado

1. **Ícone Oficial do CapiView:**
   - Gerada ilustração exclusiva de capivara segurando câmera fotográfica apontada diretamente para o espectador, com lente frontal aberta exibindo diafragma de 6 lâminas de obturador e LED vermelho de gravação.
   - Extraído o emblema simétrico com cantos arredondados e fundo transparente (`alpha` anti-aliased) via Python Pillow (`PIL 13.0.0`).
   - Gerados os ativos finais em:
     - `assets/icons/icon-1024.png`
     - `assets/icons/icon.png` (`512x512`)
     - `assets/icons/icon-256.png` (`256x256`)
     - `assets/icons/icon.ico` (multi-resolução: `16`, `24`, `32`, `48`, `64`, `128`, `256`)
     - `src/renderer/assets/capiview-logo.png`

2. **Dependências e Base do Projeto:**
   - Criado `package.json` com `electron@45.8.2`, `ffmpeg-static@5.3.0` (`FFmpeg 6.1.1`), `electron-builder@26.18.0`, `vitest@5.1.2` e `playwright@1.66.1`.
   - Adicionada licença `LICENSE` (MIT — Copyright © 2026 Elise de Milo) e `.gitignore`.
   - Criado `src/shared/defaults.js` com perfis de gravação (`1080p`, `720p`, `360p`), formatos (`mp4`, `mkv`, `webm`), perfis de preview de baixa latência, normalização de atalhos e gerador determinístico de nomes de arquivo.

3. **Configuração do Instalador Windows (NSIS):**
   - Criado `electron-builder.yml` com `artifactName: CapiView-Setup.exe` (evitando divergência de nome no release e prevenindo erros `404` no botão de Download do GitHub).
   - Criado script customizado `build/installer.nsh` adicionando página interativa após a escolha do diretório de instalação para o usuário decidir se deseja criar atalhos na **Área de Trabalho** e no **Menu Iniciar**, integrando com o desinstalador automático.

---

## 2. Próxima Etapa (Fases 2, 3 e 4)

- Implementar processos Main/Preload do Electron (`main.js`, `preload.js`, `settings-store.js`, `ffmpeg-service.js`, `recording-manager.js`, `hotkey-manager.js`) e engines de vídeo/áudio/gravação de baixa latência no Renderer.
