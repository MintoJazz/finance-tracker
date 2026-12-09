### [DIR-ARQ-001] Paginação no servidor com exceção para séries temporais

- **Escopo:** `modules/*/application/interfaces/*-queries.interface.ts`, `modules/*/infra/repositories/*-prisma.queries.ts`
- **Invariante:** Toda listagem de domínio é paginada no servidor retornando `Page<T>`, exceto séries temporais paginadas por horizonte (`offset` / `from` / `to`). _(Regime: código novo obrigatório, legado em catraca.)_
- **Gatilho (WHEN):** Ao criar ou estender uma consulta de listagem (`list*`) ou filtro dependente de estado derivado.
- **Ação obrigatória (THEN):** Aplicar `skip/take/count` na `infra` retornando `Page<T>` e resolver filtros de estado derivado na persistência via predicados locais do módulo ou views SQL.
- **Antipadrão (NEVER):** Retornar listas completas sem paginação para filtrar ou paginar no cliente.
- **Por quê:** Mantém contrato único e escalável para listagens sem vazar regras de banco para fora da `infra` nem empurrar grandes volumes para o cliente.
- **Legado que viola:** `recurrences` (`listRecurrencesByContextId` filtra `OVERDUE`/`ACTIVE` em memória e pagina no cliente); `installments` (`listInstallmentsByContextId` filtra `type`/`status`/`q` em memória e pagina no cliente); `categories` (`listCategoryChildren` e `listArchivedCategories` sem `Page<T>`).
- **Verificação:** Revisão (e grep/teste de contrato opcional checando retorno `Page<...>` em `list*` de `*.queries.ts`).
- **Status:** confirmada
- **Origem:** Auditoria completa dos módulos (B15)

### [DIR-ARQ-002] Separação de datas por natureza (instantes vs. datas civis)

- **Escopo:** `lib/formatters.ts`, `modules/*/models/`, `modules/*/application/`, `modules/*/infra/mappers/`, `modules/*/ui/`
- **Invariante:** Instantes reais (`createdAt`, `removedAt`) trafegam como `Date` e são formatados com `formatInstant(Date)`; datas civis (`dueDate`, `competenceDate`, `date`, `startsAt`, `endsAt`, `effectiveAt`, `effectiveFrom`, `nextDueDate`, `closingDate`, `settlementDate`, `birthDate`, `from`/`to`, `lastActivityAt` derivado de `dueDate`) trafegam como string `"YYYY-MM-DD"`, convertem para `Date` apenas na fronteira do Prisma e em calculadoras puras, e são formatadas com `formatCivilDate(string)`. _(Regime: código novo obrigatório, legado em catraca — mais de 5 módulos violam.)_
- **Gatilho (WHEN):** Ao modelar, validar, mapear, comparar ou exibir qualquer campo de data em schemas, DTOs, mappers, use cases ou UI.
- **Ação obrigatória (THEN):** Usar `Date` + `formatInstant` para instantes e string `"YYYY-MM-DD"` + `formatCivilDate` para datas civis, concentrando conversões Prisma/string nos helpers compartilhados da `infra`.
- **Antipadrão (NEVER):** Trafegar datas civis como `Date` entre camadas, usar `new Date("YYYY-MM-DD")` em lógica/UI ou aplicar normalização UTC (`toCivilDate`) em instantes reais.
- **Por quê:** Impede deslocamentos silenciosos de fuso horário (UTC vs. UTC-3) em datas financeiras e permite que o TypeScript barre a mistura entre instantes e datas de calendário.
- **Legado que viola:** `lib/formatters.ts` (`formatDate` aplica `toCivilDate` em qualquer `Date`); `wallets` (`lastActivityAt` como `Date` passando por `formatDate`); `recurrences` (`new Date(startsAt/endsAt)` em `get-recurrence-cycles.use-case.ts` e `createdAt` como `z.union([z.string(), z.date()])` em `recurrence-profile.schema.ts`); `auth` (`birthDate` como `Date`); `categories` (`from`/`to` como `Date`); `cycles` (`closingDate`, `settlementDate`, `dueDate` aceitando `Date`); `movements` (`dueDate`, `competenceDate`, `date` como `Date` e `new Date(...)` direto na UI); `installments` (`toDay` usando `format(date, "yyyy-MM-dd")` em fuso local); `agreements` (`startsAt`, `endsAt`, `effectiveAt`, `effectiveFrom` como `Date`).
- **Verificação:** ESLint (`no-restricted-syntax` bloqueando `new Date(<argumento>)` — `NewExpression[callee.name="Date"][arguments.length>0]` — fora dos helpers de data, liberando `new Date()` sem argumentos para instantes como `removedAt = new Date()`, em modo catraca/allowlist para legado) + revisão de classificação (instante vs. civil).
- **Status:** confirmada
- **Origem:** Auditoria completa dos módulos (B22)

