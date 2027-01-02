# Decisões Arquiteturais

Registro das decisões de arquitetura e modelagem. Decisões pendentes listam opções e recomendação; decisões tomadas registram a escolha e o impacto nas regras.

### [DEC-001] Fronteira entre módulos em `ui/` (`DIR-FE-020`)

- **Status:** decidida (12/2026)
- **Responsável:** eu
- **Pergunta:** como um módulo de domínio reutiliza componentes, hooks ou utilitários de `ui/` de outro módulo?
- **Opções consideradas:**
  1. Fachada pública por módulo (`modules/<m>/ui/index.ts`), proibindo imports profundos.
  2. Apenas composição em `app/**/page.tsx`, proibindo qualquer import entre `ui/` de módulos.
- **Decisão:** opção 1, fachada pública.
- **Formato:**
  - Cada módulo que fornece UI a outros expõe `modules/<m>/ui/index.ts`, exportando apenas componentes, hooks e tipos públicos.
  - Consumidores importam de `@/modules/<m>/ui`, nunca de `@/modules/<m>/ui/<subpasta>/...`.
  - Utilitários sem vocabulário de domínio são promovidos para `components/`, `hooks/` ou `lib/`.
- **Por quê:** a opção 2 exigiria reescrever boa parte das views de `recurrences`, `installments` e `cards`. A fachada mantém o reuso e torna explícito o que cada módulo publica.
- **Impacto:** `DIR-FE-020` deixa de estar pendente de decisão; a verificação passa a ser lint (`no-restricted-imports`) com allowlist do legado.
- **Escopo atual:** vale só para `modules/**`. No código novo foi substituída por `DEC-012` (`DIR-FE-028`).

### [DEC-002] Estrutura `domain/` + `features/` + `app/`

- **Status:** decidida (12/2026)
- **Responsável:** eu
- **Pergunta:** como organizar o código de domínio no lugar de `modules/<m>/{models,application,infra,ui}`?
- **Decisão:** `domain/<entidade>/` guarda o que a entidade é (`models/`, `core/`, `infra/`, `ui/` só por props); `features/<feature>/` guarda o que o usuário faz, uma pasta por operação, tela ou capacidade (`factory.ts`, `use-cases/`, `actions/`, UI). `app/` só declara rotas e compõe.
- **Por quê:** A unidade de mudança passa a ser a operação ou a tela; o que é da entidade fica num lugar neutro, reutilizável sem dependência entre features. Operações que cruzam entidades (extrato, transferência) ganham um lugar natural.
- **Impacto:** `DIR-ARQ-017`, `DIR-ARQ-018`, `DIR-ARQ-019`; reorganização de `.agents/rules/` (`DEC-010`).

### [DEC-003] Factory por feature como única porta de entrada

- **Status:** decidida (12/2026)
- **Responsável:** eu
- **Pergunta:** onde fica o composition root, se o use case mora na feature?
- **Decisão:** Cada feature tem um `factory.ts` (com `server-only`), único contato entre a aplicação e actions/pages. As instâncias de repositório e queries ficam em `domain/*/infra/instances.ts`. Entre features, a comunicação é pela factory da feature dona, só dentro de outra factory.
- **Por quê:** A direção de dependência fica `features → domain`; a factory central por módulo deixa de acoplar operações que não têm relação entre si; mock de tela e troca de implementação acontecem num lugar só por feature.
- **Impacto:** `DIR-APP-005`, `DIR-ARQ-020`, `DIR-TRP-001`, `DIR-INFRA-003`; substitui `DIR-FE-001` no código novo.

### [DEC-004] Use cases funcionais (`make*`) com `Deps` tipadas por `models/`

- **Status:** decidida (12/2026)
- **Responsável:** eu
- **Pergunta:** como tirar interfaces 1:1 sem perder isolamento e testabilidade?
- **Decisão:** Use case = `make<Verbo><Entidade>(deps)`; `deps` é um tipo local escrito com tipos de `domain/*/models`, listando só as funções usadas. O use case não importa nada de `infra/`, nem `import type`.
- **Por quê:** Segregação de interfaces sem arquivos `.interface.ts`; o use case não sabe que existe Prisma; divergência entre repositório e `Deps` aparece como erro de tipo na factory.
- **Impacto:** `DIR-APP-001`, `DIR-ARQ-019`.

### [DEC-005] `runInTransaction` sem tipos do Prisma, no lugar do UoW

- **Status:** decidida (12/2026)
- **Responsável:** eu
- **Pergunta:** como coordenar escritas atômicas no modelo funcional?
- **Decisão:** Port `RunInTransaction<TTx>` em `types/`; o use case declara as funções que precisam rodar na transação e as recebe ligadas a ela no callback. `makeRunInTransaction` em `lib/server/` é o único lugar com o tipo de transação do Prisma; repositórios aceitam cliente no construtor e `instances.ts` expõe `bind<Entidade>Repository(client)`. Transação implícita via `AsyncLocalStorage` foi descartada.
- **Por quê:** Atomicidade explícita, sem acoplar o use case ao ORM; fake de teste trivial; o use case só consegue escrever na transação pelo que recebeu.
- **Impacto:** `DIR-APP-004`, `DIR-INFRA-002`, `DIR-INFRA-003`; substitui o UoW de `DIR-ARQ-003` no código novo.

### [DEC-006] Erro inesperado capturado com `failure` genérica

- **Status:** decidida (12/2026)
- **Responsável:** eu
- **Pergunta:** o use case deixa o erro inesperado subir (como na API) ou captura?
- **Decisão:** Captura. O helper `runWithSpaceAccess` registra com `console.error` e devolve `failure` com mensagem genérica; `DomainError` vira `failure(err.message)`. Opção descartada: deixar subir até `onRequestError`/`error.tsx`.
- **Por quê:** Mantém o comportamento atual de `DIR-ARQ-004` e `DIR-FE-002` (páginas degradam com `ErrorView` e log), agora sem boilerplate.
- **Impacto:** `DIR-APP-002`, `DIR-APP-003`; diverge da work-tracker.api nesse ponto.

### [DEC-007] Vitest como test runner

- **Status:** decidida (12/2026)
- **Responsável:** eu
- **Pergunta:** qual runner usar daqui em diante?
- **Decisão:** Vitest para `domain/` e `features/`; os specs de `modules/**` seguem em `node:test` (`tsx --test`) até cada módulo migrar.
- **Por quê:** Mesma convenção da work-tracker.api; a migração dos specs acontece na pipeline de cada módulo, sem um passo horizontal.
- **Impacto:** `DIR-TEST-001` a `003`; item de ferramentas da fase 0.

### [DEC-008] Nomes: `domain/`, `blocks/`, `commands/`

- **Status:** decidida (12/2026)
- **Responsável:** eu
- **Pergunta:** que nomes usar para a pasta de entidades e as camadas de UI?
- **Decisão:** `domain/` para entidades; `views → blocks → components` na UI; `commands/` no lugar de `menu-actions/`. Prefixo das regras técnicas de `models/` e `core/`: `DIR-CORE` (`DIR-DOM` continua sendo regra de negócio).
- **Por quê:** `blocks` é vocabulário conhecido do shadcn e não colide com nada; `containers` colidiria com `ViewContainer`; `commands` evita confusão com `actions/` (Server Actions).
- **Impacto:** `DIR-FE-025`, `DIR-FE-026`, `DIR-FE-030`.

### [DEC-009] Seed no padrão `DIR-SEED`

- **Status:** decidida (12/2026)
- **Responsável:** eu
- **Pergunta:** como estruturar o seed?
- **Decisão:** Igual à work-tracker.api: `registry` com `dependsOn`, perfis, `SeedContext`, factories por entidade, presets e checks sem falha silenciosa. Adaptações: perfil `base` começa vazio; trava contra rodar `dev` em banco com dados sem `--reset`; `entry.factory.ts` como caminho único de escrita do ledger, validado por `check:db` depois do seed.
- **Por quê:** Montagem modular dos cenários e base para os casos de seed de cada módulo da refatoração e para as fixtures do perfil `test`.
- **Impacto:** `database/seeding.md`; prompt em `refactor/seed-restructure.prompt.md`.

### [DEC-010] Regras organizadas em pastas, com legado separado

