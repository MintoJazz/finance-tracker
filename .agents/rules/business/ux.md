# Diretrizes de UX (`FinanceTracker`)

Nível: **o que o usuário percebe em qualquer tela**, independente de como é implementado. Lido por design, construção e por quem implementa uma regra `DIR-FE`/`DIR-ARQ` que cite `Implementa: DIR-UX-xxx`.

**Vocabulário proibido neste arquivo:** nome de componente, hook, rota, arquivo, função ou biblioteca. Descreva o comportamento visível. Os termos de negócio seguem `business/domain.md`.

---

### [DIR-UX-001] Arquivar e restaurar pedem confirmação

- **Superfícies:** visão geral, perfil, lista de arquivados
- **Invariante:** Arquivar e restaurar sempre pedem confirmação, em todas as superfícies. Alternâncias rápidas e não destrutivas (ex.: ativar/desativar) executam direto e confirmam com aviso.
- **Gatilho (WHEN):** Ao oferecer arquivar, restaurar ou alternar estado.
- **Ação obrigatória (THEN):** Exibir confirmação antes de arquivar/restaurar; aviso após alternância rápida.
- **Antipadrão (NEVER):** Restaurar sem confirmação na lista de arquivados; diálogo de confirmação que altera o endereço da página ou o histórico do navegador.
- **Implementada por:** `DIR-FE-015`
- **Status:** confirmada
- **Origem:** `DIR-FE-015`

### [DIR-UX-002] Envio bloqueia o botão e mostra progresso

- **Superfícies:** formulários e assistentes (incluindo o passo final)
- **Invariante:** Enquanto um envio está em andamento, o botão de envio fica desabilitado e mostra indicador de progresso.
- **Gatilho (WHEN):** Ao enviar formulário ou concluir assistente.
- **Ação obrigatória (THEN):** Desabilitar e sinalizar o envio até a resposta.
- **Antipadrão (NEVER):** Permitir duplo envio ou envio sem feedback.
- **Implementada por:** `DIR-FE-012`
- **Status:** confirmada
- **Origem:** `DIR-FE-012`

### [DIR-UX-003] Carregamento mostra esqueleto do conteúdo

- **Superfícies:** telas, perfis e seções com carregamento assíncrono
- **Invariante:** Enquanto o conteúdo carrega, a tela mostra um esqueleto com a forma do conteúdo final, sem saltos de layout.
- **Gatilho (WHEN):** Ao carregar dados de forma assíncrona.
- **Ação obrigatória (THEN):** Mostrar esqueleto dedicado à seção ou tela.
- **Antipadrão (NEVER):** Tela em branco, estado vazio ou indicador genérico solto no lugar do esqueleto.
- **Implementada por:** `DIR-FE-012`
- **Status:** confirmada
- **Origem:** `DIR-FE-012`

### [DIR-UX-004] Status com rótulo e cor consistentes

- **Superfícies:** todas que exibem status (contas, ciclos, compromissos, arquivados)
- **Invariante:** Cada status tem um único rótulo, cor e ícone em todo o sistema; "arquivado" aparece igual em qualquer tela.
- **Gatilho (WHEN):** Ao exibir status ou estado.
- **Ação obrigatória (THEN):** Reusar o mesmo rótulo, cor e ícone do status em todas as superfícies.
- **Antipadrão (NEVER):** Mesmo status com textos ou cores diferentes entre telas.
- **Implementada por:** `DIR-FE-016`, `DIR-FE-021`
- **Status:** confirmada
- **Origem:** `DIR-FE-016`

### [DIR-UX-005] Falhas degradam só o que falhou

- **Superfícies:** telas com dado principal e seções secundárias
- **Invariante:** Sem sessão, o usuário vai para o login. Recurso inexistente mostra "não encontrado". Falha técnica no dado principal mostra tela de erro (não "não encontrado"). Falha em seção secundária mostra aviso ou estado vazio só naquela seção, e o resto da tela funciona. Nunca se mostram dados fictícios.
- **Gatilho (WHEN):** Ao tratar falha de carregamento.
- **Ação obrigatória (THEN):** Isolar a falha na menor parte possível da tela.
- **Antipadrão (NEVER):** Derrubar a tela por falha secundária; mostrar "não encontrado" para erro técnico; exibir dados de exemplo no lugar dos reais.
- **Implementada por:** `DIR-FE-002`
- **Status:** confirmada
- **Origem:** `DIR-FE-002`

