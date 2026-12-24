# 01 — Especificação de Requisitos do CapiView

**Projeto:** CapiView  
**Desenvolvedora / Idealizadora:** Elise de Milo  
**Versão da Especificação:** 1.0  
**Data:** 2026-12-24  

---

## 1. Visão Geral e Problema Resolvido

Ao conectar consoles como o **Nintendo Switch** (via Dock HDMI) a uma **placa de captura USB** ligada a um notebook Windows, usuários frequentemente enfrentam obstáculos em softwares genéricos de câmera ou suítes pesadas de streaming:

1. **Espelhamento indesejado da imagem** (softwares de webcam invertem o vídeo horizontalmente por padrão, tornando textos e interfaces de jogos ilegíveis).
2. **Input lag elevado** causado por buffers extras, reprocessamento em canvas ou decodificação inadequada.
3. **Ausência de controle direto e rápido do volume do áudio capturado** (ex.: ajustar ou silenciar o som do jogo emitido pela placa de captura no notebook sem mexer no mixer inteiro do Windows).
4. **Complexidade excessiva** quando tudo o que se deseja é uma tela limpa no centro para jogar e gravar com facilidade.
5. **Controles inacessíveis em tela cheia / maximizada** (usuário maximiza a gameplay e não consegue pausar gravação, ajustar volume ou trocar dispositivo sem sair do modo maximizado).

O **CapiView** resolve todos esses pontos oferecendo um aplicativo desktop Windows (`.exe` com instalador completo) leve, direto, responsivo e pensado especificamente para visualização em tempo real e gravação de dispositivos USB de captura.

---

## 2. Escopo e Casos de Uso Principais

### Caso de Uso 01 — Jogar Nintendo Switch no Notebook via Placa de Captura
1. A usuária conecta o cabo HDMI da Dock do Nintendo Switch na placa de captura USB e conecta a placa ao notebook.
2. Abre o **CapiView**.
3. Seleciona o dispositivo de vídeo pelo **nome** (ex.: `USB3.0 Capture` ou `Cam Link / HDMI Capture`).
4. O CapiView exibe o sinal em **orientação original (sem espelhar/inverter)** com latência mínima.
5. O áudio correspondente da placa de captura é roteado para o notebook e pode ser ajustado pelo controle de volume dedicado do aplicativo.
6. A usuária maximiza a tela de visualização (ou entra em Tela Cheia) para jogar confortavelmente, mantendo acesso a volume, gravação e atalhos.

### Caso de Uso 02 — Gravar Gameplay em MP4 com Qualidade e Pasta Configuradas
1. Na aba/painel de **Configurações**, a usuária define:
   - Qualidade de gravação: `1080p`, `720p` ou `360p`.
   - Formato de exportação: `MP4` (padrão; com suporte extensível no seletor).
   - Pasta padrão de destino (ex.: `C:\Users\...\Videos\CapiView`).
   - Teclas/atalhos para **Iniciar**, **Pausar/Retomar** e **Parar** gravação.
2. Mesmo com a tela maximizada, pressiona a tecla configurada de **Iniciar** (ou o botão na barra flutuante).
3. Pausa e retoma a gravação conforme necessário pela tecla de **Pausar**.
4. Ao pressionar **Parar**, o arquivo `.mp4` finalizado é gravado automaticamente na pasta padrão escolhida.

---

## 3. Requisitos Funcionais (RF)