- **Status:** decidida (12/2026)
- **Responsável:** eu
- **Pergunta:** como organizar `.agents/rules/` para a estrutura nova sem perder os IDs?
- **Decisão:** Pastas `business/`, `database/`, `backend/`, `frontend/`, `legacy/` e índice em `README.md`. Cada regra existente foi para um único arquivo, sem mudar o ID; as substituídas pelo modelo novo foram para `legacy/modules.md` (só `modules/**`).
- **Por quê:** Nenhuma regra fica em dois lugares; quem abre um assunto encontra tudo dele; o backlog e as allowlists continuam válidos porque citam IDs.
- **Impacto:** `.agents/rules/README.md`; `scripts/check-rules/index.ts` passou a ler as regras recursivamente.

### [DEC-011] Backlog como trilho da refatoração, vertical por módulo

- **Status:** decidida (12/2026)
- **Responsável:** eu
- **Pergunta:** como planejar a migração?
- **Decisão:** Fase 0 horizontal (fundação) e depois cada módulo pela pipeline de 8 etapas, na ordem `wallets` (piloto) → `cycles` → `movements` → demais pelo grafo de imports → `operations`. A dívida legada passou de inventários por regra (`legacy-*.md`) para checklists por módulo.
- **Por quê:** Evita tocar cada arquivo duas vezes e deixar todos os módulos pela metade; valida o desenho no piloto antes de replicar.
- **Impacto:** `refactor/plan.md`, `refactor/phase-0.md`, `refactor/tracker.md`, `refactor/modules/*.md`, `DIR-ARQ-023`.

### [DEC-012] Composição entre features na UI por rota

- **Status:** decidida (12/2026)
- **Responsável:** eu
- **Pergunta:** como uma tela usa a operação de outra feature (arquivar, editar, restaurar)?
- **Decisão:** Nunca por import de UI entre features. A tela navega para a rota da operação, interceptada no slot `@modal` (`DIR-FE-004`), e a página monta a view da feature dona. Peças visuais reutilizadas por duas ou mais features vão para `domain/*/ui` (só por props).
- **Por quê:** O acoplamento entre features vira uma URL em vez de import; a operação funciona igual de qualquer tela.
- **Impacto:** `DIR-FE-027`, `DIR-FE-028`; substitui `DEC-001` e `DIR-FE-020` no código novo.

### [DEC-013] `server-only` só na factory

- **Status:** decidida (12/2026)
- **Responsável:** eu
- **Pergunta:** onde marcar código de servidor sem quebrar seed e testes?
- **Decisão:** `import "server-only"` só em `features/*/factory.ts`. `domain/*/infra/instances.ts` e `lib/server/**` ficam sem ele, porque o pacote lança erro em Node puro (seed com `tsx`, Vitest); a proteção deles vem do lint de fronteira.
- **Por quê:** Um import errado num componente quebra o build pela factory, e o seed e os testes continuam podendo reaproveitar o acesso a dados.
- **Impacto:** `DIR-ARQ-022`.

### [DEC-014] Acesso ao espaço como leitura do domínio `space`

- **Status:** decidida (12/2026)
- **Responsável:** eu
- **Pergunta:** o acesso ao espaço deve ser uma feature de capacidade (`features/space-access`) ou parte do domínio `space`?
- **Decisão:** Parte do domínio. A regra papel e situação → permissões é pura e vai para `domain/space/core`; a busca do membro com essa regra é `findSpaceAccess` em `domain/space/infra`. O registro de acesso negado, a mensagem e o `Result` ficam no helper `runWithSpaceAccess`. As factories injetam `findSpaceAccess` direto de `domain/space/infra/instances.ts`.
- **Por quê:** Não há orquestração além de "buscar e derivar"; a parte de use case (log, falha, erro genérico) já é o helper. Uma feature só para isso criaria uma dependência de toda feature com outra feature.
- **Impacto:** `DIR-APP-003`, `DIR-ARQ-017`, `DIR-ARQ-020`; `phase-0.md` e o prompt da fundação; substitui a menção a `features/space-access` de `DEC-003`.

### [DEC-015] Operações só de confirmação: action pública, sem UI própria

- **Status:** decidida (12/2026)
- **Responsável:** eu
- **Pergunta:** a `DIR-FE-015` manda abrir a confirmação de arquivar/restaurar por estado local, e a `DIR-FE-028` mandava abrir operação de outra feature por rota `@modal`. Como uma tela usa arquivar ou restaurar, que pertencem a outra feature?
- **Decisão:** Operação só de confirmação (arquivar, restaurar, ativar/desativar) é uma feature sem UI (`factory.ts`, `use-cases/`, `actions/`). A tela importa a Server Action pública dela no hook ou em `commands/` e a chama depois do diálogo de confirmação genérico, aberto por estado local. Operação com formulário (criar, editar) continua aberta por rota `@modal`. Opção descartada: rota `@modal` também para confirmação (entraria no histórico do navegador e revogaria parte da `DIR-FE-015`).
- **Por quê:** Mantém a `DIR-FE-015`, evita view e rota para um simples "tem certeza?" e continua sem import de UI entre features.
- **Impacto:** `DIR-FE-028`, `DIR-FE-030`, `DIR-ARQ-020`; checagem `DIR-FE-028/cross-feature-import` passa a liberar `{views,blocks,hooks,commands}` → `actions/` de outra feature.

### [DEC-016] Restaurar nas listas de arquivados fica na gaveta

- **Status:** decidida (12/2026)
- **Responsável:** eu
- **Pergunta:** nas listas de arquivados (carteiras, cartões, recorrências), restaurar fica num botão da linha ou na gaveta do item?
- **Decisão:** Na gaveta, com confirmação, como as ações das outras listas; a linha só abre a gaveta.
- **Por quê:** Todas as listas ficam iguais na mão do usuário (`DIR-FE-023`) e restaurar deixa de acontecer sem confirmação (`DIR-FE-015`).
- **Impacto:** `DIR-FE-023`; itens de `DIR-FE-023` e `DIR-FE-015` em `wallets`, `cards` e `recurrences`.

### [DEC-017] Hierarquia de UI depois do piloto: uma view, estado no block, fatias por seção

- **Status:** decidida (12/2026)
- **Responsável:** eu
- **Pergunta:** no piloto `wallets`, as views continuaram montando seções inteiras (o extrato do perfil ficou inline, com estado próprio) e a lista mobile foi duplicada entre `wallets-overview` e `archived-wallets`. Como deixar a hierarquia `view → blocks → components` inequívoca?
- **Decisão:** (1) Uma feature tem no máximo uma view, direto em `view/` (não `views/<nome>/`). (2) A view só compõe blocks e diálogos, sem estado. (3) Estado de interface mora no block da seção; dados e comportamento vêm do hook da view, entregues em fatias por seção. (4) Peças quase iguais em features da mesma entidade viram uma peça parametrizada em `domain/*/ui`. (5) `messages.ts` é uma categoria aceita em `domain/*/ui`. (6) Sem diferença de dados entre viewports, o `AdaptiveConfig` usa o hook base direto. Anatomia de referência registrada em `frontend/structure.md`.
- **Por quê:** As regras diziam o que cada camada pode, mas não como os dados fluem nem onde fica o estado visual; o piloto preencheu essas lacunas do jeito mais curto (tudo na view). Com o critério e uma referência concreta, a classificação deixa de depender de interpretação.
- **Impacto:** `DIR-FE-025`, `DIR-FE-026`, `DIR-FE-027`, `DIR-FE-029`, nova `DIR-FE-032`; checagens novas em `check:rules`; etapas 1 e 6 do prompt de migração; checklist de revisão do checkpoint em `refactor/plan.md`; correção da UI do `wallets` (`refactor/wallets-ui-correction.prompt.md`).

### [DEC-018] Dado derivado de outro domínio: dono no domínio de origem, ligação na factory