### [DIR-UX-006] Mensagens de resultado

- **Superfícies:** toda ação do usuário
- **Invariante:** Sucesso confirma com aviso. Erro de regra de negócio mostra a mensagem específica da regra. Erro inesperado mostra mensagem genérica, sem detalhe técnico. Ações equivalentes têm a mesma prioridade de aviso.
- **Gatilho (WHEN):** Ao concluir ou falhar uma ação.
- **Ação obrigatória (THEN):** Diferenciar erro de regra (mensagem específica) de erro inesperado (mensagem genérica).
- **Antipadrão (NEVER):** Mostrar "erro inesperado" para uma regra de negócio; expor mensagem técnica.
- **Implementada por:** `DIR-FE-011`, `DIR-APP-002`
- **Status:** confirmada
- **Origem:** `DIR-FE-011`, `DIR-ARQ-004`

### [DIR-UX-007] Filtros e paginação sobrevivem a recarregar e compartilhar

- **Superfícies:** listas filtráveis
- **Invariante:** Filtros e página atual fazem parte do endereço: recarregar ou compartilhar o link reproduz a mesma lista. No celular, a lista continua carregando ao rolar.
- **Gatilho (WHEN):** Ao filtrar ou paginar uma lista.
- **Ação obrigatória (THEN):** Refletir filtro e página no endereço.
- **Antipadrão (NEVER):** Perder filtros ao recarregar.
- **Implementada por:** `DIR-FE-007`
- **Status:** confirmada
- **Origem:** `DIR-FE-007`

### [DIR-UX-008] Arquivados saem das listas, mas continuam acessíveis

- **Superfícies:** listas, perfis, lista de arquivados
- **Invariante:** Itens arquivados não aparecem nas listas padrão, mas abrem pelo link direto ou pela lista de arquivados, sinalizados como arquivados e com opção de restaurar (`DIR-DOM-010`). Exceção: o parcelamento encerrado sem nenhuma parcela (`DIR-DOM-041`) não entra na lista de arquivados nem tem restaurar; abre só pelo link direto. O acordo pontual cancelado também não tem lista nem restaurar, e não tem página (`DEC-036`).
- **Gatilho (WHEN):** Ao listar ou abrir um item arquivado.
- **Ação obrigatória (THEN):** Ocultar das listas padrão e exibir com sinalização quando aberto diretamente.
- **Antipadrão (NEVER):** Mostrar "não encontrado" para item arquivado.
- **Implementada por:** `DIR-ARQ-010`
- **Status:** confirmada
- **Origem:** `DIR-ARQ-010`; `database/boundaries.md` — "Fora do escopo do banco" (ocultação de contas removidas)

### [DIR-UX-009] Dinheiro e datas com formato único

- **Superfícies:** todas
- **Invariante:** Valores em reais e datas aparecem sempre no mesmo formato; datas de calendário (vencimento, competência) nunca mudam de dia por fuso horário.
- **Gatilho (WHEN):** Ao exibir valores ou datas.
- **Ação obrigatória (THEN):** Usar o formato padrão do sistema.
- **Antipadrão (NEVER):** Formatos divergentes entre telas; vencimento exibido um dia antes.
- **Implementada por:** `DIR-FE-017`, `DIR-ARQ-002`
- **Status:** confirmada
- **Origem:** `DIR-FE-017`, `DIR-ARQ-002`

### [DIR-UX-010] Valores e eventos apresentados na perspectiva da conta

- **Superfícies:** saldos, extratos, ciclos
- **Invariante:** O usuário vê valores (sinal e cor) e rótulos de eventos na perspectiva da conta em que está (ex.: dívida de cartão como valor a pagar; quitação como "Pagamento de fatura" no cartão e "Pagamento" na carteira), nunca o sinal técnico cru do registro.
- **Gatilho (WHEN):** Ao exibir saldo, movimento ou ciclo de uma conta.
- **Ação obrigatória (THEN):** Apresentar sinal, cor e rótulo contextualizados para a perspectiva da conta atual.
- **Antipadrão (NEVER):** Exibir o sinal técnico cru ou o mesmo rótulo genérico ignorando a perspectiva da conta.
- **Implementada por:** `DIR-ARQ-013`, `DIR-FE-021`
- **Status:** confirmada
- **Origem:** `database/boundaries.md` — "Fora do escopo do banco" (Bloco 3); refinada em 12/2026 (perspectiva por contexto)

