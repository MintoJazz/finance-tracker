# Fase 0: fundação

Trabalho horizontal, feito uma vez, antes do piloto (`wallets`). Só entra aqui o que todos os módulos vão precisar.

Itens marcados **(bloqueia o piloto)** precisam estar prontos antes de começar `wallets`; os demais podem correr em paralelo com a fase 1. Prompt para executar os bloqueantes: `phase-0-foundation.prompt.md`.

## 1. Regras e decisões

- [x] Fechar as decisões da estrutura nova (`../decisions.md`, `DEC-002` a `DEC-013`).
- [x] Reorganizar `.agents/rules/` em pastas (`business/`, `database/`, `backend/`, `frontend/`, `legacy/`), com índice em `README.md`.
- [x] Escrever as regras novas: `DIR-ARQ-017` a `023`, `DIR-CORE-*`, `DIR-APP-*`, `DIR-INFRA-*`, `DIR-TRP-*`, `DIR-FE-025` a `031`, `DIR-TEST-*`.
- [x] Fazer `check:rules` ler `.agents/rules/` recursivamente (`scripts/check-rules/index.ts`).
- [x] Atualizar `AGENTS.md`.
- [x] Remover os arquivos substituídos: `git rm .agents/rules/{db,domain,frontend,seeding,ux}.md .agents/backlog/{legacy-backend,legacy-frontend,tooling}.md`. Enquanto existirem, cada regra aparece duas vezes.
- [x] Atualizar os workflows `.agents/workflows/define-screen-contract.md` e `connect-mock-to-backend.md` para a estrutura nova. _Feito em 22/12/2026 (`closing.md`)._
- [x] Sincronizar os documentos do Project no claude.ai ("Diretrizes - Frontend", "Diretrizes - Arquitetura", "Diretrizes - Banco de Dados") com a nova organização, ou substituí-los por um ponteiro para o repositório. _As diretrizes foram removidas do Project no claude.ai; as regras vivem só no repositório (22/12/2026)._

## 2. Bugs

- [ ] **BUG-003 (parado antes de aplicar, 22/12/2026: a migração reestrutura `Friendship`, ver `../bugs.md`):** `FriendshipEdge` declarado no schema sem migração (`../bugs.md`). Ao resolver, reativar as checagens `DIR-DB-033` e `DIR-DB-036` em `prisma/invariants/`.
- [x] **BUG-004:** acesso ao espaço não confere a situação do membro (`../bugs.md`). Corrigido na regra nova de `domain/space/core` e no legado.
- [x] **Divergência de saldo no perfil da carteira**: já não existia no código quando o piloto começou (as duas views liam `profile.amount`); na migração, o saldo passou a ser desenhado por um block único, `features/wallet-profile/blocks/wallet-profile-card.tsx`.

## 3. Primitivas compartilhadas (`DIR-ARQ-021`)

- [x] `types/transaction.types.ts`: `RunInTransaction<TTx>`, sem nenhum import (`DIR-APP-004`).
- [x] `lib/server/run-in-transaction.ts`: `makeRunInTransaction(bind)`, único lugar com o tipo de transação do Prisma.
- [x] `lib/server/run-with-space-access.ts`: helper com checagem de acesso e permissão, `console.warn` com `partyId`/`contextId`, conversão de `DomainError` e captura de erro inesperado com mensagem genérica (`DIR-APP-003`).
- [x] `lib/domain-error.ts`: `DomainError` base (`DIR-CORE-004`).
- [x] Separar `lib/` entre puro (`lib/`) e servidor (`lib/server/`): mover `prisma.ts` e `prisma-client.ts` para `lib/server/` (sem `server-only`, `DIR-ARQ-022`) e ajustar imports, incluindo seed e `prisma/invariants/`.
- [x] Repositórios aceitando cliente no construtor: definir o tipo `DbClient` em `lib/server/` (`DIR-INFRA-002`). _`lib/server/db-client.ts`; `PrismaClientLike` virou apelido para o legado._

## 4. Capacidades transversais

- [x] **Sessão:** leitura de sessão para actions e pages em `lib/server/` (hoje `SessionHandler` em `modules/auth/infra/handlers/`). _`lib/server/session.ts` e `jwt.ts`; `SessionHandler` delega._
- [x] **Acesso ao espaço:** `domain/space/models` (membro, papel, permissões), `domain/space/core` (regra pura: papel e situação → permissões) e `domain/space/infra` (queries de membro com `findSpaceAccess`, `instances.ts`). Sem feature: cada factory injeta `findSpaceAccess` nos use cases, que o repassam ao `runWithSpaceAccess` (`DEC-014`). _Sem permissões de planejamento: `IPlanningAccessProvider` não tem implementação._