- **Status:** decidida (12/2026)
- **Responsável:** eu
- **Pergunta:** onde fica a soma do razão por conta (`sumByBalance`), lida dos lançamentos de `movements` e exibida por `wallets` e `cards`?
- **Decisão:** A soma pertence a `movements`, que guarda os lançamentos. Quem exibe o saldo declara na própria infra o tipo da função de que precisa (`SumByBalance`) e a recebe por injeção; a ligação acontece na `factory.ts` da feature, como já acontece com o extrato em `wallet-profile`. Opção descartada: `lib/server/ledger/`. Ela partia da premissa de que o saldo precisava entrar no SQL da listagem para ordenar ou paginar, e essa premissa não existia no código: `WalletPrismaQueries` pagina por nome e soma depois, só para os ids da página.
- **Por quê:** A regra do razão fica com um dono só, `lib/server/` continua reservado a primitivas sem dono no negócio e a direção de dependência não muda.
- **Impacto:** `DIR-ARQ-018`, nova `DIR-ARQ-024`, `cards`, `movements`.

### [DEC-019] Agregação de ciclos que soma o razão

- **Status:** decidida (12/2026)
- **Responsável:** eu
- **Pergunta:** a agregação de ciclos lê lançamentos (de `movements`) e valores previstos (de `agreements`) e filtra pela situação dentro do SQL. Quem é o dono da consulta?
- **Decisão:** `domain/cycles/infra`, lendo essas tabelas direto. Descartadas: `movements` entregar somas para filtrar em memória (reescreve o SQL e encarece as listas) e view no banco (as janelas são geradas na aplicação).
- **Por quê:** a situação do ciclo é estado derivado que só `cycles` calcula.
- **Impacto:** exceção na `DIR-ARQ-024`; `cycles`, `recurrences`, `installments`.
- **Nota:** A definição de lançamento que conta no razão está implementada em `domain/movements/infra` (`sumByBalance`) e em `domain/cycles/infra` (agregação, `DEC-019`); o spec de consistência garante que as duas concordam. Mudou uma, mude a outra.

### [DEC-020] Peças de ciclo no domínio antes do segundo uso; legado importa `core`

- **Status:** decidida (12/2026)
- **Responsável:** eu
- **Pergunta:** o extrato de um ciclo, o navegador e o resumo só são usados pelo cartão hoje. E o legado usa o motor de janelas, que passa a `domain/cycles/core`.
- **Decisão:** (1) As peças visuais vão para `domain/cycles/ui`, porque são padrão para outras telas. (2) Código legado pode importar `domain/*/core`. (3) A rota `/playground/cycles` é apagada.
- **Por quê:** evita que a próxima tela crie uma cópia; `core` é puro.
- **Impacto:** exceção à `DIR-FE-027`; `DIR-ARQ-023`.

### [DEC-021] Vínculos de conta: UI de `movements` usada por outros domínios

- **Status:** substituída pela `DEC-022`
- **Responsável:** eu
- **Pergunta:** `domain/cycles/ui` desenha as contas ligadas com os componentes de `movements` (`DIR-FE-024`), mas a `DIR-ARQ-018` só permite `import type` de `models/` entre domínios.
- **Decisão:** `domain/*/ui` pode importar `domain/movements/ui/components/account-links`. O contrato (`AccountLink`) vai para `types/`. Descartadas: mover para `components/` (leva vocabulário de domínio para um global, `DIR-FE-031`) e passar o desenho por props desde a feature.
- **Por quê:** o vínculo tem um desenho só e um dono; a exceção é de um diretório, só de UI por props.
- **Impacto:** `DIR-ARQ-018`, `movements`, `cycles`.

### [DEC-022] Pasta pública `ui/references/` para referências entre domínios

- **Status:** decidida (12/2026)
- **Responsável:** eu
- **Pergunta:** o caso da `DEC-021` pode se repetir: um domínio desenha uma referência a um conceito de outro. Abrir uma exceção por caso ou definir uma fronteira?
- **Decisão:** cada domínio pode ter `ui/references/`, que `domain/*/ui` de outros domínios importa. Entram só peças que mostram uma referência a um conceito do dono, por props, com o contrato em `types/`. Infra e `core` seguem fechados. `account-links` passa a morar em `domain/movements/ui/references/`. Descartada: manter a lista de exceções por diretório.
- **Por quê:** a fronteira fica visível no caminho do arquivo e a regra não muda a cada caso.
- **Impacto:** `DIR-ARQ-018`, `DIR-FE-027`, `check:rules`, `movements`, `cycles`.

### [DEC-023] `operations` sai da pipeline e vira trilha de redesenho, com congelamento

- **Status:** decidida (12/2026)
- **Responsável:** eu
- **Pergunta:** `operations` pode seguir a pipeline de migração como os outros módulos? E o que fazer, até lá, com o trabalho de outros módulos que toca nele (ex.: o seletor de fatura)?
- **Decisão:** Não segue a pipeline. Uma operação é uma ação universal, aberta de qualquer tela, cujo formato sai das intenções escolhidas e que pode tocar qualquer domínio; isso pede um redesenho (contrato de intenção, escopo do motor, escrita dos domínios na transação, operações em mais de um espaço, estrutura do hospedeiro) antes de qualquer migração. A trilha fica em `.agents/backlog/operations/`. Até o redesenho, `modules/operations/**` só recebe ajuste mecânico exigido por outras migrações, e tudo o que tocar `operations` vira item em `operations/inbox.md`, inclusive o seletor de fatura (`OPS-001`), cuja tarefa em `cycles` foi suspensa. Descartada: migrar pela pipeline e redesenhar depois (o mapa da etapa 1 congelaria a estrutura atual com outros nomes).
- **Por quê:** Nas conversas de 18/12/2026, cada tentativa de encaixar `operations` na estrutura (feature única, intenções como pastas, declarações no domínio) recriou um módulo escondido em algum lugar. O desenho precisa de cenários-guia e decisões próprias, e não pode nascer de mudanças pontuais feitas por outros módulos.
- **Impacto:** `refactor/plan.md` (ordem e checkpoint), `refactor/module-migration.prompt.md` (escopo e preparação), `refactor/tracker.md`, `refactor/modules/operations.md`, `refactor/modules/cycles.md` (tarefa do seletor suspensa).

### [DEC-024] Regra de baixa: destino declarado da baixa de uma obrigação

- **Status:** direção decidida (18/12/2026) em `DIR-DB-050` e `DIR-DB-051`; tabela e escrita nos parcelamentos implementadas ([`refactor/settlement-rule.md`](refactor/settlement-rule.md)). Seguem abertos b (adiado) e a (`recurrences`).
- **Responsável:** eu
- **Pergunta:** como declarar, na obrigação, quem extingue o ciclo (carteira, fatura de cartão, cobrança de outro contexto), em vez de reconstruir esse vínculo por lançamento?
- **Problema de origem:**
  1. O vínculo cartão ↔ parcelamento é gravado como N `TRANSFER` na criação (`DIR-DB-022`). O cartão e o tipo (em fatura × mês a mês) são deduzidos desses lançamentos, e o mecanismo não serve a uma recorrência com cartão padrão.
  2. Repasse e reembolso exigem baixa manual (`CLAIM_PAYMENT`/`CLAIM_RECEIPT`), e deveria ser opcional.
- **Decidido:**
  1. **Forma:** tabela satélite de `Agreement` (dono `agreementId`, destino `Balance`, modo `AUTO`/`MANUAL`, versão imutável por `effectiveFrom`). Descartadas: coluna ou autorreferência em `Balance` (`parentId` já tem dois sentidos) e tabela satélite de `Balance` (aceitaria regra em carteira ou categoria). O destino é `Balance`, e não `Agreement`, porque pode ser uma carteira.
  2. **Semântica:** a regra é intenção para os ciclos futuros; o razão é o fato de cada ciclo. Cada leitura tem uma fonte só (`DIR-DB-050`).
  3. **Materialização:** parcelamentos mantêm os N `TRANSFER` antecipados, com a invariante "`TRANSFER` em aberto aponta para o destino vigente" e a troca de cartão atômica (regra + `TRANSFER`); recorrências não antecipam.
  4. **`AUTO` é vínculo, não pagamento:** no mesmo contexto é derivado (`DIR-DB-046`); entre contextos é a baixa do credor gravada na mesma transação do pagamento do devedor. Nunca pela passagem do tempo (`DIR-DB-051`).
  5. **Projeção de recorrências no cartão (ponto a, em parte):** a projeção é importante (sem ela, a fatura futura mostra parcelas e esconde assinaturas, e o total previsto sai menor do que vai ser). Ela é **calculada na leitura e nunca gravada**: nenhum `Entry` ou `Movement` de previsão e nenhum `EntryType` novo. A agregação da fatura continua só com lançamentos reais; o SQL de `cycles` (`DEC-019`) não muda por causa dela.
