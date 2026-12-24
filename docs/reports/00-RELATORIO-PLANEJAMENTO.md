# Relatório 00 — Documentação e Planejamento Inicial

**Data:** 2026-12-24  
**Fase:** Fase 0 — Documentação, Requisitos e Planejamento Técnico  
**Status:** Concluído  

---

## 1. Resumo das Atividades Realizadas

Antes de iniciar a codificação do **CapiView**, foi conduzida uma análise completa dos requisitos fornecidos por **Elise de Milo** e da infraestrutura disponível no repositório `C:\Users\rubac\Documents\GitHub\CapiView`.

### Verificações de Ambiente Executadas
- Node.js `v26.3.1` e npm `11.16.0` disponíveis e operacionais.
- Python `3.12.8` com `Pillow (PIL) 13.0.0` disponível para processamento de ícones multi-resolução (`.ico` / `.png`).
- Repositório Git configurado com remoto `https://github.com/MiloRuback/CapiView.git` na branch `main`.
- Pacotes alvo verificados no registro npm: `electron` (`45.8.2`), `electron-builder` (`26.18.0`), `ffmpeg-static` (`5.3.0`).

---

## 2. Documentos Gerados

| Arquivo | Descrição |
| :--- | :--- |
| [docs/README.md](../README.md) | Índice mestre da documentação técnica e relatórios |
| [docs/01-ESPECIFICACAO-REQUISITOS.md](../01-ESPECIFICACAO-REQUISITOS.md) | 12 Requisitos Funcionais, 7 Requisitos Não-Funcionais, casos de uso do Nintendo Switch e critérios de aceitação |
| [docs/02-ARQUITETURA-E-PIPELINES.md](../02-ARQUITETURA-E-PIPELINES.md) | Arquitetura Electron segura, pipeline zero-canvas anti-input lag, grafo Web Audio, gravação streaming + FFmpeg MP4 e esquema de persistência |
| [docs/03-DESIGN-UX-UI-E-IDENTIDADE.md](../03-DESIGN-UX-UI-E-IDENTIDADE.md) | Mapeamento fiel do wireframe, sistema de cores, HUD flutuante em modo maximizado/tela cheia e especificação do ícone |
| [docs/04-PLANO-DE-DESENVOLVIMENTO.md](../04-PLANO-DE-DESENVOLVIMENTO.md) | Plano em 6 fases com entregáveis, testes e matriz de riscos/mitigações |

---

## 3. Próxima Etapa (Fase 1)

1. Gerar a arte do ícone oficial (capivara segurando câmera apontada para quem vê, com lâminas de obturador visíveis na lente) e gerar os assets `.ico` e `.png`.
2. Inicializar `package.json`, instalar dependências (`electron`, `ffmpeg-static`, `electron-builder`, ferramentas de teste) e inspecionar templates NSIS para configurar o instalador Windows corretamente.
3. Emitir o **Relatório 01** ao concluir a Fase 1.
