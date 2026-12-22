# Regras do legado (`modules/operations`)

Estas regras valem **só para código em `modules/operations/**`**, a única área legada que resta, congelada até o redesenho (`DEC-023`; trilha em `.agents/backlog/operations/`, regra `DIR-ARQ-023`). Cada uma foi substituída por uma regra nova para `domain/**` e `features/**`, indicada abaixo. Regras com status "histórica" ficaram sem objeto com o fim da migração e continuam aqui só para o ID não ser reaproveitado. O arquivo é apagado depois do redesenho de `operations`.

| Regra legada | Substituída no código novo por |
| --- | --- |
| `DIR-ARQ-003` (DomainError + UoW) | `DIR-APP-004` (`runInTransaction`) e `DIR-CORE-004` (`DomainError`) |
| `DIR-ARQ-004`, `DIR-ARQ-005`, `DIR-ARQ-006` | `DIR-APP-002` e `DIR-APP-003` (helper `runWithSpaceAccess`) |
| `DIR-ARQ-007` (já absorvida) | `DIR-TRP-002` |
| `DIR-ARQ-008`, `DIR-ARQ-009` (`node:test`) | `DIR-TEST-001` a `003` (Vitest) |
| `DIR-FE-001` (factory do módulo) | `DIR-TRP-001` |
| `DIR-FE-006` (views) | `DIR-FE-029` |
| `DIR-FE-008` (pipeline das actions) | `DIR-TRP-002` |
| `DIR-FE-013` (globais) | `DIR-FE-031` |
| `DIR-FE-014` (menu-actions) | `DIR-FE-030` |
| `DIR-FE-020` (fachada entre módulos, `DEC-001`) | `DIR-FE-028` |

Além destas, a estrutura de `modules/operations/{models,application,infra,ui}` (interfaces `I*Repository`, factory por módulo, policies em `application/`) continua valendo para ele até o redesenho, como descrita nas próprias regras abaixo.

## [DIR-ARQ-003] Erro de domínio (`policies/`, `Result` e UoW)