### [DIR-ARQ-003] Erro de domínio (`policies/`, `Result` e UoW)

- **Escopo:** `modules/*/application/use-cases/`, `modules/*/application/policies/`
- **Invariante:** Policies de domínio (`application/policies/`) validam invariantes lançando `*DomainError` (funcionando dentro ou fora de transação); use cases nunca deixam `*DomainError` escapar (convertem para `failure(err.message)` no `catch`), usam `return failure(msg)` para validações locais fora de transação e nunca retornam `failure(...)` dentro de `uow.run`.
- **Gatilho (WHEN):** Ao implementar regras de negócio em policies ou tratar erros de domínio em use cases, com ou sem UoW.
- **Ação obrigatória (THEN):** Lançar `*DomainError` em policies e dentro de `uow.run` (garantindo rollback no Prisma), usar `return failure("...")` em validações locais do use case fora de transação, e capturar `*DomainError` no `catch` do use case devolvendo `failure(err.message)`.
- **Antipadrão (NEVER):** Retornar `failure(...)` dentro de `uow.run` (causando commit parcial), dar `throw new *DomainError` solto no corpo do use case fora de transação (fora de policy) ou deixar `*DomainError` escapar sem conversão para `Result`.
- **Por quê:** Garante rollback seguro no Prisma `$transaction` e permite reutilizar policies de domínio dentro e fora de UoW sem quebrar o contrato `Result<T>` dos use cases.
- **Legado que viola:** Nenhum conhecido (os 8 use cases com UoW já respeitam o rollback e `categories/update-category.use-case.ts` usa `CategoryPolicy` com captura no `catch`).
- **Verificação:** Teste unitário de use case (única proteção efetiva para garantir conversão de `*DomainError` e rollback na UoW) + revisão. _(Pendência: cobertura unitária completa nos use cases com UoW; grep não é garantia confiável para esta regra.)_
- **Status:** confirmada
- **Origem:** Auditoria completa dos módulos (B07)

### [DIR-ARQ-004] Mensagem genérica para erros inesperados

- **Escopo:** `modules/*/application/use-cases/`
- **Invariante:** Erros inesperados capturados no `catch` de qualquer use case (leitura ou escrita) são registrados no servidor com `console.error` e retornam sempre uma mensagem genérica ao cliente, nunca `error.message`.
- **Gatilho (WHEN):** Ao implementar ou revisar o bloco `catch` de qualquer use case.
- **Ação obrigatória (THEN):** Logar o erro detalhado com `console.error("[NomeUseCase] ...", err)` e retornar `failure("Ocorreu um erro interno. Tente novamente mais tarde.")` (exceto quando o erro for um `*DomainError` tratado explicitamente).
- **Antipadrão (NEVER):** Retornar `failure(error.message)` ou expor mensagens técnicas de Prisma/infraestrutura para a UI.
- **Por quê:** Evita vazar detalhes internos de banco e infraestrutura para o usuário final mantendo o diagnóstico completo nos logs do servidor.
- **Legado que viola:** `recurrences` (`GetRecurrenceProfileUseCase` e `GetRecurrenceCyclesUseCase`).
- **Verificação:** Grep / ESLint (barrar `failure(err.message)` fora de blocos `instanceof *DomainError` em `*.use-case.ts`) + teste unitário simulando erro inesperado.
- **Status:** confirmada
- **Origem:** Auditoria completa dos módulos (B07)

### [DIR-ARQ-005] Log padronizado de falha de acesso e permissão

