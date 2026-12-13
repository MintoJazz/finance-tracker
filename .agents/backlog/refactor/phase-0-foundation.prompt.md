# Prompt: itens bloqueantes da fase 0

> Copie o conteúdo abaixo para o agente de código. Executa os itens marcados **(bloqueia o piloto)** em `phase-0.md`. Não migra nenhum módulo.

## Contexto
O projeto está migrando de `modules/` para `domain/` + `features/` (plano em `.agents/backlog/refactor/plan.md`). As regras do destino já estão escritas em `.agents/rules/` (índice em `README.md`). Antes de migrar o primeiro módulo (`wallets`), a fundação precisa existir: primitivas compartilhadas, capacidades transversais (sessão e acesso ao espaço), Vitest e as checagens de fronteira.

Leia antes de começar: `.agents/rules/README.md`, `architecture.md` (`DIR-ARQ-017` a `023`), `backend/application.md`, `backend/core.md`, `backend/infra.md`, `backend/transport.md`, `testing.md`, `.agents/backlog/decisions.md` (`DEC-002` a `DEC-013`) e `.agents/rules/verification.md`.

## Fora do escopo
- Migrar qualquer módulo ou mudar o comportamento de `modules/**` (exceto a correção do `BUG-004`). O legado continua usando seus próprios providers e `node:test`.
- Corrigir o lint pré-existente (102 erros e 41 avisos); só não piorar.
- Atualizar os workflows e os documentos do Project no claude.ai.

## Tarefas, em commits separados

### 0. Limpeza
`git rm .agents/rules/{db,domain,frontend,seeding,ux}.md .agents/backlog/{legacy-backend,legacy-frontend,tooling}.md` e confirme `npm run check:rules` verde.

### 1. Primitivas (`DIR-ARQ-021`)
- `types/transaction.types.ts`: `export type RunInTransaction<TTx> = <T>(work: (tx: TTx) => Promise<T>) => Promise<T>;` sem nenhum import (`DIR-APP-004`).
- `lib/domain-error.ts`: classe `DomainError` base (`DIR-CORE-004`). Se já existir um `DomainError` equivalente no legado, mantenha o do legado intacto.
- Mova `lib/prisma.ts` e `lib/prisma-client.ts` para `lib/server/` e atualize **todos** os imports (incluindo `prisma/seed/`, `prisma/invariants/`, `scripts/` e `modules/`). Sem `server-only` nesses arquivos (`DIR-ARQ-022`).
- `lib/server/db-client.ts`: tipo `DbClient` (cliente Prisma ou cliente de transação) para os repositórios novos receberem no construtor (`DIR-INFRA-002`).
- `lib/server/run-in-transaction.ts`: `makeRunInTransaction<TTx>(bind: (client) => TTx): RunInTransaction<TTx>`, único lugar com o tipo de transação do Prisma.
- `lib/server/run-with-space-access.ts`: helper da `DIR-APP-003`. Recebe a sessão, `{ useCase, permission, deniedMessage }`, a função `findSpaceAccess(contextId, partyId)` e o corpo; checa acesso e permissão; registra acesso negado com `console.warn("[UseCase] ... partyId=…, contextId=…")`; converte `DomainError` em `failure(err.message)`; captura erro inesperado com `console.error` e `failure("Ocorreu um erro interno. Tente novamente mais tarde.")`; retorno `Promise<Result<T>>`. Mantenha os mesmos nomes de permissão do legado (`canViewBalances`, `canManageBalances`). Tipe `findSpaceAccess` e as permissões de forma estrutural no helper (ex.: genérico sobre a chave de permissão), sem importar `domain/` nem `modules/`; o tipo de sessão fica em `types/`.

### 2. Sessão
Leve a leitura de sessão usada por actions e pages para `lib/server/session.ts`, com a implementação real (não um repasse para `modules/auth`). Faça o `SessionHandler` legado delegar para ela, para não haver duas implementações. Não mude o formato da sessão.

