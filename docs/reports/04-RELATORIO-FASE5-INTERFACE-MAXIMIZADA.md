# Relatório 04 — Interface Principal, Configurações e Modo Maximizado (HUD)

**Data:** 2026-12-24  
**Fase:** Fase 5 — Interface Gráfica (UX/UI) e Experiência em Tela Maximizada  
**Status:** Concluído  

---

## 1. O que foi implementado

1. **Layout Alinhado ao Wireframe (`src/renderer/index.html`, `src/renderer/styles/main.css`):**
   - **Barra Superior (`app-header`):** Botão de Menu (`≡`) no canto superior esquerdo para acesso rápido às configurações, identidade visual com ícone da capivara, badge de telemetria ao vivo (`resolução × FPS`), badge `Orientação Original` e controles customizados de janela (`_`, `□`, `×`).
   - **Palco Central Dominante (`video-stage`):** A tela de visualização ocupa o centro com proporção preservada (`object-fit: contain`), zero inversão horizontal e estado vazio interativo com atualização de dispositivos USB e botão de Sinal de Teste.
   - **Barra Inferior de Controle (`control-dock`):** Controles diretos de **Gravar**, **Pausar/Retomar**, **Parar**, cronômetro, controle dedicado de **Volume do Dispositivo (0%–150%)** com botão **Mudo** e medidor **VU em tempo real**, além de **Foto (PNG)** e **Maximizar Tela**.
   - **Painel Lateral Direito (`side-panel`, recolhível):** Seleção de dispositivo USB de vídeo e áudio por nome, pareamento automático, perfil de pré-visualização, confirmação visual de não-espelhamento, resumo da configuração de gravação e lista clicável de arquivos recentes.

2. **Aba / Modal de Configurações (`settingsModal`):**
   - Aba **Gravação & Pasta:** Seleção visual entre `1080p`, `720p` e `360p`, formato de exportação (`MP4` padrão, `MKV`, `WebM`), FPS (`60`/`30`) e seletor nativo de pasta padrão no Windows.
   - Aba **Atalhos de Teclado:** Captura interativa para **Iniciar**, **Pausar/Retomar**, **Parar**, **Mudo**, **Tela Cheia** e **Foto**, com suspensão temporária automática dos atalhos globais durante a redefinição de tecla para evitar conflitos na captura.
   - Aba **Áudio & Vídeo:** Seleção de dispositivo de saída de áudio e proteção contra mudo acidental na gravação.

3. **Modo Maximizado / Tela Cheia com HUD Flutuante (`src/renderer/js/app.js`):**
   - Ao maximizar a visualização (`⛶`, tecla `F` ou duplo clique no vídeo), os painéis laterais se ocultam, o vídeo ocupa toda a tela e um **HUD flutuante auto-ocultável** (topo + barra inferior translúcida) mantém acessíveis troca de dispositivo, volume/mudo, iniciar/pausar/parar gravação, foto e o modal de configurações sobreposto.

---

## 2. Próxima Etapa (Fase 6)

- Executar testes unitários (`vitest`) e testes E2E reais com Electron (`playwright`), capturar screenshots reais do programa rodando, compilar o instalador Windows `.exe` (`NSIS`) e validar o pacote gerado.