- **Escopo:** `modules/*/application/use-cases/`
- **Invariante:** Todo use case que valida acesso ao espaço ou permissão registra falhas de acesso e permissão negada com `console.warn` no formato `` `[NomeUseCase] ... partyId=…, contextId=…` ``. _(Regime: código novo obrigatório, legado em catraca.)_
- **Gatilho (WHEN):** Ao implementar ou revisar as guardas de acesso ao espaço e permissão em qualquer use case (leitura ou escrita).
- **Ação obrigatória (THEN):** Registrar `console.warn` contendo `[NomeUseCase]`, `partyId` e `contextId` antes de retornar `failure(...)`.
- **Antipadrão (NEVER):** Retornar falha de acesso ou permissão silenciosamente sem `console.warn` ou omitir `partyId`/`contextId` no log.
- **Por quê:** Garante rastreabilidade uniforme de tentativas de acesso indevido entre contextos sem criar pontos cegos em leituras ou escritas.
- **Legado que viola:** `recurrences` (`Update`, `Archive`, `Restore`, `SetActive`, `GetFormOptions`); `categories` (todos os 10 use cases); `installments` (`change-category`, `get-by-id`, `get-form-options`, `update-name`); `operations` (os 3 use cases); `storage` (`request-upload`, sem `console.warn` na negação de permissão e sem `partyId`/`contextId`).
- **Verificação:** Grep / teste de contrato (use case que chama `spaceAccessProvider`/`getSpaceAccess` deve conter `console.warn`) + revisão do formato.
- **Status:** confirmada
- **Origem:** Auditoria completa dos módulos (B08)

### [DIR-ARQ-006] Retorno explícito em use cases

- **Escopo:** `modules/*/application/use-cases/`
- **Invariante:** Todo método `execute` de use case declara explicitamente o tipo de retorno `Promise<Result<T>>`. _(Regime: código novo obrigatório, legado em catraca.)_
- **Gatilho (WHEN):** Ao criar ou alterar qualquer use case em `application/use-cases/`.
- **Ação obrigatória (THEN):** Declarar `: Promise<Result<T>>` na assinatura do método `execute`.
- **Antipadrão (NEVER):** Deixar o retorno do `execute` inferido pelo TypeScript.
- **Por quê:** Trava o contrato público na fronteira do use case para que quebras de tipo apareçam localmente em vez de vazar para actions e UI.
- **Legado que viola:** `wallets` (7 use cases); `recurrences` (`Archive`, `Restore`, `SetActive`); `cards` (6 de 7 use cases); `auth` (`login`); `space` (`get-acess`).
- **Verificação:** ESLint (`@typescript-eslint/explicit-function-return-type` ou `@typescript-eslint/explicit-module-boundary-types` em `*.use-case.ts`).
- **Status:** confirmada
- **Origem:** Auditoria completa dos módulos (B05)

### [DIR-ARQ-007] Validação de filtros de listagem com `safeParse` na Server Action

- **Escopo:** `modules/*/ui/actions/*.action.ts`, `modules/*/models/`
- **Invariante:** Toda Server Action que recebe parâmetros de filtro ou paginação valida a entrada com `Schema.safeParse` na borda e devolve `failure(parsed.error.issues[0]?.message ?? "Filtros inválidos")` em caso de erro. _(Regime: código novo obrigatório, legado em catraca.)_
- **Gatilho (WHEN):** Ao criar ou alterar qualquer Server Action de listagem ou consulta que receba filtros.
- **Ação obrigatória (THEN):** Definir schema Zod para os filtros em `models/` e validar na action usando `.safeParse(...)`, retornando `failure(...)` com a mensagem limpa da primeira issue.
- **Antipadrão (NEVER):** Passar filtros crus para o use case confiando apenas no TypeScript ou usar `.parse(...)` com `try/catch` expondo `error.message` bruto do Zod.
- **Por quê:** Protege a fronteira HTTP das Server Actions contra payloads inválidos em runtime usando o mesmo molde limpo das actions de escrita.
- **Legado que viola:** `wallets` (`get-wallets.action`); `recurrences` (`get-recurrences.action` sem parse; `get-recurrence-cycles.action` com `.parse` em `try/catch`); `cards` (`get-cards.action`); `categories` (`get-categories-tree`, `get-category-basic-info`, `get-category-children` e as 6 actions de `get-tab-content`).
- **Verificação:** ESLint / grep (barrar `.parse(` em `ui/actions/*.action.ts` e exigir `.safeParse(` em actions com filtro) + revisão de cobertura do schema.
- **Status:** confirmada
- **Origem:** Auditoria completa dos módulos (B14)

