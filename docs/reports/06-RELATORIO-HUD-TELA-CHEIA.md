# Relatório 06 — Correção do HUD em Tela Cheia

## Ajustes implementados

- O HUD agora se oculta após **2,5 segundos** sem atividade, conforme a especificação de interface.
- Ao o cursor sair da janela do CapiView, todos os elementos sobrepostos da tela cheia são ocultados imediatamente: cabeçalho, controles inferiores, indicador de gravação e progresso de exportação.
- A atividade do mouse, clique ou teclado revela o HUD novamente enquanto a tela cheia estiver ativa.
- Antes de ocultar o HUD, o foco de seus controles é removido. Isso corrige o caso em que, a partir da segunda entrada em tela cheia, um botão ainda focado impedia a ocultação automática.

## Validação

- Testes unitários: `npm test` — 10 testes aprovados.
- O cenário E2E passou a verificar a ocultação por inatividade e a ocultação do indicador de gravação ao sair da janela.
