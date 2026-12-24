<div align="center">

<img src="assets/icons/icon-256.png" alt="Ícone oficial do CapiView — Capivara com câmera e lente de obturador" width="140" />

# CapiView

**Visualizador e gravador de baixa latência para placas de captura USB e Nintendo Switch no Windows**

*Idealizado e desenvolvido por **Elise de Milo***

[![Download CapiView para Windows](https://img.shields.io/badge/⬇_DOWNLOAD_CAPIVIEW-Instalador_Windows_(.exe)-E09145?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/MiloRuback/CapiView/releases/latest/download/CapiView-Setup.exe)

[![Último Release](https://img.shields.io/badge/Ver_Release_Mais_Recente-v1.0.0-3EC9A7?style=flat-square&logo=github)](https://github.com/MiloRuback/CapiView/releases/latest)
[![Licença MIT](https://img.shields.io/badge/Licença-MIT-blue?style=flat-square)](./LICENSE)
[![Plataforma Windows](https://img.shields.io/badge/Windows-10%20%2F%2011%20(x64)-0078D6?style=flat-square&logo=windows)](https://github.com/MiloRuback/CapiView/releases/latest)

</div>

---

## O que é o CapiView?

O **CapiView** é um aplicativo desktop para Windows (`.exe`) pensado para quem conecta uma **placa de captura USB** ao notebook ou PC — especialmente para jogar **Nintendo Switch** (via Dock HDMI), outros consoles ou visualizar câmeras USB diretamente na tela do computador sem complicações, sem atraso de resposta e **sem inverter a imagem**.

### Para que ele pode ser usado?
- **Jogar Nintendo Switch e outros consoles no notebook:** Transforma a tela do seu notebook no monitor do console via placa de captura HDMI-USB com **baixíssimo input lag**.
- **Visualização fiel sem espelhamento:** Menus, legendas e jogos aparecem na orientação original correta (ao contrário de apps comuns de webcam que espelham o vídeo).
- **Gravar gameplays e tutoriais em MP4:** Salva gravações direto em `.mp4` (H.264 + AAC) nas qualidades **1080p**, **720p** ou **360p** na pasta padrão escolhida por você.
- **Controlar apenas o volume da placa de captura:** Ajuste ou silencie o som vindo do Switch/placa de captura diretamente dentro do CapiView (0% a 150%), sem precisar alterar o volume de outros programas no Windows.
- **Jogar em tela maximizada sem perder controle:** Ao maximizar a visualização ou entrar em Tela Cheia, um HUD flutuante elegante e seus atalhos continuam funcionando normalmente.

---

## Capturas do Programa em Funcionamento

### Tela Principal — Visualização Centralizada e Controles ao Redor
![Tela principal do CapiView com visualização central sem inversão e controles ao redor](docs/images/capiview-main.png)

### Modo Maximizado / Tela Cheia com HUD Flutuante Funcional
Mesmo com a transmissão maximizada, você continua controlando volume, mudo, gravação (Iniciar / Pausar / Parar), foto, troca de dispositivo e configurações pelo HUD flutuante ou atalhos:
![Modo maximizado com HUD flutuante ativo durante gravação](docs/images/capiview-fullscreen-hud.png)

### Configurações de Gravação (1080p / 720p / 360p, MP4 e Pasta Padrão) e Atalhos
| Qualidade, Formato e Pasta Padrão | Atalhos Personalizáveis |
| :---: | :---: |
| ![Aba de configurações de gravação e pasta](docs/images/capiview-settings.png) | ![Aba de configuração de teclas de atalho](docs/images/capiview-hotkeys.png) |

---

## Principais Funcionalidades

- **Seleção de dispositivo USB por nome:** Identifica automaticamente placas de captura e entradas de áudio USB pelo nome amigável, com atualização automática ao plugar/desplugar cabos.
- **Zero inversão de imagem & baixo input lag:** Pipeline direto do stream USB para `<video>` acelerado por GPU (sem canvas intermediário) e switches anti-throttling.
- **Controle dedicado de áudio do dispositivo:**
  - Slider de **0% a 150%** para o áudio vindo da placa de captura
  - Botão de **Mudo** rápido e medidor **VU em tempo real**
  - Pareamento automático do áudio HDMI/USB com a placa de vídeo selecionada
- **Gravação completa (Iniciar, Pausar/Retomar e Parar):**
  - Qualidades selecionáveis: **`1080p` Full HD**, **`720p` HD** e **`360p` Compacto**
  - Formato padrão **`MP4`** (`H.264 + AAC + faststart`) com FFmpeg integrado — também oferece `MKV` e `WebM`
  - Escolha de **pasta padrão** para salvar gravações e fotos instantâneas (`PNG`) automaticamente
- **Teclas de atalho configuráveis:**
  - Configure teclas independentes para **Iniciar Gravação** (`F9`), **Pausar/Retomar** (`F10`), **Parar** (`F11`), **Mudo** (`M`), **Maximizar Tela** (`F`) e **Foto** (`F8`), com suporte a atalhos globais no Windows.
- **Modo de Teste Integrado:** Inclui um **Sinal de Teste HDMI (Simulação)** para testar volume, resolução, layout e gravação MP4 mesmo antes de plugar a placa de captura.

---

## Como Baixar e Instalar

1. Clique no botão **[Download CapiView](https://github.com/MiloRuback/CapiView/releases/latest/download/CapiView-Setup.exe)** acima (ou acesse a página de [Releases](https://github.com/MiloRuback/CapiView/releases/latest)) para baixar o instalador `CapiView-Setup.exe`.
2. Execute o `CapiView-Setup.exe` e siga o assistente passo a passo:
   - Aceite os termos da licença MIT
   - **Escolha a pasta onde deseja instalar** o CapiView
   - **Marque ou desmarque** se deseja criar atalhos na **Área de Trabalho** e no **Menu Iniciar**
   - Conclua a instalação e abra o programa!

> **Nota:** Não é necessário instalar FFmpeg ou codecs à parte — todo o motor de exportação MP4 já vem incluído no instalador.

---

## Atalhos Padrão

| Ação | Tecla Padrão | Personalizável? |
| :--- | :---: | :---: |
| Iniciar Gravação | `F9` | Sim |
| Pausar / Retomar Gravação | `F10` | Sim |
| Parar e Salvar Gravação | `F11` | Sim |
| Silenciar / Ativar Volume do Dispositivo | `M` | Sim |
| Maximizar / Restaurar Tela | `F` (ou duplo clique no vídeo) | Sim |
| Capturar Foto (PNG) | `F8` | Sim |

---

## Desenvolvimento Local e Testes

```bash
# 1. Instalar dependências
npm install

# 2. Executar o CapiView em modo desenvolvimento
npm start

# 3. Rodar testes unitários (Vitest)
npm test

# 4. Rodar testes ponta a ponta reais no Electron (Playwright + verificação FFmpeg)
npm run test:e2e

# 5. Gerar o instalador Windows (.exe) em dist/CapiView-Setup.exe
npm run build:win
```

---

## Documentação e Relatórios de Desenvolvimento

Toda a documentação de planejamento, arquitetura, design e os relatórios detalhados de cada etapa implementada estão organizados em [`docs/`](./docs/README.md):

- [Especificação de Requisitos](./docs/01-ESPECIFICACAO-REQUISITOS.md)
- [Arquitetura Técnica e Pipelines](./docs/02-ARQUITETURA-E-PIPELINES.md)
- [Design UX/UI e Identidade Visual](./docs/03-DESIGN-UX-UI-E-IDENTIDADE.md)
- [Plano de Desenvolvimento](./docs/04-PLANO-DE-DESENVOLVIMENTO.md)
- [Relatórios de Implementação](./docs/reports/)

---

## Licença

Distribuído sob a licença **MIT**. Consulte o arquivo [`LICENSE`](./LICENSE) para mais detalhes.

© 2026 **Elise de Milo**