### [DIR-ARQ-008] Cobertura mínima de specs co-localizados (escopo enxuto)

- **Escopo:** `modules/*/application/use-cases/`, `modules/*/application/services/`, `modules/*/infra/mappers/`
- **Invariante:** Todo use case de escrita (mutação), serviço puro em `application/services/` e mapper com lógica de transformação/datas possui um `.spec.ts` co-localizado ao lado do arquivo testado. _(Regime: código novo obrigatório, legado em catraca — 12 módulos violam.)_
- **Gatilho (WHEN):** Ao criar um novo use case de escrita, serviço de aplicação puro ou mapper com lógica.
- **Ação obrigatória (THEN):** Criar o arquivo `.spec.ts` irmão na mesma pasta usando `node:test` e `node:assert/strict`.
- **Antipadrão (NEVER):** Entregar mutação nova, calculadora pura ou mapper com regra de data/valor sem spec co-localizado.
- **Por quê:** Concentra o esforço de teste automatizado onde bugs causam corrupção de estado financeiro, sem travar a entrega com specs triviais.
- **Legado que viola:** `wallets`, `recurrences`, `agreements`, `auth`, `cards`, `categories`, `cycles`, `installments`, `movements`, `operations`, `space`, `storage`.
- **Verificação:** Script/teste de contrato em modo catraca (checando `.spec.ts` irmão em arquivos novos/modificados de `application/services/` e use cases de escrita).
- **Status:** confirmada
- **Origem:** Auditoria completa dos módulos (B23)

### [DIR-ARQ-009] Isolamento de testes unitários e asserções obrigatórias em queries

- **Escopo:** `modules/**/*.spec.ts`
- **Invariante:** Specs de `application/` (use cases e services) e mappers rodam isolados com fakes inline (`setup()`), sem importar Prisma; specs de `*.queries.ts` rodam contra banco de teste real com asserções obrigatórias.
- **Gatilho (WHEN):** Ao escrever ou manter qualquer arquivo `.spec.ts` de módulo.
- **Ação obrigatória (THEN):** Usar fakes inline via `setup()` em testes de `application/` e mappers; em `*.queries.spec.ts`, garantir dados mínimos (fixture/seed) ou falhar explicitamente caso o ambiente não tenha os dados necessários.
- **Antipadrão (NEVER):** Importar `@/lib/prisma` em specs de `application/` ou usar `if (!found) return;` em `*.queries.spec.ts` passando verde sem executar asserções.
- **Por quê:** Mantém testes de domínio rápidos e determinísticos enquanto impede que testes de integração passem verde sem validar nada.
- **Legado que viola:** `wallets`, `recurrences` e `installments` (`return;` precoce sem asserções em specs de queries). _(Nenhum spec de `application/` ou mapper importa `@/lib/prisma`.)_
- **Verificação:** ESLint (`no-restricted-imports` bloqueando `@/lib/prisma` em `application/**/*.spec.ts`) + grep/revisão contra `return` precoce antes de `assert.` em specs.
- **Status:** confirmada
- **Origem:** Auditoria completa dos módulos (B24)

### [DIR-ARQ-010] Leitura de registros arquivados por ID (`removedAt`)

- **Escopo:** `modules/*/infra/repositories/*-prisma.queries.ts`, `modules/*/infra/repositories/*-prisma.repository.ts`, `modules/*/application/use-cases/`
- **Invariante:** Listagens (`list*`) filtram `removedAt: null` por padrão (ou `{ not: null }` quando `archivedOnly: true`); buscas por ID (`findByIdAndContextId`, `find*ProfileById`, `find*ById`) nunca filtram `removedAt` e sempre expõem `isArchived: boolean`.
- **Gatilho (WHEN):** Ao implementar consultas de listagem ou busca por ID em módulos com soft delete (`removedAt`).
- **Ação obrigatória (THEN):** Retornar o registro arquivado nas buscas por ID expondo `isArchived`, deixando a decisão de bloquear edição ou permitir visualização/restauração para o use case.
- **Antipadrão (NEVER):** Filtrar `removedAt: null` silenciosamente em métodos `find*ById` ou `findByIdAndContextId`, mascarando registros arquivados como "não encontrados", ou omitir `isArchived` no retorno.
- **Por quê:** Garante que telas de itens arquivados e fluxos de `archive`/`restore` distingam "não existe" de "está arquivado" no use case, sem filtros silenciosos na query.
- **Legado que viola:** `wallets` (`findWalletById` e `findCardById` filtram `removedAt: null` e não expõem `isArchived`); `categories` (`findCategoryById` filtra `removedAt: null` e não expõe `isArchived`); `cards` (`findCardById` não expõe `isArchived`).
- **Verificação:** Teste de integração (`*.queries.spec.ts` buscando registro arquivado por ID) + revisão.
- **Status:** confirmada
- **Origem:** Auditoria completa dos módulos (B13)

