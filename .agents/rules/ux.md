# Diretrizes de UX (`FinanceTracker`)

Nível: **o que o usuário percebe em qualquer tela**, independente de como é implementado. Lido por design, construção e por quem implementa uma regra `DIR-FE`/`DIR-ARQ` que cite `Implementa: DIR-UX-xxx`.

**Vocabulário proibido neste arquivo:** nome de componente, hook, rota, arquivo, função ou biblioteca. Descreva o comportamento visível. Os termos de negócio seguem `domain.md`.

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
- **Implementada por:** `DIR-FE-016`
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
- **Implementada por:** `DIR-FE-011`, `DIR-ARQ-004`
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
- **Invariante:** Itens arquivados não aparecem nas listas padrão, mas abrem pelo link direto ou pela lista de arquivados, sinalizados como arquivados e com opção de restaurar (`DIR-DOM-010`).
- **Gatilho (WHEN):** Ao listar ou abrir um item arquivado.
- **Ação obrigatória (THEN):** Ocultar das listas padrão e exibir com sinalização quando aberto diretamente.
- **Antipadrão (NEVER):** Mostrar "não encontrado" para item arquivado.
- **Implementada por:** `DIR-ARQ-010`
- **Status:** confirmada
- **Origem:** `DIR-ARQ-010`; `db.md` — "Fora do escopo do banco" (ocultação de contas removidas)

### [DIR-UX-009] Dinheiro e datas com formato único

- **Superfícies:** todas
- **Invariante:** Valores em reais e datas aparecem sempre no mesmo formato; datas de calendário (vencimento, competência) nunca mudam de dia por fuso horário.
- **Gatilho (WHEN):** Ao exibir valores ou datas.
- **Ação obrigatória (THEN):** Usar o formato padrão do sistema.
- **Antipadrão (NEVER):** Formatos divergentes entre telas; vencimento exibido um dia antes.
- **Implementada por:** `DIR-FE-017`, `DIR-ARQ-002`
- **Status:** confirmada
- **Origem:** `DIR-FE-017`, `DIR-ARQ-002`

### [DIR-UX-010] Sinal do valor na perspectiva da conta

- **Superfícies:** saldos, extratos, ciclos
- **Invariante:** O usuário vê valores na perspectiva da conta (ex.: dívida de cartão como valor a pagar), não o sinal técnico do registro.
- **Gatilho (WHEN):** Ao exibir saldo ou movimento de uma conta.
- **Ação obrigatória (THEN):** Apresentar sinal e cor conforme o tipo da conta.
- **Antipadrão (NEVER):** Exibir o sinal técnico cru.
- **Implementada por:** —
- **Status:** `?` regra de apresentação por tipo de conta não detalhada
- **Origem:** `db.md` — "Fora do escopo do banco" (Bloco 3)