### [DIR-UX-011] Lista no celular em duas linhas; o toque abre o painel completo do item

- **Superfícies:** toda lista de itens de domínio em tela estreita (carteiras, cartões, recorrências, parcelamentos, lançamentos, ciclos e as próximas)
- **Invariante:** Em tela estreita, cada linha tem duas linhas de texto e quatro posições: à esquerda, o nome do item e, abaixo, a informação que gera ação (vencimento, destino, atividade); à direita, um único valor, o principal, e abaixo dele a situação ou uma legenda curta. A imagem do item (ícone, cor ou iniciais) fica à esquerda do nome. Uma proporção (uso, andamento) pode aparecer como uma barra fina na borda da linha, sem aumentar a altura. A linha nunca ganha rodapé. Ao tocar, o painel do item abre sempre na mesma ordem. No topo, um cabeçalho centralizado, igual em todas as entidades, como um comprovante: a imagem do item (a mesma da linha), o nome completo em até duas linhas equilibradas, o valor em destaque (nunca cortado nem quebrado, mesmo com sete dígitos ou mais) e, abaixo, o que ele significa com a situação. Depois, alinhados à esquerda: o resumo, quando há uma proporção a mostrar, só com o complemento do valor do topo (ex.: usado/limite, pago/em aberto), sem repeti-lo; os detalhes; os vínculos, quando houver (`DIR-UX-013`); e as ações, com as destrutivas separadas no fim. O cabeçalho não tem ações. Na tela larga, a tabela pode mostrar tudo na própria linha.
- **Gatilho (WHEN):** Ao criar ou alterar qualquer lista exibida em tela estreita, ou o painel aberto pelo toque num item dela.
- **Ação obrigatória (THEN):** Montar a linha nas quatro posições e o painel na ordem acima, com a distribuição decidida pela `DIR-UX-012`.
- **Antipadrão (NEVER):** Linha com rodapé de ícones e datas, ou com valores secundários empilhados até dobrar de altura; mais de um valor na linha; painel com só o título, ou com uma ordem ou um alinhamento próprios daquela tela; resumo repetindo o valor do topo; ação destrutiva misturada às outras.
- **Implementada por:** `DIR-FE-022`, `DIR-FE-023`
- **Status:** confirmada
- **Origem:** Lista de ciclos canônica (12/2026); padrão de lista mobile e painel do item (12/2026)

### [DIR-UX-012] Toda lista decide o que fica na linha e o que vai para o painel

- **Superfícies:** toda tela com listagem de itens de domínio
- **Invariante:** Cada informação que o item tem recebe um destino explícito, e nenhuma se perde: fica **na meta** (a que gera ação), **na legenda** (situação ou rótulo curto), **na imagem ou na cor** (tipo, receita × despesa), **no cabeçalho do grupo** (o que se repetiria em várias linhas, ex.: o dia dos lançamentos), **só quando é exceção** (o padrão some: frequência mensal não aparece, anual sim; sem atividade ganha cor de alerta), **na barra** (proporção), em **forma mais curta** (data relativa, valor sem centavos), **só no painel** (nome completo, data exata, valores secundários, período) ou **no vínculo** (outra entidade que o usuário pode abrir, `DIR-UX-013`). A situação ocupa a legenda quando existe. O que vai só para o painel aparece obrigatoriamente nos detalhes ou no resumo dele.
- **Gatilho (WHEN):** Ao criar uma tela com listagem, acrescentar uma informação ao item de uma lista existente ou mudar o que a linha mostra.
- **Ação obrigatória (THEN):** Antes de montar a linha, listar todas as informações do item e escolher o destino de cada uma; registrar essa escolha junto da linha, para a próxima mudança partir dela.
- **Antipadrão (NEVER):** Decidir a linha só pelo que cabe, sem conferir onde foi parar o resto; informação que não está nem na linha nem no painel; repetir na linha o que o cabeçalho do grupo já mostra; mostrar o valor padrão em todas as linhas (ex.: "Mensal" em todas).
- **Implementada por:** `DIR-FE-023`
- **Status:** confirmada
- **Origem:** padrão de lista mobile e painel do item (12/2026)