- **Pontos em aberto:**
  - **a. Como as recorrências aparecem nos cartões:** onde a leitura dos previstos é calculada, com qual contrato e como a tela combina previstos e lançamentos (seção separada, total comprometido, etc.). Hipótese levantada, não decidida: uma leitura em `domain/cycles` que pega os ciclos ainda projetados das obrigações cuja regra aponta para o cartão e os encaixa nas janelas de fatura dele, com o contrato `CycleListItem` (situação `PROJECTED`).
  - **b. Regra entre contextos:** em qual contexto a regra mora e como o outro lado aceita (mesma lógica do `parentId = NULL` até o aceite, `DIR-DB-043`/`044`). Adiado em 18/12/2026 para quando o trabalho com baixa de ciclos começar; base para a discussão em [`refactor/settlement-rule-cross-context.md`](refactor/settlement-rule-cross-context.md).
  - **c. Migração de dados (decidido em 18/12/2026):** uma versão por cartão, a partir da competência da primeira parcela que aponta para ele, gerada dos `TRANSFER` vivos.
  - **d. Escopo (decidido em 18/12/2026):** vira tarefa própria, logo depois da migração de `agreements`, com os cenários de seed, a caracterização e o schema dela.
  - **e. Nomes (decidido em 18/12/2026):** `SettlementRule` e `SettlementMode { AUTO, MANUAL }`. Um destino por vez em cada obrigação; um cartão recebe quantas obrigações quiser.
  - **g. Leituras:** o cartão e o tipo do parcelamento continuam deduzidos dos `TRANSFER` (inclusive `vw_installment_summary`); passam a ler a regra na migração de `installments`.
  - **f. Recorrência no cartão (decidido em 30/12/2026):** o fato é gravado quando a pessoa registra o pagamento do ciclo no cartão (`features/pay-cycle`), com o par `ACCRUAL` + `TRANSFER`, ou só o `TRANSFER` se o ciclo já foi lançado. A competência dentro do ciclo é o que liga o lançamento a ele (`DIR-DB-041`). Vale também para o acordo avulso a pagar.
- **Impacto:** `DIR-DB-020` (leitura complementar de previstos ao lado da fatura derivada), `DIR-DB-021`, `DIR-DB-022` (fonte do cartão e do tipo), `DIR-DB-027`, `DIR-DB-044`, `DIR-DB-046`; novas `DIR-DB-050` e `DIR-DB-051`; `refactor/settlement-rule.md`, `installments.md`, `recurrences.md`, `cycles.md` (se a = sim); `operations/inbox.md` (`OPS-006`, `DEC-023`).

### [DEC-025] `agreements` é domínio base

- **Status:** decidida (18/12/2026)
- **Responsável:** eu
- **Pergunta:** como `cards`, `cycles`, `recurrences` e `installments` usam as funções do contrato, se um domínio só importa tipos de outro?
- **Decisão:** qualquer domínio pode importar `domain/agreements/models` e `domain/agreements/core`; `agreements` não importa nenhum outro domínio. `infra` continua ligada só na factory. O que `agreements` precisar de outro domínio (o fim do ciclo, de `cycles`) chega por parâmetro. Descartado: manter a injeção das funções em cada factory.
- **Por quê:** o contrato é o vocabulário comum desses domínios, e a injeção só repetia a mesma ligação em cada feature.
- **Impacto:** `DIR-ARQ-018` e checagem no `check:rules`, na etapa 3 de `agreements`; `types/agreement-ledger.types.ts` deixa de existir.

### [DEC-026] Peças compartilhadas sem variante por consumidor

- **Status:** decidida (18/12/2026)
- **Responsável:** eu
- **Pergunta:** como cartão e recorrência dividem o ajuste de valor e de prazos sem `scope`?
- **Decisão:** (1) peça compartilhada recebe o conteúdo por props, nunca um `variant`/`scope`/`kind` que nomeie os consumidores; (2) o domínio não recebe parâmetro que nomeie o consumidor para decidir regra, tipo aceito ou mensagem; (3) cada feature compõe na própria view. Descartado: o `AdaptiveConfig` apontar direto para o block.
- **Por quê:** o domínio deixa de conhecer quem o usa, e uma tela que precise de algo a mais compõe na própria view.
- **Impacto:** `DIR-FE-027` e `backend/core.md`, na migração de `agreements`; `DIR-FE-025` e `029` não mudam.

### [DEC-027] Tela de `categories` desligada; a migração leva só o que outros módulos consomem

- **Status:** decidida (19/12/2026)
- **Responsável:** eu
- **Pergunta:** migrar a tela de categorias, que vai ser substituída por outra, ou desligá-la e migrar só o que outros módulos usam?
- **Decisão:** Desligar. A migração de `categories` leva para `domain/categories` só o que outros módulos consomem: modelos de categoria e de classificação, a resolução de classificação (escolher ou criar categoria e subcategoria no caminho), as consultas de opções, a criação de categoria e subcategoria, o erro de domínio e os seletores de cor e de ícone, mais a tradução da busca de ícones. Rotas `/categories/**`, views, componentes, actions e use cases usados só pela tela são apagados, junto com as entradas do cabeçalho, da navegação e os links. A tela nova nasce depois, como features sobre `domain/categories`. Descartadas: migrar a tela atual (trabalho que seria jogado fora) e mantê-la escondida no legado (impediria apagar `modules/categories`, `DIR-ARQ-023`).
- **Por quê:** a tela vai ser refeita; migrá-la custaria a maior parte do trabalho do módulo sem sobrar nada para a tela nova, enquanto o que os outros módulos usam é pequeno e estável.
- **Impacto:** até a tela nova, não há como editar, arquivar, restaurar ou ver o detalhe de categorias pelo app; criar categoria continua possível em recorrências, parcelamentos e no assistente de operações. Itens de dívida legada só da tela fecham por remoção. `refactor/modules/categories.md` (escopo, o que fica, o que sai, ajustes na pipeline); `operations/inbox.md` (`OPS-002`).


### [DEC-028] "Em atraso" é lido em `movements` e filtrado na consulta de recorrências

- **Status:** decidida (21/12/2026)
- **Responsável:** eu
- **Pergunta:** a listagem de recorrências filtra por "em atraso", que sai do razão. Como filtrar e paginar no banco sem `domain/recurrences` ler o razão?
- **Decisão:** `domain/movements/infra` expõe os ids em atraso do contexto (`findOverdueBalanceIds`); a consulta de recorrências os recebe por injeção e aplica `id in/notIn` antes de paginar. Descartada: `domain/recurrences/infra` ler `Movement` direto, ampliando a exceção da `DEC-019`.
- **Por quê:** o razão continua com um dono só, e a paginação vai para o servidor (`DIR-ARQ-001`).
- **Impacto:** `refactor/modules/recurrences.md`; `tests/integration/recurrence-queries.integration.spec.ts`.

### [DEC-029] `movements` e `categories` são domínios base; cada `instances.ts` expõe a consulta montada

- **Status:** decidida (22/12/2026)
- **Responsável:** eu
- **Pergunta:** a montagem `makeXQueries(...)` se repetia nas factories (25 vezes: cartão, carteira, parcelamento, recorrência). Onde ela mora, e o que mais se repete na cola entre `agreements`, `cycles` e as features?
- **Decisão:** (1) `movements` e `categories` passam a ser domínios base, como `agreements` (`DEC-025`): os `instances.ts` de outros domínios podem importar `domain/movements/infra/instances` e `domain/categories/{core,infra/instances}`; esses dois não importam nenhum dos que os usam (sem ciclo, checado no `check:rules`). (2) Cada `instances.ts` exporta a consulta já montada (`cardQueries`, `walletQueries`, `installmentQueries`, `recurrenceQueries`) e mantém o construtor `make*Queries` para testes e casos especiais; as factories usam a consulta pronta e os mocks continuam entrando pelas `Deps` dos use cases. (3) Não muda o miolo dos quatro ajustes de contrato (limite e prazos do cartão, valor e prazos da recorrência): a regra já está no `core` (`planAmountAdjustment`, `planDeadlinesAdjustment`, `resolveCycleEnd`) e a cola repetida é o preço de `agreements` não depender de `cycles`. (4) Não muda a leitura simples repetida entre features (`get-card` ×3, `get-recurrence` ×4, `get-installment`, opções do formulário de recorrência): a consulta é uma só e a casca por feature é aceita.
- **Por quê:** a ligação por injeção na factory só protegia a direção de dependência; com `movements` e `categories` sem dependências de volta, ela virou repetição sem ganho. Já a cola dos ajustes e das leituras simples é fina, e extraí-la acoplaria features ou domínios.
- **Impacto:** `DIR-ARQ-018` e `DIR-ARQ-024` (lista de domínios base e o que cada um expõe); `check:rules` (`cross-domain-import`, `instances-cross-domain`); `backend/application.md` (leitura trivial repetida é aceita). A ligação na factory continua sendo o padrão para domínios que não são base.
- **Nota:** o pedido numerava esta decisão como `DEC-028`, número já usado ("Em atraso" em `movements`); por isso é `DEC-029`.