| ID | Requisito | Descrição Detalhada | Prioridade |
| :--- | :--- | :--- | :--- |
| **RF01** | Seleção de dispositivo USB por nome | Listar dispositivos de captura de vídeo (`videoinput`) e áudio (`audioinput`) conectados via USB exibindo seus nomes amigáveis do sistema, com detecção automática de conexão/desconexão (`devicechange`) e botão de atualizar. | Crítica |
| **RF02** | Visualização sem inversão de imagem | Renderizar o fluxo de vídeo na orientação fiel original (`scaleX(1)`), garantindo que menus, legendas e gameplay não apareçam espelhados. Incluir toggle explícito opcional de espelhamento apenas para casos atípicos (desativado por padrão). | Crítica |
| **RF03** | Tela principal centralizada | Manter a área de visualização de vídeo como elemento dominante no centro da janela, posicionando controles e painéis apenas ao redor da tela. | Crítica |
| **RF04** | Controle dedicado de volume do dispositivo | Permitir selecionar/parear a entrada de áudio do dispositivo USB e alterar seu volume em tempo real dentro do CapiView (0% a 150%, botão de Mudo, medidor visual de nível de áudio e seletor opcional de dispositivo de saída). | Crítica |
| **RF05** | Gravação da tela do dispositivo | Gravar vídeo e áudio do dispositivo visualizado com controles de **Iniciar**, **Pausar/Retomar** e **Parar**, cronômetro de duração, indicador visual `REC`/`PAUSED` e histórico recente de gravações. | Crítica |
| **RF06** | Configurações de qualidade e formato | Aba/modal de Configurações com seleção de qualidade de gravação (**1080p**, **720p**, **360p**), taxa de quadros alvo (60 fps / 30 fps) e formato de exportação (**MP4** padrão, com opção adicional opcional como MKV/WebM). | Crítica |
| **RF07** | Seleção de pasta padrão de saída | Permitir escolher e persistir uma pasta padrão no Windows via diálogo nativo para envio direto das gravações e capturas, além de atalho para abrir a pasta no Explorador de Arquivos. | Crítica |
| **RF08** | Atalhos configuráveis (Iniciar / Pausar / Parar) | Permitir configurar teclas ou combinações independentes para **Iniciar Gravação**, **Pausar/Retomar Gravação** e **Parar Gravação** (e atalhos auxiliares como Mudo, Tela Cheia e Foto), com suporte a atalhos globais e na janela. | Crítica |
| **RF09** | Funcionamento pleno em modo maximizado / tela cheia | Todas as funcionalidades essenciais (trocar dispositivo, volume/mudo, iniciar/pausar/parar gravação, foto, configurações e atalhos) devem continuar funcionando quando a janela ou a tela de transmissão estiver maximizada ou em tela cheia, via HUD flutuante auto-ocultável e hotkeys. | Crítica |
| **RF10** | Captura de foto (Screenshot) | Permitir tirar captura instantânea (PNG) da tela visualizada em um clique ou atalho, salvando na pasta configurada (coerente com a temática de câmera). | Recomendada |
| **RF11** | Persistência de preferências | Salvar automaticamente último dispositivo selecionado, volume, qualidade, formato, pasta de saída e atalhos entre sessões do aplicativo. | Alta |
| **RF12** | Instalador Windows completo (`.exe`) | Gerar instalador Windows (NSIS) que permita ao usuário escolher o diretório de instalação e marcar/desmarcar a criação de atalhos na **Área de Trabalho** e no **Menu Iniciar**. | Crítica |
| **RF13** | Botão de Download validado no GitHub | O `README.md` do repositório deve conter um botão de Download funcional levando ao release mais recente e baixando o instalador `.exe`, **sem nunca retornar erro `404 Not Found`**, devendo a URL e o artefato publicado serem inspecionados e validados. | Crítica |

---

## 4. Requisitos Não-Funcionais (RNF)

| ID | Requisito | Critério Mensurável |
| :--- | :--- | :--- |
| **RNF01** | Baixíssimo Input Lag | O caminho de pré-visualização não deve usar cópia por `<canvas>` nem buffers intermediários em JavaScript; deve usar `<video>` acelerado por GPU diretamente sobre `MediaStream` com `latencyHint: 'interactive'` para áudio e flags Chromium anti-throttling. |
| **RNF02** | Estabilidade durante gravações longas | A gravação deve gravar chunks em streaming no disco temporário (sem acumular vídeo inteiro na RAM) antes da finalização/remuxagem FFmpeg para MP4. |
| **RNF03** | Compatibilidade do arquivo MP4 | Arquivos exportados em `.mp4` devem usar codec H.264 (`libx264` / `yuv420p`) e áudio AAC (`aac`) com flag `faststart`, reproduzíveis nativamente no Windows Media Player, VLC, navegadores e editores de vídeo. |
| **RNF04** | Segurança Electron | `contextIsolation: true`, `nodeIntegration: false`, comunicação restrita via `contextBridge` em `preload.js` com validação estrita de caminhos e canais IPC. |
| **RNF05** | Modo de demonstração / fallback sem hardware | Caso nenhuma placa física esteja conectada durante testes ou demonstração, o app deve exibir estado vazio informativo claro e oferecer um **Gerador de Sinal de Teste (Modo Simulação)** opcional para validação de interface, áudio, volume e gravação MP4. |
| **RNF06** | Identidade visual dedicada | Ícone customizado de capivara segurando câmera apontada ao espectador com lâminas de obturador visíveis na lente, empacotado em `.ico` multi-resolução e `.png`. |
| **RNF07** | Repositório GitHub profissional | Repositório com `LICENSE`, `README.md` detalhado com capturas reais de execução, botão de Download apontando para o release mais recente e diretório `docs/` com planejamento e relatórios. |

---

## 5. Critérios de Aceitação Globais

- [ ] Programa inicia como aplicativo desktop Windows (Electron) e empacota em instalador `.exe` (NSIS).
- [ ] Ao conectar um dispositivo USB de vídeo/áudio, seu nome aparece na seleção de dispositivos e o vídeo renderiza **sem inversão horizontal**.
- [ ] Volume do dispositivo de áudio pode ser ajustado em tempo real (0% a 150%) e silenciado dentro do app.
- [ ] Aba/painel de Configurações permite escolher `1080p`, `720p` ou `360p`, formato `MP4`, pasta de destino padrão e teclas personalizadas para **Iniciar**, **Pausar** e **Parar** gravação.
- [ ] Modo maximizado / tela cheia mantém controles acessíveis (HUD flutuante + atalhos funcionais).
- [ ] Gravação gera arquivo `.mp4` válido na resolução escolhida dentro da pasta padrão configurada.
- [ ] Instalador `.exe` exibe seleção de pasta de instalação e opções de atalho na Área de Trabalho e Menu Iniciar.
- [ ] Botão de Download no GitHub aponta para o release mais recente e para o nome exato do instalador publicado, inspecionado e validado sem erro `404 Not Found`.
- [ ] Pasta `docs/` contém documentação inicial completa e relatórios atualizados das implementações.