### [DIR-UX-013] O painel leva às entidades ligadas ao item pelo bloco de vínculos

- **Superfícies:** o painel aberto pelo toque num item de lista (`DIR-UX-011`)
- **Invariante:** Detalhes informa, Vínculos navega, Ações altera. Quando o item está ligado a outras entidades que têm página própria (a categoria da recorrência, o cartão do parcelamento, a fatura do lançamento), elas aparecem num bloco "Vínculos", entre os detalhes e as ações. Cada vínculo é uma linha com a imagem da entidade (a mesma da lista dela), a relação em texto pequeno ("Categoria", "Carteira de origem"), o nome completo em até duas linhas e uma seta. A linha inteira é tocável e abre a página da entidade; voltar retorna à tela de origem. O bloco some quando não há vínculos.
- **Só vínculo direto:** aparece a entidade que o próprio item aponta. Coleções ("parcelas desta compra") ficam nas ações ou na página. A entidade cuja página já está aberta não aparece. Entidade sem página própria fica nos detalhes, como texto. A categoria é a exceção: enquanto a tela dela não existe (`DEC-027`), continua no bloco de vínculos com imagem e nome, sem seta e sem toque.
- **Gatilho (WHEN):** Ao criar ou alterar o painel de um item ligado a outra entidade.
- **Ação obrigatória (THEN):** Mostrar cada entidade ligada no bloco de vínculos, com a relação nomeada do ponto de vista do item aberto.
- **Antipadrão (NEVER):** Repetir nos detalhes o que está nos vínculos; nome clicável no meio dos detalhes; ação "Abrir fatura" ou "Ver categoria" para o que já é vínculo; abrir outro painel por cima do atual (em tela larga, a edição do próprio item abre aninhada, `DIR-UX-014`); seta em linha que não leva a lugar nenhum; vínculo sem dizer qual é a relação.
- **Implementada por:** `DIR-ARQ-016`, `DIR-FE-024`
- **Status:** confirmada
- **Origem:** Padrão de vínculos entre entidades (12/2026)

### [DIR-UX-014] Em tela larga, o que complementa a tela abre ao lado dela

- **Superfícies:** telas de lista e de perfil em tela larga já convertidas (hoje, carteiras, cartões, recorrências, parcelamentos e planner)
- **Invariante:** O conteúdo principal fica centralizado e com largura limitada. Detalhe, criação, edição e arquivados abrem ao lado dele, encostados no conteúdo e não na borda da janela, sem bloquear a tela: a lista continua visível e em uso, e a linha do item aberto fica marcada. Escolher outra linha, ou abrir algo que não se empilha, troca o que está ao lado, e fechar deixa só a lista, sem voltar ao anterior. Editar ou ajustar a partir do painel do item, ou abrir o extrato de uma linha da simulação do planner, abre aninhado, na frente dele, e fechar volta para ele. No perfil, a página é uma coluna só: a identidade e os números ficam num cartão no topo, seguidos do navegador de período (quando há), dos filtros em etiquetas e da lista, e a linha escolhida abre o detalhe ao lado. O lado esquerdo é só do menu, um painel igual aos outros: menu, conteúdo e painel ficam centralizados como um grupo, e o cabeçalho acompanha a largura dele. O menu some por completo quando fechado, e essa escolha é lembrada. O menu só fica ao lado quando o conteúdo mantém a largura inteira. Em largura intermediária, ou quando um painel abre e não cabem os três, ele fica escondido e, quando chamado, abre por cima da tela, sem empurrar o conteúdo, e sai ao escolher uma tela ou clicar fora; a escolha feita com ele ao lado volta quando há largura. No cabeçalho, o botão do que está aberto fica marcado e, clicado de novo, fecha; o nome do item só aparece ali quando sai de vista no conteúdo. Se o painel for fechado ou trocado com alterações não salvas, o sistema pergunta antes de descartar. As operações (pagar, receber, marcar um pagamento) abrem de qualquer tela, também ao lado, na frente do que já estiver aberto, que fica guardado como estava e volta quando elas fecham; abrir outra operação toma o lugar da primeira. Só as confirmações abrem em janela.
- **Gatilho (WHEN):** Ao criar ou converter uma tela de lista em tela larga.
- **Ação obrigatória (THEN):** Abrir ao lado o que complementa a lista e reservar a janela para confirmações.
- **Antipadrão (NEVER):** Dois painéis lado a lado na direita; painel à esquerda; janela no centro para criar, editar ou registrar uma operação numa tela convertida; perder em silêncio o que foi digitado; faixa de ícones no lugar do menu fechado.
- **Implementada por:** `DIR-FE-033`
- **Status:** confirmada
- **Origem:** Layout de desktop com painéis laterais (12/2026), `DEC-037`, `DEC-044`