### [DEC-030] Desenho de `operations`: domínio do topo, anfitriã e extensões

- **Status:** decidida (22/12/2026)
- **Responsável:** eu
- **Pergunta:** como organizar `operations` para que as intenções cresçam sem teto, sem virar uma feature enorme nem um módulo escondido?
- **Decisão:** `domain/operations` é o domínio do topo: rascunho, plano, motor genérico (ponteiros, schema composto, compilador, execução do plano com handlers injetados, interpretador de fluxo, dados da revisão), a regra de cada intenção e, em `ui/`, o contrato das extensões, a moldura e o `operationHref`. Pode importar `models` e `core` de qualquer domínio; nenhum domínio importa `operations`. `features/record-operation` é a anfitriã, de tamanho fixo (executar, opções iniciais, passos base, moldura, rascunho). Cada intenção tem a parte de tela e de leitura numa feature de extensão `features/operation-<intenção>/` (`presentation.ts`, passos, leituras próprias), que não roda sozinha, não importa a anfitriã nem outras extensões. A rota em `app/` (`wizard.tsx`, cliente) é o único ponto que junta anfitriã e extensões. Categoria escolhida ou criada no caminho deixa de ser intenção e vira o passo base de classificação, com o mecanismo de `domain/categories`. Descartadas: uma feature única com pastas por intenção (cresce sem limite) e declarações inteiras no domínio (o domínio carregaria o assistente).
- **Por quê:** o critério são as propriedades de `operations/properties.md`; a divisão mantém a anfitriã e o motor fixos e põe o crescimento em features pequenas e independentes, sem exceção à regra de que uma feature não importa a tela de outra.
- **Impacto:** `operations/design.md` (desenho completo, com o que segue em aberto); `DIR-ARQ-018` (domínio do topo), `DIR-FE-028` (extensões e ponto de composição) e `check:rules`, na migração; `OPS-001`, `OPS-002`, `OPS-005` e `OPS-007` absorvidos.

### [DEC-031] Intenções compõem os donos; porta única de escrita

- **Status:** decidida (22/12/2026)
- **Responsável:** eu
- **Pergunta:** como evitar que intenções de `operations` (hoje e na segunda etapa: parcelar, criar recorrência, pagar ciclos) repitam o que as features dos donos já fazem?
- **Decisão:** uma intenção nunca reimplementa o que tem dono; ela compõe quatro níveis do dono: (1) formato dos dados: a fatia é o schema do dono em `domain/<dono>/models` ou deriva dele; (2) regra: chama o `core` do dono; (3) escrita: o handler do nó chama a mesma porta que o use case da feature do dono, uma porta única por escrita, utilizável numa transação aberta por outro; (4) tela: o passo envolve blocks de `domain/<dono>/ui`, promovidos da feature do dono no segundo uso (`DIR-FE-027`). O que se repete é só a cola (acesso, chamar regra, chamar escrita). Toda intenção que cria registro de outro dono tem um spec de paridade: criar pelo assistente e pela feature do dono, com a mesma entrada, grava os mesmos registros.
- **Por quê:** dois caminhos para a mesma escrita divergem na primeira mudança; tipos compartilhados, porta única e paridade mantêm os dois em sincronia.
- **Impacto:** levantamento das portas dos donos (`operations/plan.md`, fase B); quando a porta de um dono faz várias gravações (ex.: criar parcelamento com classificação e regra de baixa), o dono expõe uma função só, montada com os domínios base.

### [DEC-032] `operations`: decisões da fase B

- **Status:** decidida (22/12/2026)
- **Responsável:** eu
- **Pergunta:** o que a fase B (retrato do módulo, caracterização, portas dos donos e conferência da classificação) muda no desenho?
- **Decisão:** (1) os passos base (conta, valor, detalhes, categoria) ficam na anfitriã; (2) o registro de handlers fica na factory da anfitriã, uma linha por tipo de nó; (3) a subcategoria passa a ser obrigatória, como em recorrências e parcelamentos, e as cinco diferenças visíveis da classificação estão aprovadas; (4) quatro comportamentos atuais são corrigidos de propósito, cada um com teste: o servidor confere conta e contrapartida pelo dono; o servidor recalcula a fatura a partir do cartão e da data; o vencimento padrão é a data local; erros chegam ao usuário em português, com o detalhe técnico só no log.
- **Por quê:** (1) e (2) mantêm o caso mínimo e as escritas visíveis num lugar só; (3) deixa uma regra de classificação só no sistema (`DEC-031`); (4) são integridade de dados (conta, contrapartida, fatura) e bugs visíveis (fuso, mensagens).
- **Impacto:** `operations/design.md` ("Decisões da fase B"), `operations/architecture.md` (destino de cada estranheza), specs de caracterização que mudam de asserção na migração; `BUG-008` (nome de categoria repetido) registrado à parte.

### [DEC-033] Ciclo vencido sem registro: a confirmar no planner, dispensa por ajuste zero

- **Status:** decidida (27/12/2026)
- **Responsável:** eu
- **Pergunta:** um ciclo de recorrência que vence sem lançamento some da lista (decisão de 11/12/2026). E se ele só não foi lançado e ainda precisa ser pago?
- **Decisão:** (1) o perfil do compromisso continua sem mostrar esses ciclos; o planner os mostra como pendência a confirmar, com o valor esperado fora dos totais; (2) ficam de fora os vencidos antes do cadastro e os de compromisso desativado; o planner permite ativar e desativar direto, pelo `isActive` que já existe; (3) o planner mostra só os ciclos que vencem no período escolhido, que pode ser maior que um mês; (4) as saídas são "ainda vou pagar", "já paguei" e "não houve cobrança"; (5) "não houve cobrança" grava um `ADJUSTMENT` de valor zero na competência do ciclo, que fica Dispensado. Descartadas: projetar vencidos em todas as telas (o perfil mostraria o que nunca foi registrado); tabela de dispensas (estado fora do razão, com migração e exceção à `DIR-DB-040`); um `EntryType` novo (migração e tratamento em toda lista de tipos); lançar a despesa automaticamente no vencimento; período de pausa ajustável, com tabela própria, e pendências de meses anteriores dentro do mês atual (escritos aqui em 27/12/2026 e retirados em 28/12/2026: o período de pausa não existe na persistência e o planner não deve trazer nada de fora do período escolhido).
- **Por quê:** o perfil é o histórico do que foi registrado, e o planner é onde se resolve o que falta. O ajuste zero mantém a situação calculada só pelo razão.
- **Impacto:** `DIR-DOM-042` (nova), `DIR-DOM-013`, `018`, `020`, `028` e `037`; `DIR-DB-013`, `019`, `024`, `028` e `046`. Implementada por inteiro em 01/01/2027: a situação `WAIVED`, as checagens do `check:db` (estorno de ajuste e ajuste zero) e as três saídas, em `features/waive-cycle`, `features/record-cycle-bill` e `features/pay-cycle`.

### [DEC-034] `operations`: bases separadas das intenções