### 3. Acesso ao espaço como leitura do domínio `space` (`DEC-014`)
O acesso **não** é uma feature nem um use case: é uma leitura do domínio mais uma regra pura. Hoje ele está em `modules/space/application/use-cases/get-acess.use-case.ts` (busca do membro) e `application/policies/space.policy.ts` (papel → permissões); leia os dois e `modules/space/application/interfaces/planning-access-provider.interface.ts`.
- `domain/space/models/`: membro, papel, situação e o schema das permissões (`canViewBalances`, `canManageBalances`; inclua as de planejamento se o provider de planejamento usar o mesmo critério).
- `domain/space/core/space-access.ts`: função pura `resolveSpaceAccess(member)` que devolve as permissões, ou `null` se o membro não estiver `ACTIVE` (`DIR-DOM-006`), com spec em Vitest (`DIR-CORE-003`, `DIR-TEST-001`).
- `domain/space/infra/`: queries de membro com class fields e cliente injetável (`DIR-INFRA-002`), com `findSpaceAccess(contextId, partyId)` usando `resolveSpaceAccess`; e `infra/instances.ts` (`DIR-INFRA-003`).
- Não crie `features/space-access`. Os use cases recebem `findSpaceAccess` pelas `Deps`, injetado pela factory de cada feature.
- **BUG-004 no legado:** `PrismaContextMembersRepository.findByContextAndParty` não filtra a situação, e `SpacePolicy` só olha o papel; um convidado pendente ou membro removido com papel de dono, administrador ou membro recebe acesso. Corrija no legado também (exigir `status = "ACTIVE"` na busca ou na policy), com spec, e marque `BUG-004` como resolvido em `.agents/backlog/bugs.md`. É a única mudança de comportamento permitida no legado.

### 4. Vitest (`DEC-007`, `DIR-TEST-*`)
- Instale `vitest` e configure `vitest.config.ts` com o alias `@` → raiz, incluindo `domain/**`, `features/**`, `lib/server/**` e `types/**` (`*.spec.ts`), excluindo `*.integration.spec.ts`.
- Configuração separada para integração (`*.integration.spec.ts` e `*.queries.spec.ts` em `domain/**`), com `--passWithNoTests` por enquanto.
- Scripts: `test:legacy` (o `tsx --test` atual, sem pegar `lib/server/**`), `test:unit` (`vitest run`), `test:integration`, e `test` rodando `test:legacy` e `test:unit`.
- Specs em Vitest para `makeRunInTransaction` (com fake), `runWithSpaceAccess` (sem acesso, sem permissão, `DomainError`, erro inesperado, sucesso) e `resolveSpaceAccess` (cada papel e cada situação) (`DIR-TEST-001`, fakes inline, sem Prisma).

### 5. Checagens de fronteira em `check:rules`
- Inclua `domain` e `features` em `SOURCE_ROOTS`, tolerando pasta ausente.
- Implemente, no mesmo padrão das checagens existentes em `scripts/check-rules/checks.ts` (com catraca e specs em `checks.spec.ts`):
  - `DIR-ARQ-018`: `domain/**` importando `features/**`; arquivo de `features/**` que não seja `factory.ts` importando `@/domain/*/infra/**`; `domain/A` importando de `domain/B` algo que não seja `import type` de `models/`.
  - `DIR-APP-001` e `DIR-APP-004`: `features/*/use-cases/**` importando `@/domain/*/infra/**` (inclusive `import type`), `@prisma/*` ou `prisma/generated`.
  - `DIR-APP-005` e `DIR-ARQ-022`: `features/*/factory.ts` sem `import "server-only"` na primeira linha; `domain/*/ui/**` importando `infra/`, `features/*/use-cases`, `features/*/factory` ou `lib/server/`.
  - `DIR-INFRA-003`: `new \w+(Repository|Queries)\(` em `domain/**` ou `features/**` fora de `domain/*/infra/instances.ts`.
  - `DIR-TRP-001`: `features/*/actions/**` e `app/**/{page,layout}.tsx` importando `use-cases/`, `@/domain/*/infra/**`, `@/domain/*/core/**` ou a factory de outra feature; page importando `features/*/actions/**`.
  - `DIR-FE-028`: arquivo de `features/<a>/**` importando `@/features/<b>/**`, exceto `features/<a>/factory.ts` importando `features/<b>/factory.ts`.
  - `DIR-ARQ-023`: import de `@/modules/**` em `domain/**` ou `features/**`, com catraca (allowlist que só encolhe).
- Atualize o estado dessas linhas na tabela "Regras novas" de `.agents/rules/verification.md`.

### 6. Backlog
Marque os itens concluídos em `.agents/backlog/refactor/phase-0.md` e registre qualquer desvio no próprio item.

## Critério de pronto
- `npm run typecheck`, `npm run check:rules`, `npm test` (legado e Vitest) e `npm run build` passando; `npm run lint` sem erro novo.
- `npm run db:seed:reset` e `npm run check:db` continuam passando depois da mudança de caminho do Prisma.
- Nenhum arquivo novo em `modules/`; nenhum import de `modules/` em `domain/`, `features/`, `lib/server/` ou `types/`.
- Resumo final: arquivos criados, decisões tomadas onde o prompt deixou margem, e o que ficou de fora.