### [DIR-UX-015] No celular, o cabeçalho só tem botões e as ações ficam embaixo

- **Superfícies:** todas as telas da área logada em tela estreita
- **Invariante:** O cabeçalho tem no máximo dois botões, soltos sobre a tela e sempre à vista: voltar, à esquerda, quando a tela tem para onde voltar, e o menu, à direita. O nome da tela é o título do conteúdo e sobe com a página; no perfil, o nome fica na identidade do item, e a cor dele vai até o topo. O menu abre do lado do botão, como um painel solto da borda, com todas as telas à vista. As ações ficam numa barra flutuante embaixo: as em destaque (receber e pagar) em pílulas, que rolam para o lado quando não cabem, e um botão fixo que abre as ações da tela. A simulação do planner é uma segunda barra, mais fina e em cima da primeira, só enquanto há ciclos marcados: um X desmarca todos e o restante dela abre a simulação.
- **Gatilho (WHEN):** Ao criar uma tela ou uma ação para tela estreita.
- **Ação obrigatória (THEN):** Registrar a ação da tela na barra de baixo e dar à tela um nome no conteúdo.
- **Antipadrão (NEVER):** Título ou ação no cabeçalho do celular; outro botão flutuante ao lado da barra de ações; nome da tela repetido.
- **Status:** confirmada
- **Origem:** Cabeçalho, menu e ações do celular (12/2026)

### [DIR-UX-016] Em tela larga, o que é opcional fica em linhas fixas no fim do formulário

- **Superfícies:** formulários em tela larga com campos que dá para deixar como estão (hoje, recorrência, parcelamento e operação)
- **Invariante:** O obrigatório vem primeiro, como campo comum. O opcional fica num bloco "Opcional", com uma linha de altura fixa por opção: o nome e, ao lado, em texto apagado, o que acontece se ninguém mexer ("No fim do mês", "Escolher ao pagar"). O que se escolhe abre uma lista ao lado do formulário, na altura da linha e sempre com busca, sem cobrir os outros campos; o que se digita é digitado na própria linha. Escolhido, o valor toma o lugar do texto e um "x" devolve o padrão. O formulário nunca muda de altura por causa de uma opção. O que precisa de vários campos, como criar uma categoria, abre um painel por cima e volta com o resultado; fechar esse painel não fecha nem descarta o formulário. Em formulário de etapas, as etapas ficam todas à vista, uma aberta por vez, a concluída vira uma linha com o resumo e um lápis para voltar, e o bloco "Opcional" fica na última. Pílula, no computador, é só para o que muda o que está sendo criado ou como ele conta (hoje, "Marcar lançamento" e "Já está no total da fatura"), e ligar ou desligar não perde o que já foi preenchido. Em formulário de etapas, fica acima delas, à vista em todas; em formulário de uma tela só, no fim, para não empurrar os campos quando aparece.
- **Gatilho (WHEN):** Ao incluir um campo opcional num formulário de tela larga.
- **Ação obrigatória (THEN):** Dar a ele uma linha no bloco, com o texto do padrão, usando os componentes e as medidas que o projeto já tem; depois de escolher ou fechar, devolver o foco à linha.
- **Antipadrão (NEVER):** Opção que faz um campo aparecer no meio do formulário; lista sem busca, ou por cima dos outros campos quando há espaço ao lado; opção que muda o que outro campo é (o cartão, no parcelamento) no bloco, em vez de campo comum antes dele; linha que diz só "Opcional" ou "Nenhum", sem contar o que acontece; campo obrigatório dentro do bloco; medida, cor ou controle copiado de um protótipo, que só serve para decidir o comportamento; pedir confirmação para fechar o painel de apoio; pílula, no computador, para ligar um campo opcional.
- **Status:** confirmada
- **Origem:** `DEC-041` e `DEC-044` (01/01/2027), `DEC-049` (02/01/2027)