- **Status:** decidida (30/12/2026)
- **Responsável:** eu
- **Pergunta:** o motor supunha sempre um lançamento simples, e pagar um ciclo era uma intenção que substituía quase tudo dele. Como mudar as etapas de um caso sem mexer no outro?
- **Decisão:** (1) uma operação parte de uma base, que diz o que é pedido e o que é gravado; por enquanto são duas, lançamento simples e liquidar ciclo; (2) a intenção complementa uma base e diz em quais entra; (3) cada base declara as próprias etapas no computador e no celular, e `removeSteps` sai; (4) no computador, o lançamento simples junta descrição, data e categoria numa etapa e meio de pagamento e valor em outra; no celular, a categoria passa para antes do meio de pagamento.
- **Por quê:** com uma base só, cada caso novo removia passos dos outros. Com as etapas na base, reagrupar as do lançamento simples não toca em liquidar.
- **Impacto:** `operations/design.md` ("Base"); o endereço de liquidar passa de `intent=` para `kind=`. O que é gravado não muda.

### [DEC-035] Acordo pontual é uma opção do lançamento simples

- **Status:** decidida (30/12/2026); o lançamento na criação e o efeito de desfazer foram substituídos por `DEC-039`
- **Responsável:** eu
- **Pergunta:** criar um acordo pontual precisa de um formulário no planner, de uma base nova ou cabe na operação?
- **Decisão:** é uma intenção do lançamento simples (`CREATE_ONE_TIME`), sem etapa nem campo próprio. Com ela, a operação cria a conta e o contrato de vencimento único e lança a despesa ou a receita na categoria (`ACCRUAL`), no lugar do lançamento comum. O meio de pagamento fica opcional (desde `DEC-039`, só pedido com a opção dele ligada) e vira a sugestão do acordo (`SettlementRule`), usada ao marcar o pagamento. Ligar o pontual desliga a escolha de fatura. O planner só abre a operação com a opção ligada.
- **Por quê:** os dados são os do lançamento simples; só muda o que é gravado. Um formulário à parte repetiria todas as telas.
- **Impacto:** `operations/design.md`, `.agents/screens/agreements-planner.md`. Desfazer o pagamento do pontual mantém a dívida em aberto. Não exige migração.

### [DEC-036] Acordo pontual: edição numa janela só, e arquivar é cancelar

- **Status:** decidida (31/12/2026); sem nada lançado, a edição só muda o contrato (`DEC-039`)
- **Responsável:** eu
- **Pergunta:** o pontual precisa de ações separadas de ajuste, como recorrência e parcelamento, e de um arquivamento além do cancelar?
- **Decisão:** (1) uma edição só, com descrição, data, categoria, meio de pagamento e valor; (2) descrição e categoria mudam no lugar, inclusive nos lançamentos que valem; valor e data, por um estorno e um lançamento novo, e os pagamentos não mudam; (3) com pagamento em parte, o valor não desce do já pago; quitado, só descrição e categoria; (4) arquivar o pontual é o cancelar que já existe, sem lista de arquivados nem restaurar.
- **Por quê:** o pontual tem um ciclo só, então não há "a partir de quando" para perguntar, que é o que separa os ajustes dos outros acordos. Um arquivado sem cancelar seria uma dívida em aberto escondida.
- **Impacto:** `features/update-one-time`, `domain/cycles/core/plan-one-time-edit.ts`; exceções em `DIR-DOM-010` e `DIR-UX-008`; `.agents/screens/agreements-planner.md`. Não exige migração.

### [DEC-037] Desktop com conteúdo central e drawers laterais, começando por carteiras

- **Status:** decidida (30/12/2026)
- **Responsável:** eu
- **Pergunta:** como as telas de desktop devem abrir detalhe, criação, edição e arquivados sem tirar a lista de vista?
- **Decisão:** (1) conteúdo central de até 768px e drawers não modais à direita, ancorados nele e aninhados quando se acumulam; (2) o lado esquerdo é só do menu, que some por completo quando fechado; (3) operações e confirmações continuam em janela; (4) o painel do item tem rota própria (`/wallets/[id]/panel`), separada da página; (5) a conversão começa pela lista de carteiras; a página da carteira vem depois, em uma coluna e com os filtros em etiquetas; (6) o celular não muda.
- **Por quê:** a lista continua em uso enquanto se consulta ou edita um item. Com rota própria, o painel não captura as rotas irmãs nem muda o toque no celular.
- **Impacto:** `DIR-UX-014` e `DIR-FE-033` (novas), `DIR-UX-013`, `DIR-FE-004` e `DIR-FE-005`. Cabeçalho e menu mudam em todas as telas de desktop.

### [DEC-038] Meio de pagamento em recorrências e parcelamentos

- **Status:** decidida (31/12/2026); os pontos 3 e 5 esperam a confirmação do responsável
- **Responsável:** eu
- **Pergunta:** onde o meio de pagamento de um acordo é escolhido e mostrado, e como fica a escolha entre fatura e mês a mês?
- **Decisão:** (1) os formulários de recorrência e de parcelamento têm um campo opcional de meio de pagamento, gravado como regra de baixa (`DIR-DB-050`), sem coluna nova; (2) o tipo do parcelamento sai do formulário e é inferido: cartão é em fatura, carteira ou nenhum é mês a mês; (3) na recorrência, em que só é pedido com a opção ligada (`DEC-039`), e no mês a mês, o meio é uma sugestão que já vem marcada ao pagar e pode ser trocada; uma receita só aceita carteira; (4) as tabelas ganham a coluna Pagamento, que no parcelamento substitui a barra de progresso; (5) um parcelamento que já existe não passa de fatura para mês a mês nem o contrário.
- **Por quê:** perguntar o tipo e depois o cartão era perguntar duas vezes a mesma coisa. A troca de modalidade de um parcelamento em andamento misturaria parcelas transferidas e parcelas pagas pela carteira.
- **Impacto:** `DIR-DB-022`, `DIR-DB-050`, `DIR-DOM-022`.

### [DEC-039] O acordo pode não ter categoria; o lançamento sempre tem

- **Status:** decidida (01/01/2027) para recorrência e pontual; o parcelamento mês a mês veio em `DEC-045`
- **Responsável:** eu
- **Pergunta:** obrigar a escolher uma categoria ao cadastrar um acordo gera atrito. Como torná-la opcional sem deixar lançamento sem categoria nem depender de uma categoria de sistema no banco?
- **Decisão:** (1) a recorrência e o pontual podem ser criados sem categoria; (2) o pontual deixa de ser lançado na criação, como a recorrência: a conta (`ACCRUAL`) nasce com o pagamento, que pede a categoria se faltar e a grava no acordo; (3) sem lançamento, o pontual é dívida certa pelo contrato, Pendente ou Atrasado; (4) editar antes de pagar muda só o contrato, e desfazer o pagamento tira também a conta; (5) com lançamento que valha, a categoria se troca, mas não se tira; (6) na recorrência e no pontual, a categoria e o meio de pagamento só viram etapa com as pílulas "Escolher categoria" e "Escolher meio de pagamento" ligadas, e aí são exigidos (no computador, as pílulas da recorrência viraram as linhas de `DEC-041`); o lançamento simples continua exigindo os dois, e o parcelamento não muda, porque nele o meio decide se é em fatura; (7) na operação, na recorrência, no parcelamento e na edição do pontual, a cor e o ícone de uma categoria nova só são pedidos com a pílula "Escolher cor e ícone" (no computador, em recorrência e parcelamento, ficam à vista no painel de `DEC-041`); (8) os acordos com outra pessoa não mudam.
- **Por quê:** quem cadastra uma conta futura muitas vezes não sabe a categoria. Uma categoria "Sem categoria" faria a estrutura depender de uma linha do banco. Lançando só ao pagar, a regra de que todo lançamento tem categoria continua sem exceção.
- **Impacto:** revê a decisão de 28/12/2026 de que o pontual nasce lançado (`.agents/screens/agreements-planner.md`, 11), `DEC-035` e `DEC-036`; `DIR-DOM-009`, `DIR-DOM-018`, `DIR-DOM-037`, `DIR-DOM-042`, `DIR-DB-010`, `DIR-DB-019`, `DIR-DB-021`, `DIR-DB-046`. Não exige migração de schema. A despesa de um pontual em aberto deixa de contar na categoria até o pagamento. Os pontuais antigos em aberto continuam funcionando; `npm run db:unpost-one-times` os passa para a regra nova.

