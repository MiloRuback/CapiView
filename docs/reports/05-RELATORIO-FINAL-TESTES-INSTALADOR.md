# Relatório 05 — Testes Automatizados, Instalador NSIS e Validação do Download

**Data:** 2026-12-24  
**Fase:** Fase 6 — Testes, Empacotamento Windows (`.exe`), Capturas e Repositório  
**Status:** Implementação e validação local concluídas (aguardando apenas push/publicação da tag no GitHub para ativação da URL remota)  

---

## 1. Testes Executados e Resultados Reais

1. **Testes Unitários (`npm test` / Vitest):**
   - `tests/unit/core.test.js`: **10/10 testes aprovados**.
   - Cobertura: defaults sem espelhamento (`mirrorHorizontal: false`), limites e validação de esquema, normalização e classificação de atalhos globais/locais, pareamento automático de áudio USB (`groupId` + palavras-chave), persistência atômica (`SettingsStore`), localização de `ffmpeg-static`, geração exata de argumentos FFmpeg para `1080p`, `720p` e `360p` em `.mp4`, e parser de progresso.

2. **Testes Ponta a Ponta Reais no Electron (`npm run test:e2e` / Playwright):**
   - Verificado que o `<video>` inicia sem transformação de espelhamento (`transform: none`).
   - Ativado o Sinal de Teste HDMI e validado o layout centralizado com painel lateral ao redor.
   - Testado controle de volume (`75%`) e alternância de Mudo.
   - Testada aba de Configurações (`720p`, `MP4`, pasta personalizada) e captura interativa de teclas (`Ctrl+Shift+R` / `F9`).
   - Entrado em **Modo Maximizado / Tela Cheia**, onde o HUD flutuante permaneceu operacional e executou **Iniciar Gravação → Pausar → Retomar → Capturar Foto PNG → Parar Gravação**.
   - Validados via FFmpeg (`inspectMediaFile`) dois arquivos `.mp4` gravados pelo aplicativo:
     - Perfil **`720p`:** H.264 (`1280×720`, 60 fps) + áudio AAC (`48000 Hz`, estéreo).
     - Perfil **`360p`:** H.264 (`640×360`, 60 fps) + áudio AAC (`48000 Hz`, estéreo).
   - Validada foto `PNG` gerada na pasta configurada, persistência de `capiview-settings.json` e zero erros no console/página.
   - Geradas capturas reais da aplicação em `docs/images/`:
     - `capiview-main.png`
     - `capiview-fullscreen-hud.png`
     - `capiview-settings.png`
     - `capiview-hotkeys.png`

3. **Empacotamento Windows (`npm run build:win`) e Teste do Executável Empacotado:**
   - Corrigido escopo do macro NSIS em `build/installer.nsh` (`!ifndef BUILD_UNINSTALLER` + funções dentro de `customPageAfterChangeDir`) para compatibilidade com a compilação de desinstalador do `electron-builder`.
   - Gerado instalador assistido `dist/CapiView-Setup.exe` (`146.262.981` bytes) com:
     - Seleção de pasta de instalação (`allowToChangeInstallationDirectory: true`).
     - Página customizada **Opções de Atalhos** permitindo marcar/desmarcar **Área de Trabalho** e **Menu Iniciar**.
     - Binário `ffmpeg.exe` (`82.797.568` bytes) desempacotado corretamente em `resources/app.asar.unpacked`.
   - Executado smoke test diretamente contra `dist/win-unpacked/CapiView.exe` com Playwright: exportou `.mp4` válido em `720p` (`H.264 + AAC`) usando o FFmpeg empacotado.

---

## 2. Inspeção e Validação do Botão de Download no GitHub (Prevenção de 404)

- Criado `scripts/verify-release-link.mjs` (`npm run verify:links` e `npm run verify:links:remote`) para garantir consistência entre:
  - Botão de Download no `README.md`: `https://github.com/MiloRuback/CapiView/releases/latest/download/CapiView-Setup.exe`
  - Link da página de Release: `https://github.com/MiloRuback/CapiView/releases/latest`
  - `electron-builder.yml`: `artifactName: CapiView-Setup.exe`
  - Workflow automático `.github/workflows/release.yml`: envia `dist/CapiView-Setup.exe` no Release ao publicar tag `v*`.
- **Inspeção remota atual:** Ao testar `https://github.com/MiloRuback/CapiView`, `.../releases/latest` e `.../releases/latest/download/CapiView-Setup.exe`, o GitHub retornou **HTTP 404**, porque o repositório remoto ainda contém apenas o commit inicial (`ef64ffa`) sem o código, sem a tag/release `v1.0.0` publicada (e possivelmente configurado como privado).
- **Ação necessária para zerar o 404:** Enviar os commits para `origin/main`, publicar o Release `v1.0.0` (via tag `v1.0.0` com o workflow `.github/workflows/release.yml` ou anexo direto de `dist/CapiView-Setup.exe`), garantir que o repositório esteja público (se destinado a download aberto sem login) e executar `npm run verify:links:remote` confirmando HTTP `200`/`302`.
