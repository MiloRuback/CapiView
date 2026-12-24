# 04 — Plano de Desenvolvimento e Estratégia de Qualidade

**Projeto:** CapiView  
**Responsável:** Desenvolvimento assistido para Elise de Milo  

---

## 1. Plano de Fases e Entregáveis

### Fase 0 — Especificação, Arquitetura e Planejamento *(Atual)*
- Criação da pasta `docs/` com Especificação de Requisitos, Arquitetura e Pipelines, Design UX/UI e Plano de Desenvolvimento.
- Emissão do Relatório `00-RELATORIO-PLANEJAMENTO.md`.

### Fase 1 — Identidade Visual, Ícone Oficial e Estrutura Base Electron
- Geração do ícone personalizado da capivara segurando câmera com lente de lâminas de obturador e conversão para PNG multi-resolução e `.ico` Windows (`16x16` até `256x256`).
- Inicialização do projeto (`package.json`, `electron`, `ffmpeg-static`, `electron-builder`, `vitest`, `playwright`).
- Criação da estrutura `src/main/`, `src/preload/`, `src/renderer/`, `build/`, `assets/` e `tests/`.
- Emissão do Relatório da Fase 1.

### Fase 2 — Engine de Vídeo e Áudio de Baixa Latência
- Descoberta dinâmica de dispositivos USB (`videoinput` e `audioinput`) com nomes reais e monitoramento `devicechange`.
- Renderização direta sem espelhamento (`scaleX(1)`) e medição contínua de FPS/resolução.
- Engine Web Audio API (`AudioContext` interativo, `GainNode` 0–150%, mudo, medidor VU em tempo real, pareamento automático de áudio com placa de captura e seleção de saída).
- Modo de Sinal de Teste (simulação de placa/Switch) para testes determinísticos mesmo sem hardware plugado na máquina de build.
- Emissão do Relatório da Fase 2.

### Fase 3 — Engine de Gravação MP4, Qualidades e Captura de Tela
- Gravador baseado em `MediaRecorder` com streaming contínuo de blocos via IPC para arquivo temporário no disco (evitando uso excessivo de memória).
- Suporte completo a **Iniciar**, **Pausar/Retomar** e **Parar**.
- Processamento/exportação via `ffmpeg-static` com perfis de qualidade **1080p**, **720p** e **360p** no formato **MP4** (H.264 + AAC + `faststart`), salvando diretamente na pasta configurada.
- Captura de foto instantânea (PNG) da tela visualizada.
- Emissão do Relatório da Fase 3.

### Fase 4 — Configurações, Persistência e Atalhos (Hotkeys)
- Store de configurações atômico em JSON (`settings-store.js`) com seleção nativa de pasta no Windows.
- Gerenciador de atalhos configuráveis (Iniciar, Pausar, Parar, Mudo, Tela Cheia, Foto) com suporte híbrido: atalhos globais (`globalShortcut`) + atalhos locais ativos em todos os modos de tela.
- Modal/Aba de Configurações completa com captura interativa de teclas e restauração de padrões.
- Emissão do Relatório da Fase 4.

### Fase 5 — Interface Principal, Modo Maximizado e HUD Flutuante
- Construção da UI fiel ao wireframe (menu superior esquerdo, tela central dominante, barra inferior e painel lateral direito recolhível).
- Implementação completa do **Modo Maximizado / Tela Cheia** com **HUD flutuante auto-ocultável** mantendo todas as funções acessíveis sem sair da visualização.
- Polimento visual, notificações discretas (toast), estados vazios guiados e histórico rápido de gravações.
- Emissão do Relatório da Fase 5.

### Fase 6 — Testes, Empacotamento NSIS (`.exe`), Capturas Reais e Repositório GitHub
- Testes unitários (`vitest`) para store de configurações, resolução de perfis FFmpeg, pareamento de áudio e validação de atalhos.
- Testes E2E automatizados no aplicativo Electron real (Playwright) validando seleção de dispositivo, não-espelhamento, controle de volume, alteração de configurações (1080p/720p/360p, MP4, pasta padrão, teclas), gravação + exportação real de `.mp4` (validada via `ffprobe`/FFmpeg!), e modo maximizado com HUD funcional.
- Captura automática de screenshots reais da aplicação rodando para incluir no `README.md`.
- Configuração do `electron-builder` NSIS com `installer.nsh` (seleção de pasta + checkboxes de atalho na Área de Trabalho e Menu Iniciar) e geração + verificação local do instalador `.exe`.
- Criação de `LICENSE` (MIT - Elise de Milo), `README.md` com botão de Download apontando para o último Release do GitHub, e workflow `.github/workflows/release.yml` para automação de releases no GitHub.
- Inspeção e validação ativa do link do botão de Download no GitHub (garantindo correspondência exata do nome do instalador no Release mais recente e resposta HTTP válida sem `404 Not Found`).
- Emissão do Relatório Final de Entrega (`docs/reports/`).

---

## 2. Riscos Técnicos e Mitigações

| Risco | Impacto | Mitigação Planejada |
| :--- | :--- | :--- |
| Input lag ou travamento em placas USB econômicas (MJPEG/YUY2) | Alto | Renderização direta em `<video>` sem canvas intermediário; perfis de preview selecionáveis (1080p60/1080p30/720p60); flags Chromium anti-throttling. |
| Áudio da placa de captura não aparecer junto com o vídeo no `getUserMedia` | Alto | Captura desacoplada de vídeo e áudio; pareamento automático por `groupId`/nome e seleção manual explícita no painel. |
| Gravação em `MediaRecorder` gerar WebM em vez de MP4 | Alto | Finalização garantida via `ffmpeg-static` empacotado gerando `.mp4` padrão H.264/AAC nas resoluções exatas `1080p`, `720p` e `360p`. |
| Mudo nos alto-falantes silenciar a gravação sem querer | Médio | `GainNode` do monitor separado do `GainNode` da gravação por padrão, com opção configurável para vincular se desejado. |
| Conflito de atalho global com outro programa no Windows | Médio | Feedback visual caso `globalShortcut` falhe ao registrar + garantia de funcionamento via listener na janela quando o app está ativo/maximizado. |
| Instalador NSIS não mostrar opções de Área de Trabalho / Menu Iniciar | Médio | Customização explícita via `oneClick: false`, `allowToChangeInstallationDirectory: true` e macro NSIS dedicada em `build/installer.nsh`. |