### [DEC-040] Nas telas, o acordo pontual é "Marcar lançamento"

- **Status:** decidida (01/01/2027)
- **Responsável:** eu
- **Pergunta:** que nome a pessoa vê para o acordo pontual?
- **Decisão:** a ação é "Marcar lançamento"; o que ela cria é um "lançamento marcado", no tipo, no filtro, na revisão e nas mensagens. "Acordo" continua sendo o nome comum a recorrência, parcelamento e lançamento marcado. Nas regras, no código e no banco, o nome continua acordo pontual (`ONE_TIME`).
- **Por quê:** quem usa quer deixar um lançamento marcado para um dia, e não fazer um acordo.
- **Impacto:** só textos; `.agents/screens/agreements-planner.md`. Não exige migração.

### [DEC-041] No computador, o que é opcional fica em linhas fixas, e criar categoria é um painel por cima

- **Status:** decidida (01/01/2027) para recorrência e parcelamento
- **Responsável:** eu
- **Pergunta:** no computador, como oferecer os campos opcionais sem pesar o formulário nem fazer campos aparecerem do nada?
- **Decisão:** (1) o obrigatório fica em cima, como campo comum; o opcional, num bloco "Opcional" no fim, com uma linha de altura fixa por opção, que diz o que acontece se ninguém mexer (`DIR-UX-016`); (2) na recorrência são o valor (`DEC-042`), o fechamento, o meio de pagamento e a categoria; no parcelamento não há bloco: o meio de pagamento é um campo comum antes da data, porque o cartão muda o que ela é, e diz "Mês a mês, escolher ao pagar" enquanto vazio, e a categoria vazia diz "Escolher categoria" com cartão e "Escolher ao pagar" sem ele (`DEC-045`); (3) a lista de escolha abre ao lado do formulário, sempre com busca, e a da categoria tem duas etapas, categoria e subcategoria; o valor e o fechamento são digitados na linha; criar uma categoria é um painel por cima do formulário, com os nomes, a cor e o ícone juntos, e a cor e o ícone já preenchidos; (4) trocar a frequência da recorrência devolve o fechamento ao padrão; (5) no celular nada muda: continuam as pílulas.
- **Por quê:** com pílulas, cada opção ligada empurrava o formulário. Com as linhas, tudo o que existe está à vista desde o começo, e nada sai do lugar.
- **Impacto:** `DIR-UX-016` (nova), `DEC-038` e `DEC-039`. O lançamento marcado e a operação seguiram o mesmo caminho em `DEC-044`. Não exige migração.

### [DEC-042] A recorrência pode não ter valor definido

- **Status:** decidida (01/01/2027)
- **Responsável:** eu
- **Pergunta:** como cadastrar uma conta que varia, como luz e água, e o que o planner faz com o ciclo dela?
- **Decisão:** (1) a recorrência pode ser criada sem valor; no formulário, ele só é pedido com a opção "Definir valor" ligada, e aí é exigido (no computador, é uma linha do bloco "Opcional", `DEC-041`); (2) sem valor é a ausência de linha no livro de valores (ou soma zero), e nunca um valor zero; (3) o ciclo dela aparece como "Sem valor", com a situação normal, fora dos totais e da simulação, e o total avisa quantas contas ficaram de fora; (4) o valor é informado ao marcar o pagamento e vale só naquele ciclo; (5) a recorrência com valor continua com o valor da conta editável ao pagar; (6) "Ajustar valor" dá um valor a quem não tem e, com zero, o tira a partir da data escolhida.
- **Por quê:** somar zero faria a previsão parecer menor do que é, e prever pela média inventaria um número.
- **Impacto:** `DIR-DOM-018`, `DIR-DOM-037`, `DIR-DB-019`, `DIR-DB-046`; `.agents/screens/agreements-planner.md`. Não exige migração. A recorrência gravada antes com R$ 0,00 passa a aparecer como sem valor.

### [DEC-043] O lançamento marcado também pode não ter valor definido

- **Status:** decidida (01/01/2027)
- **Responsável:** eu
- **Pergunta:** a opção de deixar o valor para a hora de pagar, da recorrência (`DEC-042`), vale também em "Marcar lançamento"?
- **Decisão:** sim, com as mesmas regras: (1) o valor só é pedido com a pílula "Definir valor" ligada, na criação e na edição; quem já digitou um valor antes de ligar "Marcar lançamento" não o perde, e quem liga a opção na tela do valor continua nela; (2) sem valor, aparece como "Sem valor", fora dos totais e da simulação, e o valor é informado ao marcar o pagamento; (3) vencido sem valor, continua Atrasado, porque é conta certa (`DEC-039`); (4) enquanto nada foi pago, a edição define, muda ou tira o valor; com a conta já lançada, o valor muda, mas não sai.
- **Por quê:** quem marca uma conta para um dia muitas vezes ainda não sabe de quanto ela vem.
- **Impacto:** `DIR-DOM-018`, `DIR-DOM-037`, `DIR-DB-019`, `DIR-DB-046`; `.agents/screens/agreements-planner.md`. Não exige migração.

### [DEC-044] No computador, a operação é um painel de etapas, e o celular segue a mesma ordem

- **Status:** decidida (01/01/2027) para o lançamento simples, o lançamento marcado e o pagamento de uma conta
- **Responsável:** eu
- **Pergunta:** como levar a operação para o painel ao lado, com as opções de `DEC-041`, sem que cada intenção nova mude o formulário inteiro?
- **Decisão:** (1) a operação abre no painel ao lado, por cima do que estiver aberto, e fechar volta para ele (`DIR-UX-014`); (2) são três etapas à vista, Lançamento (natureza e descrição), Pagamento (valor e meio de pagamento) e Detalhes (data, categoria e o que for opcional); a concluída vira uma linha com o resumo e o lápis, e por isso não há etapa de revisão; (3) a pílula, no computador, é só para a intenção de fato, hoje "Marcar lançamento" e "Já está no total da fatura" (`DEC-049`), e fica à vista em todas as etapas; (4) com ela ligada, o valor e o meio de pagamento, que passam a ser opcionais, saem do Pagamento e viram linhas do bloco "Opcional", junto da categoria, e a etapa de Pagamento some; o que já foi preenchido é mantido; (5) no cartão, "Fatura" é uma linha do "Opcional", que sem escolha diz "Pela data da compra" e abre a lista por ano, com busca; trocar o meio de pagamento desfaz a escolha; (6) o pagamento de uma conta é uma etapa só, com a conta no topo, e só mostra a categoria quando o acordo não tem uma; quanto está sendo pago agora é uma linha do "Opcional", que sem escolha diz "Quitar tudo" e não aparece no cartão, que paga sempre a conta inteira; no cartão, aparece ali a "Fatura", que sem escolha diz "Pela data do pagamento" e, na recorrência, só oferece as que têm algum dia em comum com o ciclo; (7) o celular segue a mesma ordem (descrição, valor, meio de pagamento, data e categoria), com uma tela por assunto, as pílulas de sempre e a revisão no fim; (8) "Parcelar" fica para depois e entra como outra pílula, com a etapa dela. Revista em 02/01/2027: no celular, o meio de pagamento vem antes do valor, na operação e no cadastro do parcelamento; no computador, os dois seguem juntos na mesma etapa.
- **Por quê:** com as etapas à vista, a intenção ligada muda quais etapas existem, e não os campos no meio do formulário. O resumo de cada etapa já faz o papel da revisão.
- **Impacto:** `DIR-UX-014`, `DIR-UX-016`, `DIR-FE-033`; `DEC-037` e `DEC-041`. A edição do lançamento marcado continua em janela, com a ordem de antes. Não exige migração.

### [DEC-045] Parcela sem cartão só é lançada ao pagar

