# 03 — Design UX/UI, Layout e Identidade Visual do CapiView

**Idealizadora:** Elise de Milo  
**Conceito Visual:** *"Cozy Capture Studio"* — interface escura de alto contraste que coloca o jogo/dispositivo 100% em destaque no centro, cercada por controles compactos e ergonômicos com personalidade inspirada em capivaras e fotografia.

---

## 1. Mapeamento do Rascunho para a Arquitetura de Layout

A partir do rascunho de layout fornecido nos requisitos:

```text
+-------------------------------------------------------------------------+
| [≡ Menu]   CapiView   [● Dispositivo Conectado]   [1080p @ 60fps]  [_ □ ×] |
+---------------------------------------------------+---------------------+
|                                                   |  PAINEL LATERAL     |
|                                                   |  • Vídeo USB (Nome) |
|                                                   |  • Áudio USB (Nome) |
|              TELA DE VISUALIZAÇÃO                 |  • Perfil Preview   |
|                 PRINCIPAL (16:9)                  |  • Gravações Rec.   |
|          (Sem inversão / Baixa Latência)          |  • Config. Rápidas  |
|                                                   |                     |
+---------------------------------------------------+                     |
| [● Gravar] [⏸ Pausar] [■ Parar]  00:00:00  | 🔊 ━━━━━━● 100% | [📷] [⛶] |
+---------------------------------------------------+---------------------+
```

### Princípios do Layout
1. **Palco Central Dominante:** A tela de visualização ocupa a maior área possível no centro, com fundo preto puro (`#05070B`) e proporção preservada (`object-fit: contain`), sem bordas intrusivas nem textos sobrepostos durante a gameplay normal.
2. **Controles Apenas ao Redor:**
   - **Topo (Header compacto):** Botão de Menu (`≡`) para abrir/recolher a aba de Configurações ou o Painel Lateral, marca CapiView com o ícone da capivara, status da captura (resolução/FPS ao vivo) e indicador de gravação.
   - **Base (Barra de Controle):** Controles de gravação (**Iniciar**, **Pausar/Retomar**, **Parar**), cronômetro, controle dedicado de **Volume do Dispositivo** (botão Mudo + Slider + medidor de áudio em tempo real), **Capturar Foto** e botão **Maximizar Tela / Tela Cheia**.
   - **Direita (Painel Lateral Recolhível):** Seleção do dispositivo de vídeo USB por nome, seleção do dispositivo de áudio USB por nome, perfil de visualização, orientação (garantida normal por padrão) e lista das últimas gravações com acesso rápido à pasta.
3. **Aba / Painel de Configurações Completo:**
   - Acessível pelo botão de menu (`≡`) no canto superior esquerdo ou atalho rápido:
     - **Qualidade de Gravação:** Botões/Cards claros para `1080p`, `720p` e `360p` (+ seletor de FPS).
     - **Formato de Exportação:** `MP4` (padrão recomendado) + opções extras se desejado.
     - **Pasta Padrão de Saída:** Campo de leitura do caminho + botão **"Escolher Pasta..."** + botão **"Abrir Pasta"**.
     - **Atalhos de Teclado:** Capturadores interativos de tecla para **Iniciar Gravação**, **Pausar/Retomar**, **Parar Gravação**, além de Mudo, Tela Cheia e Foto, com opção de **Atalhos Globais**.
     - **Áudio & Latência:** Controle sobre vinculação de volume na gravação e dispositivo de saída de áudio.

---

## 2. Comportamento em Modo Maximizado / Tela Cheia

Para cumprir integralmente o requisito *"As funcionalidades do programa tem que funcionar mesmo quando a tela do que está sendo transmitido for maximizada"*:

1. **Dois níveis de maximização bem integrados:**
   - **Maximizar Janela do Sistema (`□`):** Mantém o layout ao redor totalmente funcional com área ampliada.
   - **Maximizar Transmissão / Modo Tela Cheia (`⛶` ou tecla `F`):** Expande a tela de visualização para 100% da janela ou 100% do monitor (escondendo painéis fixos).
2. **HUD Flutuante Inteligente no Modo Maximizado / Tela Cheia:**
   - Ao mover o mouse (ou clicar no indicador), surge suavemente uma barra flutuante translúcida na parte inferior e um cabeçalho compacto no topo com:
     - Troca rápida de dispositivo
     - Controle completo de volume e mudo
     - Botões de **Iniciar / Pausar / Parar Gravação** + cronômetro
     - Botão de **Captura de Foto**
     - Acesso direto à aba de **Configurações** (abre como modal sobreposto sem precisar sair da tela cheia!)
     - Botão **Restaurar / Sair da Tela Cheia**
   - Após 2,5 segundos de inatividade do mouse (quando não houver menu aberto nem hover sobre a barra), o HUD desaparece suavemente deixando 100% da tela livre para o jogo — mantendo apenas um micro-indicador discreto caso uma gravação esteja em andamento.
   - Todas as teclas de atalho (Iniciar, Pausar, Parar, Mudo, Foto, Sair da Tela Cheia) permanecem 100% operacionais.

---

## 3. Paleta de Cores e Tipografia

| Token | Cor | Uso |
| :--- | :--- | :--- |
| `--bg-app` | `#0F1218` | Fundo principal da janela |
| `--bg-surface` | `#171C26` | Painéis laterais, barra superior e barra inferior |
| `--bg-elevated` | `#1F2633` | Cards, inputs e modais de configuração |
| `--bg-stage` | `#05070B` | Fundo do palco de vídeo |
| `--accent-primary` | `#E09145` | Caramelo Capivara (destaque principal, sliders, foco) |
| `--accent-secondary` | `#3EC9A7` | Verde-água (dispositivo ativo, confirmação, áudio saudável) |
| `--accent-record` | `#EF4444` | Botão e indicador pulsante `REC` |
| `--accent-pause` | `#F59E0B` | Indicador de gravação pausada |
| `--text-primary` | `#F3F5F8` | Textos principais |
| `--text-secondary` | `#9CA6B8` | Rótulos auxiliares e metadados |

---

## 4. Especificação do Ícone Oficial do CapiView

Baseado na descrição idealizada e na referência de lâminas de obturador (`aperture/shutter iris`):

- **Personagem:** Uma **capivara** simpática e expressiva em estilo ilustração vetorial moderna (traços limpos, tons quentes de caramelo/marrom), segurando uma câmera fotográfica com as duas patas dianteiras, apontada diretamente para quem olha o ícone.
- **Câmera e Lente:** A câmera está posicionada à frente da capivara; o barril da lente destaca claramente um **diafragma/obturador circular de 6 lâminas geométricas** semiabertas, remetendo diretamente à imagem de referência enviada pela desenvolvedora.
- **Legibilidade Multi-tamanho:** Contraste forte para permanecer reconhecível em `16x16` (barra de tarefas), `32x32` (explorador), `48x48` (atalho) e `256x256` (`.ico` Windows e `README.md`).