## 5. Ferramentas

- [x] `tsconfig`: o alias `@/*` → `./*` já resolve `@/domain/*` e `@/features/*`; nada a fazer.
- [x] `check:rules`: incluir `domain` e `features` em `SOURCE_ROOTS` (tolerando pasta ausente) e portar para `features/**` e `domain/**` as checagens das regras substituídas (ver tabela em `.agents/rules/verification.md`, "Regras novas").
- [x] Regras de fronteira: `no-restricted-imports` ou `eslint-plugin-boundaries` para `DIR-ARQ-018`, `DIR-ARQ-020`, `DIR-ARQ-022`, `DIR-APP-001`, `DIR-TRP-001`, `DIR-FE-027`, `DIR-FE-028`, como erro nos caminhos novos. _Desvio: implementadas no `check:rules`, não no ESLint (ver "Feedback no editor")._
- [x] Catraca de arestas de código novo para `modules/**` (`DIR-ARQ-023`), integrada à allowlist de `check:rules`.
- [x] Vitest: configuração com os aliases do `tsconfig`; `npm test` rodando Vitest para `domain/` e `features/` e `tsx --test` para os specs legados até cada módulo migrar; script `test:integration` separado (`DIR-TEST-003`). _Vitest 4 (o 5 exige `@types/node` 22+)._
- [x] Grafo de imports entre módulos (script simples ou `madge`) para definir a ordem dos módulos 4 a 11 em `plan.md`. _Tabela e ordem aprovada em `plan.md`._
- [x] Lint pré-existente: `npm run lint` tinha 102 erros e 41 avisos, o que fazia `npm run verify` falhar. _22/12/2026: 97 erros e 27 avisos na entrada; 4 avisos triviais corrigidos e o resto em catraca (`eslint-suppressions.json`, 120 ocorrências, 43 em `modules/operations`). Os avisos de `no-unused-vars`, `exhaustive-deps` e `incompatible-library` viraram erro para entrar na supressão. O arquivo só encolhe: `npm run lint:prune` depois de corrigir._
- [ ] CI: não existe workflow (`.github/` ausente). Opcional, mas sem ele a catraca só roda quando alguém executa `npm run verify`.
- [x] `DIR-FE-005`: conferir `node_modules/next/dist/docs/` antes de criar o glob de `default.tsx` ou remover `categories/default.tsx` e os `@modal/{page,[...catchAll]/page}.tsx`. _Verificado no piloto (`modules/wallets.md`) e em `parallel-routes.md`: `default.tsx` é exigido para slot nomeado e para o `children` implícito, então `categories/default.tsx` fica; `[...catchAll]` retornando `null` é o padrão documentado para fechar modal. O glob em `check:rules` não foi criado._

## 6. Seed

- [x] Reestruturar `prisma/seed/` no padrão `DIR-SEED` com paridade de dados (prompt pronto em `seed-restructure.prompt.md`). A partir daí, cada módulo cria seus casos de seed na etapa 1 da pipeline.

## 7. Legado global (fora de qualquer módulo)

- [ ] `DIR-ARQ-002`: `lib/formatters.ts` (`formatDate` aplica `toCivilDate` em qualquer `Date`). Deprecado e em catraca (`DIR-ARQ-002/format-date-deprecated`); remover quando a allowlist zerar.
- [x] `DIR-FE-013`: rótulos de rota com vocabulário de domínio em `components/header/config.ts` ("Carteiras", "Nova carteira", "Trocar cartão" etc.). _22/12/2026: o mapa de rotas passou para `app/(private)/header-routes.ts` e o `HeaderProvider` o recebe por prop; `/cards/archived` e `/wallets/archived` ganharam rota._
- [x] `DIR-FE-005`: `(private)/@modal/{page,[...catchAll]/page}.tsx`. _Necessários (documentação do Next 16, "Closing the modal"); ficam. Referência na regra._

## Pendências contínuas (sem etapa fixa)

- `DIR-DB-043` a `047`: virar consultas em `prisma/invariants/` quando a escrita de cobranças existir em produção.
- Feedback no editor: as checagens de import hoje estão no script; movê-las para o ESLint dá aviso no editor, mas exige outra forma de detectar allowlist obsoleta.