- **Escopo:** `modules/operations/application/use-cases/`, `modules/operations/application/policies/`
- **Invariante:** Policies de domínio (`application/policies/`) validam invariantes lançando `*DomainError` (funcionando dentro ou fora de transação); use cases nunca deixam `*DomainError` escapar (convertem para `failure(err.message)` no `catch`), usam `return failure(msg)` para validações locais fora de transação e nunca retornam `failure(...)` dentro de `uow.run`.
- **Gatilho (WHEN):** Ao implementar regras de negócio em policies ou tratar erros de domínio em use cases, com ou sem UoW.
- **Ação obrigatória (THEN):** Lançar `*DomainError` em policies e dentro de `uow.run` (garantindo rollback no Prisma), usar `return failure("...")` em validações locais do use case fora de transação, e capturar `*DomainError` no `catch` do use case devolvendo `failure(err.message)`.
- **Antipadrão (NEVER):** Retornar `failure(...)` dentro de `uow.run` (causando commit parcial), dar `throw new *DomainError` solto no corpo do use case fora de transação (fora de policy) ou deixar `*DomainError` escapar sem conversão para `Result`.
- **Por quê:** Garante rollback seguro no Prisma `$transaction` e permite reutilizar policies de domínio dentro e fora de UoW sem quebrar o contrato `Result<T>` dos use cases.
- **Legado que viola:** Nenhum conhecido — ver a seção `DIR-ARQ-003` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Verificação:** teste — Specs de use cases com UoW (conversão de `*DomainError` e rollback). Estado: parcial (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada; vale só para `modules/operations` (22/12/2026, `DEC-023`)
- **Origem:** Auditoria completa dos módulos (B07)

## [DIR-ARQ-004] Mensagem genérica para erros inesperados

- **Escopo:** `modules/operations/application/use-cases/`
- **Invariante:** Erros inesperados capturados no `catch` de qualquer use case (leitura ou escrita) são registrados no servidor com `console.error` e retornam sempre uma mensagem genérica ao cliente, nunca `error.message`.
- **Gatilho (WHEN):** Ao implementar ou revisar o bloco `catch` de qualquer use case.
- **Ação obrigatória (THEN):** Logar o erro detalhado com `console.error("[NomeUseCase] ...", err)` e retornar `failure("Ocorreu um erro interno. Tente novamente mais tarde.")` (exceto quando o erro for um `*DomainError` tratado explicitamente).
- **Antipadrão (NEVER):** Retornar `failure(error.message)` ou expor mensagens técnicas de Prisma/infraestrutura para a UI.
- **Por quê:** Evita vazar detalhes internos de banco e infraestrutura para o usuário final mantendo o diagnóstico completo nos logs do servidor.
- **Legado que viola:** nenhum conhecido — ver a seção `DIR-ARQ-004` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Verificação:** check:rules + teste — `DIR-ARQ-004/failure-raw-error-message`. Estado: catraca (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada; vale só para `modules/operations` (22/12/2026, `DEC-023`)
- **Origem:** Auditoria completa dos módulos (B07)
- **Implementa:** `DIR-UX-006`

## [DIR-ARQ-005] Log padronizado de falha de acesso e permissão

- **Escopo:** `modules/operations/application/use-cases/`
- **Invariante:** Todo use case que valida acesso ao espaço ou permissão registra falhas de acesso e permissão negada com `console.warn` no formato `` `[NomeUseCase] ... partyId=…, contextId=…` ``. _(Regime: código novo obrigatório, legado em catraca.)_
- **Gatilho (WHEN):** Ao implementar ou revisar as guardas de acesso ao espaço e permissão em qualquer use case (leitura ou escrita).
- **Ação obrigatória (THEN):** Registrar `console.warn` contendo `[NomeUseCase]`, `partyId` e `contextId` antes de retornar `failure(...)`.
- **Antipadrão (NEVER):** Retornar falha de acesso ou permissão silenciosamente sem `console.warn` ou omitir `partyId`/`contextId` no log.
- **Por quê:** Garante rastreabilidade uniforme de tentativas de acesso indevido entre contextos sem criar pontos cegos em leituras ou escritas.
- **Legado que viola:** `operations` — ver a seção `DIR-ARQ-005` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Verificação:** check:rules + revisão — `DIR-ARQ-005/access-denied-without-warn`; formato do log em revisão. Estado: catraca (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada; vale só para `modules/operations` (22/12/2026, `DEC-023`)
- **Origem:** Auditoria completa dos módulos (B08)
- **Implementa:** `DIR-DOM-006`

## [DIR-ARQ-006] Retorno explícito em use cases

- **Escopo:** `modules/operations/application/use-cases/`
- **Invariante:** Todo método `execute` de use case declara explicitamente o tipo de retorno `Promise<Result<T>>`. _(Regime: código novo obrigatório, legado em catraca.)_
- **Gatilho (WHEN):** Ao criar ou alterar qualquer use case em `application/use-cases/`.
- **Ação obrigatória (THEN):** Declarar `: Promise<Result<T>>` na assinatura do método `execute`.
- **Antipadrão (NEVER):** Deixar o retorno do `execute` inferido pelo TypeScript.
- **Por quê:** Trava o contrato público na fronteira do use case para que quebras de tipo apareçam localmente em vez de vazar para actions e UI.
- **Legado que viola:** nenhum conhecido — ver a seção `DIR-ARQ-006` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Verificação:** check:rules — `DIR-ARQ-006/use-case-implicit-return`. Estado: catraca (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada; vale só para `modules/operations` (22/12/2026, `DEC-023`)
- **Origem:** Auditoria completa dos módulos (B05)

## [DIR-ARQ-007] ~~Validação de filtros de listagem com `safeParse` na Server Action~~ — absorvida por `DIR-FE-008`

- **Status:** absorvida (12/2026). Conteúdo integral (schema em `models/`, `safeParse` e mensagem da primeira issue) está em `DIR-FE-008`. ID mantido apenas para não ser reaproveitado; cite `DIR-FE-008`.

## [DIR-ARQ-008] Cobertura mínima de specs co-localizados (escopo enxuto)

- **Escopo:** `modules/operations/application/use-cases/`, `modules/operations/application/services/`, `modules/operations/infra/mappers/`
- **Invariante:** Todo use case de escrita (mutação), serviço puro em `application/services/` e mapper com lógica de transformação/datas possui um `.spec.ts` co-localizado ao lado do arquivo testado. _(Regime: código novo obrigatório, legado em catraca — 12 módulos violam.)_
- **Gatilho (WHEN):** Ao criar um novo use case de escrita, serviço de aplicação puro ou mapper com lógica.
- **Ação obrigatória (THEN):** Criar o arquivo `.spec.ts` irmão na mesma pasta usando `node:test` e `node:assert/strict`.
- **Antipadrão (NEVER):** Entregar mutação nova, calculadora pura ou mapper com regra de data/valor sem spec co-localizado.
- **Por quê:** Concentra o esforço de teste automatizado onde bugs causam corrupção de estado financeiro, sem travar a entrega com specs triviais.
- **Legado que viola:** `operations` — ver a seção `DIR-ARQ-008` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Verificação:** check:rules — `DIR-ARQ-008/write-use-case-without-spec`, `DIR-ARQ-008/service-without-spec`; mappers com lógica em revisão. Estado: catraca (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada; vale só para `modules/operations` (22/12/2026, `DEC-023`)
- **Origem:** Auditoria completa dos módulos (B23)

## [DIR-ARQ-009] Isolamento de testes unitários e asserções obrigatórias em queries

- **Escopo:** `modules/operations/**/*.spec.ts`
- **Invariante:** Specs de `application/` (use cases e services) e mappers rodam isolados com fakes inline (`setup()`), sem importar Prisma; specs de `*.queries.ts` rodam contra banco de teste real com asserções obrigatórias.
- **Gatilho (WHEN):** Ao escrever ou manter qualquer arquivo `.spec.ts` de módulo.
- **Ação obrigatória (THEN):** Usar fakes inline via `setup()` em testes de `application/` e mappers; em `*.queries.spec.ts`, garantir dados mínimos (fixture/seed) ou falhar explicitamente caso o ambiente não tenha os dados necessários.
- **Antipadrão (NEVER):** Importar `@/lib/prisma` em specs de `application/` ou usar `if (!found) return;` em `*.queries.spec.ts` passando verde sem executar asserções.
- **Por quê:** Mantém testes de domínio rápidos e determinísticos enquanto impede que testes de integração passem verde sem validar nada.
- **Legado que viola:** nenhum.
- **Verificação:** check:rules — `DIR-ARQ-009/prisma-in-unit-spec`, `DIR-ARQ-009/early-return-in-queries-spec`. Estado: catraca (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada; vale só para `modules/operations` (22/12/2026, `DEC-023`)
- **Origem:** Auditoria completa dos módulos (B24)

## [DIR-FE-001] Server Pages consomem Use Case via Factory, não Server Actions

- **Escopo:** `app/**/page.tsx` (incluindo rotas dinâmicas `[id]`, slots paralelos `@master`/`@modal/*`, layouts e Server Components de página).
- **Invariante:** Toda Server Page busca dados diretamente da camada de aplicação (Use Case ou Query via Factory), nunca via Server Action (`ui/actions`).
- **Gatilho (WHEN):** Ao criar ou alterar qualquer `page.tsx` (ou Server Component de página/layout) que carregue dados no servidor.
- **Ação obrigatória (THEN):** Validar sessão e parâmetros no servidor e invocar o Use Case/Query via Factory do módulo. Manter Server Actions de leitura restritas a chamadas originadas em Client Components.
- **Antipadrão (NEVER):** Importar ou chamar funções de `modules/*/ui/actions/*` dentro de `app/**/page.tsx`, `app/**/layout.tsx` ou Server Components de carga inicial.
- **Por quê:** Evita expor endpoints `POST` (`"use server"`) para leituras puramente de SSR, elimina dois caminhos de leitura no servidor para o mesmo dado e mantém clara a fronteira entre Server Components e camada de transporte de UI.
- **Legado que viola:** _sem legado conhecido._
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** check:rules — `DIR-FE-001/page-imports-action`. Estado: catraca (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada; vale só para `modules/operations` (22/12/2026, `DEC-023`)
- **Origem:** matriz UI, U01

## [DIR-FE-006] Estrutura de views com AdaptiveConfig e lógica comum em hooks/

- **Escopo:** `modules/operations/ui/views/**` e `modules/operations/ui/components/**`.
- **Invariante:** Toda pasta em `views/` é uma view adaptativa com `AdaptiveConfig` (`{hook, View}`), e lógica compartilhada entre desktop e mobile vive em `hooks/` (nunca em `shared.ts`); peças controladas apenas por prop ficam em `components/`.
- **Gatilho (WHEN):** Ao criar ou organizar views adaptativas, hooks de viewport ou diálogos auxiliares de um módulo.
- **Ação obrigatória (THEN):** Estruturar toda pasta em `views/` com `index.ts`, `types.ts`, `desktop/`, `mobile/` e `AdaptiveConfig` (`hook.ts` na raiz quando o hook for único, ou `desktop/hook.ts` + `mobile/hook.ts` quando variar por viewport). Colocar lógica compartilhada entre viewports em `hooks/`. Mover dialogs ou componentes que apenas recebem contexto por prop (sem `AdaptiveConfig`) para `components/`.
- **Antipadrão (NEVER):** Criar `shared.ts` dentro de `views/`; colocar em `views/` componentes sem `AdaptiveConfig` controlados apenas por props ou arquivos soltos fora de pastas de view.
- **Por quê:** Mantém previsibilidade total ao abrir `views/`, evita que `shared.ts` vire arquivo-lixeira e separa claramente views adaptativas de componentes controlados.
- **Legado que viola:** nenhum conhecido — ver a seção `DIR-FE-006` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** média
- **Verificação:** check:rules + revisão — `DIR-FE-006/views-shared-ts`; estrutura `desktop/`+`mobile/` em revisão. Estado: histórica (mapa em `.agents/rules/verification.md`).
- **Status:** histórica (22/12/2026): sem objeto depois da migração; texto e ID mantidos
- **Origem:** matriz UI, U07, U08

## [DIR-FE-008] Pipeline único em Server Actions, sem try/catch local

- **Escopo:** `modules/operations/ui/actions/**`.
- **Invariante:** Toda Server Action (leitura ou escrita) segue `getSession` → `safeParse` quando recebe entrada → Factory → `Promise<Result<T>>` (`DIR-ARQ-006`), sem `try/catch` local; chamar Factory de outro módulo só é permitido para domínios transversais com contrato explícito de escopo.
- **Gatilho (WHEN):** Ao criar ou alterar qualquer Server Action de leitura ou escrita em `ui/actions/`.
- **Ação obrigatória (THEN):** Validar sessão, validar parâmetros de entrada (filtros, paginação e payload) com `Schema.safeParse` usando schema Zod declarado em `models/` e devolver `failure(parsed.error.issues[0]?.message ?? "Filtros inválidos")` em caso de erro, invocar a Factory do módulo (ou de módulo transversal com contrato explícito, como `AgreementFactory` com `scope`) e declarar retorno explícito `Promise<Result<T>>` (`DIR-ARQ-006`). Deixar o encapsulamento de falhas e mensagens genéricas para a camada de aplicação (`DIR-ARQ-003` / `DIR-ARQ-004`).
- **Antipadrão (NEVER):** Passar filtros crus para o use case confiando apenas no TypeScript; usar `.parse(...)` com `try/catch` expondo `error.message` bruto do Zod; omitir `safeParse` (quando há parâmetros) ou tipo de retorno explícito em actions de leitura; envolver a chamada do Use Case em `try/catch` na action; retornar `failure(error.message)` (viola `DIR-ARQ-004`); chamar Factory de outro módulo de domínio sem contrato transversal.
- **Atenção (sessão):** o `proxy.ts` (`AuthMiddlewareGuard`) deixa passar todo `POST`, então nenhuma Server Action é protegida por ele; `getSession` na própria action é a única barreira de autenticação.
- **Por quê:** Elimina assimetria entre leitura e escrita, evita vazamento de mensagens técnicas (`DIR-ARQ-004`) e impede acoplamento silencioso entre módulos na camada de UI.
- **Legado que viola:** `operations` — ver a seção `DIR-FE-008` em `.agents/backlog/refactor/modules/<módulo>.md` e a seção `DIR-ARQ-007` (validação de filtros, absorvida).
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** check:rules + revisão — `DIR-FE-008/action-without-session`, `DIR-FE-008/action-try-catch`, `DIR-FE-008/action-parse`, `DIR-FE-008/action-error-message`. Estado: catraca (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada; vale só para `modules/operations` (22/12/2026, `DEC-023`)
- **Origem:** matriz UI, U11, U13; absorve `DIR-ARQ-007` (Auditoria B14)

## [DIR-FE-013] Globais agnósticos de domínio (sem @/modules nem vocabulário de entidade)

- **Escopo:** `components/**` e `hooks/**` (globais).
- **Invariante:** Componentes e hooks globais nunca importam `@/modules/**` nem carregam vocabulário, rótulos ou defaults de entidades de domínio.
- **Gatilho (WHEN):** Ao criar ou alterar qualquer componente em `components/**` ou hook em `hooks/**`.
- **Ação obrigatória (THEN):** Manter `components/**` e `hooks/**` globais livres de imports `@/modules/**` e de nomes/textos padrão de entidades específicas, recebendo dados, rótulos e callbacks via props ou composição no nível de `app/`.
- **Antipadrão (NEVER):** Importar `@/modules/**` dentro de `components/**` ou `hooks/**` globais; usar nomes ou defaults de domínio em globais (ex.: `walletName`, `entityName = "Carteira"`, `"Nova Operação"`).
- **Por quê:** Evita dependências circulares entre infraestrutura global e módulos de domínio e impede vazamento de vocabulário de uma entidade para outras telas.
- **Legado que viola:** nenhum conhecido — ver a seção `DIR-FE-013` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** check:rules + revisão — `DIR-FE-013/global-imports-module`; vocabulário de domínio em revisão. Estado: catraca (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada; vale só para `modules/operations` (22/12/2026, `DEC-023`); vocabulário de domínio nos globais é `DIR-FE-031`
- **Origem:** matriz UI, U17, U18

## [DIR-FE-014] Organização de menu-actions por superfície e montagem de contexto em hooks

- **Escopo:** `modules/operations/ui/menu-actions/**` e hooks das views consumidoras.
- **Invariante:** Ações de menu são organizadas em `menu-actions/` com um arquivo por superfície (`overview.ts`, `list.ts`, `profile.ts` e arquivos extras apenas para sub-entidades reais, como `cycles.ts`) mais `types.ts`; o objeto de contexto com callbacks é montado no hook da view (`hook.ts` ou `hooks/`), nunca em `shared.ts`.
- **Gatilho (WHEN):** Ao criar ou alterar ações de menu de contexto (listas, overview, perfil ou sub-entidades) de um módulo.
- **Ação obrigatória (THEN):** Declarar cada superfície de menu em seu próprio arquivo dentro de `menu-actions/` e centralizar os tipos de contexto/callbacks em `types.ts`. Montar o contexto de ações dentro do hook da view (`DIR-FE-006`). Manter ações simétricas coerentes com o fluxo da superfície (ex.: `restore` presente quando a lista suporta restauração).
- **Antipadrão (NEVER):** Definir listas de ações de menu inline dentro de componentes de tabela/card; montar o contexto de ações em `shared.ts` (viola `DIR-FE-006`); misturar ações de sub-entidades distintas em um único arquivo monolítico.
- **Por quê:** Mantém descoberta previsível entre módulos, acomoda sub-entidades sem inchar `profile.ts` e evita que `shared.ts` vire ponto paralelo de lógica de view.
- **Legado que viola:** nenhum.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** baixa
- **Verificação:** revisão — Organização de menu-actions. Estado: histórica (mapa em `.agents/rules/verification.md`).
- **Status:** histórica (22/12/2026): sem objeto depois da migração; texto e ID mantidos
- **Origem:** matriz UI, U19

## [DIR-FE-020] Fronteira entre módulos em ui/ via fachada pública ou composição em app/

- **Escopo:** `modules/operations/ui/**`.
- **Invariante:** Um módulo não faz imports profundos de arquivos internos de `ui/` de outro módulo de domínio; reutilização entre módulos ocorre apenas via fachada pública (`index.ts`) do módulo ou por composição na `app/**/page.tsx`.
- **Decisão:** `DEC-001` (`.agents/backlog/decisions.md`): fachada pública em `modules/<modulo>/ui/index.ts`, importada como `@/modules/<modulo>/ui`.
- **Gatilho (WHEN):** Ao precisar reutilizar componentes, hooks ou utilitários de outro módulo de domínio dentro de `modules/<modulo>/ui/**`.
- **Ação obrigatória (THEN):** Promover utilitários genéricos para global, importar apenas da fachada pública (`index.ts`) do módulo fornecedor ou compor os módulos na `app/**/page.tsx`.
- **Antipadrão (NEVER):** Fazer imports profundos de arquivos internos de outro módulo (`@/modules/<outro>/ui/...`).
- **Por quê:** Impede acoplamento interno entre módulos de domínio e permite evoluir a estrutura interna de um módulo sem quebrar outros.
- **Legado que viola:** `operations` — ver a seção `DIR-FE-020` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** check:rules — `DIR-FE-020/deep-cross-module-ui`. Estado: histórica (mapa em `.agents/rules/verification.md`).
- **Status:** histórica (22/12/2026): sem objeto depois da migração; texto e ID mantidos (decidida em `DEC-001`)
- **Origem:** matriz UI, U17, U18 (desmembrada da antiga DIR-FE-013)
