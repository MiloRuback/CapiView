# Documentação do Projeto CapiView

> **Autora / Idealizadora:** Elise de Milo  
> **Repositório:** [MiloRuback/CapiView](https://github.com/MiloRuback/CapiView)  
> **Plataforma Alvo:** Windows 10 / Windows 11 (`.exe` / Instalador NSIS via Electron)  
> **Propósito:** Visualizador e gravador de baixa latência para placas de captura USB (ex.: Nintendo Switch Dock → Placa de Captura HDMI-USB → Notebook).

---

## Índice da Documentação

| Documento | Conteúdo | Status |
| :--- | :--- | :--- |
| [01-ESPECIFICACAO-REQUISITOS.md](./01-ESPECIFICACAO-REQUISITOS.md) | Requisitos funcionais, não-funcionais, casos de uso, restrições e critérios de aceitação | Concluído |
| [02-ARQUITETURA-E-PIPELINES.md](./02-ARQUITETURA-E-PIPELINES.md) | Arquitetura Electron, pipeline de vídeo/áudio anti-input lag, pipeline de gravação MP4 com FFmpeg, atalhos e instalador NSIS | Concluído |
| [03-DESIGN-UX-UI-E-IDENTIDADE.md](./03-DESIGN-UX-UI-E-IDENTIDADE.md) | Identidade visual, especificação do ícone (Capivara + Lente Shutter), layout ao redor da tela principal e modo maximizado/tela cheia | Concluído |
| [04-PLANO-DE-DESENVOLVIMENTO.md](./04-PLANO-DE-DESENVOLVIMENTO.md) | Cronograma técnico por fases, definição de pronto (DoD), estratégia de testes e gestão de riscos | Concluído |

---

## Relatórios de Desenvolvimento e Implementação (`docs/reports/`)

Conforme solicitado nas diretrizes do projeto, cada fase implementada gera um relatório técnico registrando tudo que foi construído, decisões tomadas, arquivos criados/alterados e resultados de testes:

- [00-RELATORIO-PLANEJAMENTO.md](./reports/00-RELATORIO-PLANEJAMENTO.md) — Relatório da Fase 0: Especificação, Arquitetura e Planejamento Completo.
- [01-RELATORIO-FASE1-ESTRUTURA-E-ICONE.md](./reports/01-RELATORIO-FASE1-ESTRUTURA-E-ICONE.md) — Relatório da Fase 1: Ícone Oficial (Capivara + Obturador), Dependências e Config NSIS.
- [02-RELATORIO-FASE2-CAPTURA-VIDEO-AUDIO.md](./reports/02-RELATORIO-FASE2-CAPTURA-VIDEO-AUDIO.md) — Relatório da Fase 2: Núcleo Electron e Engine de Vídeo/Áudio Baixa Latência.
- [03-RELATORIO-FASE3-E-4-GRAVACAO-CONFIG-ATALHOS.md](./reports/03-RELATORIO-FASE3-E-4-GRAVACAO-CONFIG-ATALHOS.md) — Relatório das Fases 3 e 4: Gravação MP4 (FFmpeg), Configurações Persistentes e Atalhos.
- [04-RELATORIO-FASE5-INTERFACE-MAXIMIZADA.md](./reports/04-RELATORIO-FASE5-INTERFACE-MAXIMIZADA.md) — Relatório da Fase 5: Interface Principal, Aba de Configurações e Modo Maximizado (HUD).
- [06-RELATORIO-HUD-TELA-CHEIA.md](./reports/06-RELATORIO-HUD-TELA-CHEIA.md) — Correção da ocultação do HUD, gravação e exportação em tela cheia.
- [05-RELATORIO-FINAL-TESTES-INSTALADOR.md](./reports/05-RELATORIO-FINAL-TESTES-INSTALADOR.md) — Relatório da Fase 6: Testes Unitários/E2E, Instalador NSIS (`.exe`) e Inspeção Anti-404 do Download.