### [DIR-ARQ-011] Escopo de tenant em SQL cru (`$queryRaw` / `$executeRaw`)

- **Escopo:** `modules/*/infra/repositories/`
- **Invariante:** SQL cru (`$queryRaw` / `$executeRaw`) só existe em `infra/repositories/`, nunca confia apenas em escopo prévio do chamador, e exige `contextId` como parâmetro obrigatório filtrado no `WHERE` (diretamente ou via `INNER JOIN "Balance" b ON ... AND b."contextId" = ${contextId}`). Pode ser método público ou privado desde que cumpra essa regra.
- **Por quê:** O SQL cru contorna os filtros do Prisma Client e das chaves compostas, então não pode depender de quem chama.
- **Gatilho (WHEN):** Ao escrever ou revisar qualquer consulta com `$queryRaw` ou `$executeRaw`.
- **Ação obrigatória (THEN):** Receber `contextId` como parâmetro obrigatório na assinatura (e na interface em `application/interfaces`, quando público) e filtrar por `contextId` no `WHERE` com interpolação parametrizada (`Prisma.sql` / template tag), unindo com `"Balance"` quando a tabela não possuir a coluna.
- **Antipadrão (NEVER):** Executar `$queryRaw` / `$executeRaw` sem `contextId` obrigatório no `WHERE`, concatenar SQL por string ou utilizá-lo fora de `infra/repositories/`.
- **Verificação:** Grep / ESLint (sinalizando `$queryRaw` / `$executeRaw` e restringindo a `infra/repositories/`) + teste de isolamento cross-contexto + revisão obrigatória de segurança.
- **Legado que viola:** Nenhum conhecido em código de produção (corrigidos `cycles` — `findCycleRulesInWindow` e `aggregateCycles`, `installments` — `listParcelsStatus` e `recurrences` — `findOverdueBalanceIds`; pendente apenas teste dedicado de isolamento cross-contexto em `recurrence-prisma.queries.spec.ts`).
- **Status:** confirmada
- **Origem:** Auditoria `wallets` vs `recurrences` (X06)

### [DIR-ARQ-012] Isolamento de `infra/mock`

- **Escopo:** `app/`, `modules/*/ui/`, `modules/*/application/`, `modules/*/infra/` (exceto `infra/mock/`, `*.spec.ts` e `*.stories.tsx`)
- **Invariante:** Nenhum código de produção importa valores, helpers ou tipos (`import type`) de `infra/mock/`; tipos de produção vivem em `models/` e helpers de UI ou domínio vivem em `ui/` ou `application/`.
- **Gatilho (WHEN):** Ao criar ou revisar imports em rotas, actions, views, componentes, use cases ou mappers.
- **Ação obrigatória (THEN):** Importar tipos de produção exclusivamente de `models/` e helpers de produção de `ui/` ou `application/`, mantendo `infra/mock/` restrito a testes, stories ou prototipação isolada.
- **Antipadrão (NEVER):** Importar constantes, funções ou `import type` de `infra/mock/` em arquivos de produção.
- **Por quê:** Impede vazamento de dados fictícios e acoplamento acidental de rotas e componentes de produção a artefatos de prototipação.
- **Legado que viola:** `recurrences` (rotas `@modal`, `shared.ts` e 12 arquivos de `ui/` com `import type`); `installments` (3 rotas `@modal` e `shared.ts`); `operations` (`app/(private)/@modal/(.)operations/new/page.tsx` e `playground-view.tsx`); `movements` (`statement-playground-view.tsx`).
- **Verificação:** ESLint (`no-restricted-imports` bloqueando `**/infra/mock/**` fora de `*.spec.ts`, `*.stories.tsx` e da própria pasta `infra/mock/`).
- **Status:** confirmada
- **Origem:** Auditoria completa dos módulos (X07)