- **Status:** decidida (01/01/2027)
- **Responsável:** eu
- **Pergunta:** o parcelamento mês a mês lançava todas as parcelas ao nascer, e por isso exigia a categoria no cadastro, ao contrário da recorrência e do pontual (`DEC-039`). Como deixá-la para o pagamento?
- **Decisão:** (1) criar um parcelamento mês a mês não lança nada, e a categoria é opcional; (2) a parcela existe pelo contrato: uma por mês, do início ao fim, com o valor que já valia na data original dela; quando há lançamento, vale o lançado; (3) o primeiro pagamento de uma parcela, mesmo em parte, lança a parcela inteira, com o número dela, e pede a categoria se faltar, que fica gravada no parcelamento e vale para as outras; (4) o valor da parcela é fixo ao pagar e só muda em "Ajustar valores"; (5) desfazer o pagamento tira também o lançamento, salvo quando ele foi feito com valor diferente do contrato, caso em que fica, para a dívida não mudar; (6) a parcela vencida e sem lançamento continua Atrasada; (7) um mês do contrato com valor zero é uma parcela cancelada antes de outra já paga, e por isso cada parcela nasce com pelo menos um centavo; (8) ajustar valores, vencimento e categoria trava a conta, como o pagamento, para os dois não se cruzarem; (9) no cartão nada muda: todas as parcelas nascem lançadas, e a categoria é exigida; no celular, a etapa de categoria passa para depois do meio de pagamento, que diz se ela é exigida.
- **Por quê:** é a mesma regra dos outros acordos, e nenhum lançamento fica sem categoria. Descartado: lançar todas as parcelas depois, ao escolher a categoria, porque manteria duas regras para a mesma coisa.
- **Impacto:** `DIR-DOM-009`, `DIR-DOM-018`, `DIR-DOM-022`, `DIR-DOM-037`, `DIR-DOM-042`, `DIR-DB-010`, `DIR-DB-019`, `DIR-DB-022`, `DIR-DB-040`. Exige a migração que recria `vw_installment_summary`; ela também grava a compensação dos meses já cancelados antes de uma parcela paga. A despesa de uma parcela em aberto deixa de contar na categoria até o pagamento. As parcelas antigas continuam funcionando lançadas; `npm run db:unpost-installments` lista as em aberto e, com `-- --apply`, as passa para a regra nova.

### [DEC-046] Arquivar parcelamento só guarda; encerrar cancela o que falta

- **Status:** decidida (01/01/2027)
- **Responsável:** eu
- **Pergunta:** arquivar um parcelamento cancelava as parcelas em aberto e não tinha volta, ao contrário de todo o resto do app. Como deve funcionar?
- **Decisão:** (1) são duas ações, "Arquivar" e "Encerrar"; (2) arquivar só aparece no quitado, não mexe em parcela, pagamento nem saldo, e tem lista de arquivados e "Desarquivar", como na recorrência; (3) encerrar mantém as parcelas pagas e as de fatura já fechada e cancela as outras, inclusive as atrasadas; sem cartão, quase sempre só o contrato muda, e a parcela antiga que já tinha lançamento é estornada; no cartão, as parcelas saem da fatura aberta e das futuras, e o limite volta; (4) a parcela paga em parte fica com o valor já pago e vira quitada; (5) encerrar não se desfaz, e a confirmação diz quantas ficam, quantas são canceladas e quantas dessas estão atrasadas; (6) depois de encerrado, continua na lista com o que sobrou; sem nenhuma parcela, sai da lista, como o pontual cancelado (`DEC-036`); (7) no planner, o que já foi pago de um acordo arquivado, parcelamento ou recorrência, continua à vista; (8) "Ajustar valores" passa a recusar o cancelamento de parcela com pagamento, e o valor menor que o já pago.
- **Por quê:** arquivar tem o mesmo sentido em todo o app, e cancelar dívida passa a ser uma escolha com nome próprio. Substitui a regra de 09/12/2026, em que arquivar era encerrar.
- **Impacto:** `DIR-DOM-010`, `DIR-DOM-041`, `DIR-UX-008`; `features/close-installment`, `archive-installment`, `restore-installment` e `archived-installments`; `.agents/screens/agreements-planner.md`. Não exige migração.

### [DEC-047] Cartão sem primeira fatura, e exclusão do parcelamento cadastrado errado

- **Status:** (1) decidida (02/01/2027); (2) proposta, aguardando confirmação
- **Responsável:** eu
- **Pergunta:** no primeiro uso, o cartão só tinha faturas a partir do dia do cadastro, e a parcela de uma compra anterior ficava presa: contava no limite, mas a fatura não abria e encerrar a mantinha. Como deve funcionar?
- **Decisão:** (1) o cartão não tem primeira fatura, e a navegação é infinita para os dois lados, sem campo nem aviso sobre o começo dele, também nos que já existem; (2) no parcelamento no cartão sem nada pago, "Excluir" estorna todas as parcelas, também as de fatura fechada, e vale para o já encerrado.
- **Por quê:** (1) todo mundo cadastra um cartão que já usa, e o começo dele não é assunto de quem usa o app; (2) fatura fechada não é fatura paga, e encerrar não servia para desfazer um cadastro.
- **Impacto:** `DIR-DOM-041`, `DIR-DOM-043`, `DIR-DB-015`; `domain/cycles/core/cycle-start.ts`, `features/discard-installment`. Não exige migração.

### [DEC-048] Valor da parcela e fatura da 1ª parcela no cadastro do parcelamento

- **Status:** decidida (02/01/2027)
- **Responsável:** eu
- **Pergunta:** o cadastro só aceitava o valor total, e a fatura da 1ª parcela saía sempre da data da compra. Como deixar escolher os dois?
- **Decisão:** (1) o valor se digita como total ou por parcela, e a tela mostra o outro; por parcela, o total é ela vezes a quantidade; no computador, valor e número de parcelas são um campo só, que mostra o resumo e abre ao lado, como as listas; no celular, são os mesmos campos de "Ajustar valores e parcelas", também em duas etapas, a quantidade e depois o valor, com o resumo no topo e o término previsto; também no celular, o meio de pagamento é uma opção de ligar, como na recorrência, e desligada o parcelamento é mês a mês; (2) no cartão, a fatura da 1ª parcela pode ser escolhida, anterior ou posterior à compra, e as outras parcelas vão para as seguintes; sem escolher, vale a da data da compra; (3) a data da compra informada continua no lançamento, e só a competência vai para a fatura; (4) compra depois do dia 28 tem a competência recuada, para cada parcela cair em uma fatura.
- **Por quê:** é assim que a loja e a fatura mostram a compra, e a loja pode lançar a compra na fatura seguinte.
- **Impacto:** `domain/installments/core/place-in-invoice.ts` e `installment-amount-mode.ts`; `features/create-installment`; a leitura das faturas saiu de `features/operation-choose-card-invoice` para `features/card-invoices`, usada pelas duas telas. Não exige migração.

### [DEC-049] Valor definido da fatura

- **Status:** decidida (02/01/2027)
- **Responsável:** eu
- **Pergunta:** como informar o total de uma fatura sem lançar cada compra, e o que acontece com o que é lançado depois?
- **Decisão:** (1) "Definir valor", na fatura da página do cartão e no planner, grava só a diferença como ajuste na conta do cartão, mostrada como "Não detalhado"; (2) o que é lançado depois soma ao total; (3) definir de novo troca o ajuste, e "Remover valor definido", no mesmo painel, o tira; (4) só na fatura atual e nas passadas, e nunca abaixo do já pago; (5) o ajuste é reconhecido pelo tipo, pela conta do cartão e pela competência, sem coluna nova. (6) a compra que já está no total do banco sai do "Não detalhado": é a intenção `ALREADY_IN_INVOICE_TOTAL` ("Já está no total da fatura"), desligada por padrão e oferecida só quando a fatura tem valor a detalhar e a compra cabe; "Detalhar", na fatura, abre a compra com ela ligada; é uma pílula também no computador, e não uma linha do "Opcional", porque muda como a compra conta, e no celular fica só na etapa do valor, na compra e no parcelamento; (7) o cadastro do parcelamento tem a mesma opção, conferida parcela a parcela. Pagar uma conta com o cartão (`PAY_CYCLE`) ainda não a tem.
- **Por quê:** quem começa a usar o app já tem faturas em andamento. Somar é o comportamento esperado de uma compra nova; a exceção precisa ser dita por quem lança.
- **Impacto:** `DIR-DOM-044`, `DIR-DB-028`; `domain/cycles/core/plan-invoice-amount.ts`, `features/define-invoice-amount`, `features/operation-already-in-invoice-total`, `features/create-installment`, `features/card-profile`, `features/agreements-planner`. O endereço da operação passou a aceitar várias intenções (`intents`). Não exige migração.
