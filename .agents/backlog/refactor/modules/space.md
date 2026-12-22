# Migração: `space`

- **Status:** em validação (falta a conferência manual da troca de espaço)
- **Ordem:** 10
- **Depende de:** fase 0 (acesso ao espaço em `domain/space`)

## Destino previsto

- O acesso ao espaço vai para `domain/space` na fase 0 (`models/`, `core/space-access.ts`, queries com `findSpaceAccess`, `instances.ts`), porque todo use case depende dele; não há feature para isso (`DEC-014`). O restante do módulo (contextos do usuário, troca de contexto) migra pela pipeline normal.

## Pipeline

- [x] **1. Casos de seed.** Mapa aprovado em 22/12/2026, com as propostas das dúvidas 1 a 6 (o usuário mandou executar 2 a 8). Módulo de seed cobrindo os estados que as telas precisam mostrar (vazio, arquivado, casos de borda) e fixtures no perfil `test` para os specs de queries (`DIR-SEED-004`, `DIR-TEST-003`). Mapear aqui também o destino de cada arquivo.
- [x] **2. Rede de segurança.** Specs `node:test` dos 3 use cases, integração em `tests/integration/space-repository.integration.spec.ts` (muda para `domain/space/infra/repositories/` na etapa 3), seed `space-fixtures` (`test` e `dev`); `findDefaultByParty` agora ordena por `createdAt asc`. Specs de caracterização dos use cases de escrita e das queries na forma atual. As asserções sobrevivem à migração; só o `setup()` muda.
- [x] **3. Domain.** `SpacePrismaQueries` (padrão do login e lista), `SpacePrismaRepository` (`createWithOwner`, `bindSpaceRepository(tx)` no signup), modelo `UserContextOption` e tema de papel em `domain/space`; `auth` passou a importar do domain. `models/`, `core/` (só o que é puro), repositórios e queries com class fields e cliente injetável, `instances.ts`; remover interfaces 1:1 e mappers triviais (`DIR-CORE-*`, `DIR-INFRA-*`, `DIR-ARQ-019`).
- [x] **4. Aplicação.** `switch-space` e `list-user-spaces` com `make*`, factories e specs Vitest (porte das asserções da etapa 2). Use cases em `make*` com `runWithSpaceAccess` e, quando houver, `runInTransaction`; uma `factory.ts` por feature (`DIR-APP-*`); specs em Vitest (`DIR-TEST-*`).
- [x] **5. Transporte.** `switchSpaceAction`: sessão → `safeParse` → factory → `createSession` → `revalidatePath("/", "layout")`. Actions e Server Pages chamando só a factory da feature (`DIR-TRP-*`, `DIR-FE-002`, `DIR-FE-003`, `DIR-FE-009`).
- [x] **6. UI.** Sem tela. Só a sidebar (em `modules/auth`) trocou os imports; `@modal`/`default.tsx` não foram tocados (sem consulta à doc do Next). Views, blocks, components, hooks e `commands/` no lugar novo; desktop/mobile com hook base + delta; modais de outras features por rota (`DIR-FE-025` a `031`).
- [x] **7. Fechamento.** Apagar a pasta em `modules/`, remover as entradas do módulo das allowlists, transformar em erro as regras de fronteira para ele e marcar todos os itens de "Dívida legada" abaixo.
- [ ] **8. Validação.** Falta só a conferência manual (ver "Execução"). `typecheck`, `lint`, `check:rules`, testes, `check:db`, `check:seed` e telas conferidas à mão em desktop e mobile com os dados do seed. Atualizar `tracker.md`.

## Dívida legada a fechar

Itens que estavam em `legacy-backend.md` e `legacy-frontend.md`. A migração deixa o módulo conforme, então cada item é fechado em alguma etapa da pipeline. Ao fechar, remova também a entrada correspondente de `scripts/check-rules/allowlist.json`, se houver.

### DIR-ARQ-006 — Retorno explícito em use cases

- [x] `get-acess` (apagado; `findSpaceAccess` + `runWithSpaceAccess`)

### DIR-ARQ-008 — Cobertura mínima de specs co-localizados (escopo enxuto)

- [x] faltam specs co-localizados (use cases de escrita, serviços puros, mappers com lógica) — `switch-context` ganhou spec na etapa 2; o spec migra para Vitest na etapa 4

## Mapa de destino

Etapa 1, levantado em 22/12/2026. **Aguarda aprovação e resposta às dúvidas (seção 11) antes de qualquer `git mv`.**

Achados que moldam o mapa:
- `space` não tem rota nem tela em `app/`. A única UI é o `user-sidebar` (`modules/auth/ui`), que consome `switchContextAction` e `getRoleLabel`.
- `SpacePolicy` e `GetSpaceAccessUseCase` duplicam o `resolveSpaceAccess` que já está em `domain/space/core`. Só `modules/operations` ainda os usa.
- `IPlanningAccessProvider` não tem nenhum uso.
- O ciclo `space` ↔ `auth` se resolve: a volta é só o tipo `SessionPayload` (em interfaces que serão apagadas) e o `SessionHandler` da action (troca por `getSession`/`createSession` de `lib/server/session`).
- `lib/server/run-safely.ts` já existe (veio com `storage`): nenhuma primitiva nova.

### 1. Árvore ATUAL

```
modules/space/
├── models/
│   ├── context-member.schema.ts              # Role/Status/ContextMember (duplica domain/space/models)
│   └── context.schema.ts                     # FinancialContext (sem uso), UserContextOption
├── application/
│   ├── interfaces/
│   │   ├── context-member-repository.interface.ts    # 1:1
│   │   ├── financial-context-repository.interface.ts # 1:1 + CreateContextWithOwnerDTO
│   │   ├── space-access-provider.interface.ts        # usada por operations (congelado)
│   │   └── planning-access-provider.interface.ts     # sem uso
│   ├── policies/
│   │   └── space.policy.ts (+spec)                   # duplica resolveSpaceAccess
│   └── use-cases/                                    # classes com try/catch local
│       ├── get-acess.use-case.ts                     # DIR-ARQ-006 (retorno implícito)
│       ├── get-user-contexts.use-case.ts
│       └── switch-context.use-case.ts                # sem spec (DIR-ARQ-008)
├── infra/
│   ├── factories/space.factory.ts                    # classe estática SpaceFactory
│   └── repositories/
│       ├── context-members-prisma.repository.ts
│       └── financial-context-prisma.repository.ts    # leitura + escrita misturadas
└── ui/
    ├── index.ts                                      # fachada
    ├── actions/switch-context.action.ts              # SessionHandler legado
    └── themes/{index.ts, role.theme.ts}              # getRoleLabel

app/: nenhuma rota de space
```

### 2. Árvore NOVA

```
domain/space/
├── models/
│   ├── context-member.schema.ts                 # já existe
│   ├── space-access.schema.ts                   # já existe
│   └── user-context-option.schema.ts            # UserContextOption (Zod)
├── core/
│   └── space-access.ts (+spec)                  # já existe
├── infra/
│   ├── instances.ts                             # contextMemberQueries, spaceQueries, bindSpaceRepository(client)
│   └── repositories/
│       ├── context-member-prisma.queries.ts     # já existe
│       ├── space-prisma.queries.ts (+spec)      # findDefaultByParty, findActiveByParty (integração, perfil test)
│       └── space-prisma.repository.ts           # createWithOwner (roda na transação do signup)
└── ui/
    └── themes/role.theme.ts                     # getRoleLabel (DIR-FE-016)

features/switch-space/                           # operação só de confirmação (DEC-015), sem UI própria
├── factory.ts                                   # switchSpace
├── use-cases/switch-space.use-case.ts (+spec)   # makeSwitchSpace(deps)
├── actions/switch-space.action.ts               # sessão → safeParse → factory → createSession → revalidate layout
└── schemas/switch-space.schema.ts

features/list-user-spaces/                       # capacidade (DIR-APP-006), sem UI e sem action (Dúvida 2)
├── factory.ts                                   # listUserSpaces
└── use-cases/list-user-spaces.use-case.ts (+spec)

prisma/seed/
├── modules/space-fixtures.ts                    # perfis test + dev
└── presets/space-fixtures.preset.ts             # chaves estáveis (reaproveita factories/context.factory.ts)
```

### 3. Comparação lado a lado, arquivo por arquivo

| Atual | Destino | Observação |
| --- | --- | --- |
| `models/context-member.schema.ts` | **apagar** | já existe em `domain/space/models` |
| `models/context.schema.ts` | `domain/space/models/user-context-option.schema.ts` | só `UserContextOption`; `FinancialContext` não tem uso |
| `interfaces/context-member-repository.interface.ts` | **apagar** | 1:1 (`DIR-ARQ-019`); coberto por `contextMemberQueries` |
| `interfaces/financial-context-repository.interface.ts` | **apagar** | 1:1; o DTO vira tipo em `models/` ou nas `Deps` |
| `interfaces/space-access-provider.interface.ts` | `modules/operations/application/interfaces/` (Dúvida 1) | contrato de `operations`, congelado |
| `interfaces/planning-access-provider.interface.ts` | **apagar** | sem uso |
| `policies/space.policy.ts` (+spec) | **apagar** | `resolveSpaceAccess` já cobre; spec em `core/space-access.spec.ts` |
| `use-cases/get-acess.use-case.ts` | **apagar** | `findSpaceAccess` + `runWithSpaceAccess` (`DEC-014`) |
| `use-cases/get-user-contexts.use-case.ts` | `features/list-user-spaces/use-cases/` | `makeListUserSpaces(deps)` |
| `use-cases/switch-context.use-case.ts` | `features/switch-space/use-cases/` | `makeSwitchSpace(deps)` com `runSafely`; spec Vitest |
| `infra/factories/space.factory.ts` | **apagar** | vira 2 `factory.ts` (`DIR-APP-005`) |
| `infra/repositories/context-members-prisma.repository.ts` | **apagar** | `contextMemberQueries` já existe |
| `infra/repositories/financial-context-prisma.repository.ts` | `domain/space/infra/repositories/space-prisma.{queries,repository}.ts` | separa leitura e escrita; class fields + `DbClient` |
| `ui/actions/switch-context.action.ts` | `features/switch-space/actions/switch-space.action.ts` | `getSession`/`createSession` de `lib/server/session` |
| `ui/themes/role.theme.ts` | `domain/space/ui/themes/role.theme.ts` | usa `ContextMemberRole` do domain |
| `ui/index.ts`, `ui/themes/index.ts` | **apagar** | fachada do legado |

### 4. Features

| Feature | Classe | Por quê |
| --- | --- | --- |
| `switch-space` | operação só de confirmação (`DEC-015`) | action pública chamada pelo seletor da sidebar |
| `list-user-spaces` | capacidade (`DIR-APP-006`) | leitura com regra (partyId válido) usada por `auth` |

Nenhuma feature tem tela ou formulário: **não há árvore de UI** para aprovar, nem peças promovidas, nem pares a comparar. `domain/space/ui` só tem o tema de papel.

### 5. Regras puras para `core/`

Nada novo: `resolveSpaceAccess` já está lá. A validação de ids positivos fica nos schemas Zod, não em `core/`.

### 6. Arestas com outros módulos

**O que space usa:** `modules/auth` só em tipo (`SessionPayload`) e no `SessionHandler`; ambos somem. **Nenhuma aresta na allowlist.**

**Quem usa space (trocam de import):**
- `modules/auth` (não congelado): `user-sidebar` (`getRoleLabel` → `domain/space/ui/themes`; `switchContextAction` → `features/switch-space/actions`); `auth.factory.ts`, `prisma-signup.uow.ts`, `login.use-case.ts`, `signup-uow.interface.ts`, `user-context.schema.ts`, `get-user-context.use-case(.spec).ts` (repositório de contexto, `UserContextOption`, `GetUserContextsUseCase`).
- `modules/operations` (**congelado**, só ajuste mecânico): 6 arquivos importam `ISpaceAccessProvider` e `operation-options.factory.ts` instancia `GetSpaceAccessUseCase` + `PrismaContextMembersRepository` (Dúvida 1).

### 7. Dados de outro domínio (`DIR-ARQ-024`)

Nenhum.

### 8. Casos de seed

`shared-spaces` cobre papéis e status, mas só em `dev`/`demo`. Novo módulo `space-fixtures`, em `test` e `dev` (a integração usa o banco do dev, como `storage-fixtures`):
- um espaço com um membro por situação: OWNER, ADMIN, MEMBER e DEPENDENT ativos; MEMBER `PENDING`; MEMBER `REMOVED`;
- uma pessoa em 3 espaços (dono do próprio, ADMIN num, MEMBER noutro, mais um `REMOVED` que não pode listar), para provar o filtro `ACTIVE` e a ordem `role asc, createdAt asc`;
- uma pessoa sem vínculo com o espaço consultado;
- um dono com dois espaços como OWNER (para `findDefaultByParty`, Dúvida 3).

Specs de integração (`DIR-TEST-003`, sem `if (!found) return`): `findSpaceAccess` por papel e situação; `findActiveByParty` (filtro, ordem, `isDefault`); `findDefaultByParty`; `createWithOwner` cria contexto e membro OWNER ACTIVE.

### 9. Dívida legada: em qual etapa fecha

| Item | Etapa |
| --- | --- |
| `DIR-ARQ-006`: `get-acess` (retorno implícito) | 4 (use case apagado; `runWithSpaceAccess` no lugar) |
| `DIR-ARQ-008`: faltam specs (`switch-context`) | 2 (caracterização), 4 (Vitest) |

Etapa 7: saem da allowlist `DIR-ARQ-006/use-case-implicit-return` (`get-acess`) e `DIR-ARQ-008/write-use-case-without-spec` (`switch-context`); `space` sai de "Legado que viola" de `DIR-ARQ-006` e `DIR-ARQ-008` em `.agents/rules/legacy/modules.md`.

### 10. Preparação para `operations`

- Ajuste mecânico em `modules/operations`: só o caminho do tipo `ISpaceAccessProvider` (6 arquivos) e a ligação em `operation-options.factory.ts`, com o contrato `execute(session) → Result<{canViewBalances, canManageBalances}>` mantido. Será registrado em `modules/operations.md`.
- A escrita (`createWithOwner`) roda dentro da transação do signup (`auth`): expõe `bindSpaceRepository(tx)`.
- Peças de UI de escolha ou formulário: nenhuma. Regras puras que uma operação precisa: `resolveSpaceAccess`, já em `core`.
- Inbox de `operations`: nenhum item.

### 11. Dúvidas (cada uma com proposta)

1. **Contrato `ISpaceAccessProvider` de `operations`.** Proposta: mover a interface para `modules/operations/application/interfaces/` (mesmo conteúdo) e, na factory, usar um adaptador sobre `contextMemberQueries.findSpaceAccess` que devolve `success(access)` ou `failure("Sem permissão para acessar este contexto!")`, preservando a mensagem atual. Os use cases mudam só o import.
2. **`list-user-spaces`: feature ou leitura direta.** Proposta: feature de capacidade, para `auth.factory` importar só uma factory. Alternativa: `auth` chamar `spaceQueries.findActiveByParty` direto e apagar o use case trivial.
3. **Bug provável: `findDefaultByParty` sem `orderBy`.** Quem tem 2 espaços como OWNER recebe um qualquer no login. Proposta: `orderBy createdAt asc`, com spec que prova. Muda o comportamento só nesse caso. Pode ser adiado se preferir.
4. **Nome do tipo de lista.** Proposta: manter `UserContextOption` (evita renomear em `auth`); o vocabulário "espaço" (`DIR-ARQ-015`) fica para a migração de `auth`.
5. **Nome da feature de troca.** Proposta: `switch-space` (action `switchSpaceAction`). Alternativa: manter `switch-context`.
6. **`FinancialContextSchema`** não tem uso: proposta apagar.
7. **Para `auth` (fora desta migração):** `login` usa `defaultContext?.contextId ?? partyId`, que assume contexto com o mesmo id da pessoa. Registrar em `modules/auth.md`.

## Execução (22/12/2026)

### Desvios do mapa aprovado

- Dúvidas 1 a 6 seguiram as propostas (o usuário mandou executar 2 a 8). A dúvida 7 (`contextId ?? partyId` no login) segue em aberto, para `modules/auth.md`.
- `makeSwitchSpace` não loga a negação: `DIR-APP-003/manual-access-boilerplate` proíbe `console.warn` em use case, e `runWithSpaceAccess` não serve (checa o espaço da sessão, não o de destino). Perdeu-se o `console.warn` que o legado emitia.
- A checagem de ids positivos saiu do use case e ficou no `SwitchSpaceSchema` da action (`partyId` vem da sessão). `makeListUserSpaces` mantém a checagem do `partyId`.
- Mensagem de erro inesperado de `listUserSpaces` passou de "Ocorreu um erro ao carregar os contextos do usuário." para a genérica de `runSafely`.
- A negação do adaptador de acesso em `operations` agora é uma `failure` também para vínculo `PENDING`/`REMOVED` (antes: `success` com tudo `false`, que o use case de `operations` negava com a própria mensagem). Só muda o texto da negação nesse caso.
- `findDefaultByParty` ordena por `createdAt asc`. O spec passa com e sem o `orderBy` (o Postgres devolve a ordem de inserção em tabela pequena), então ele documenta o comportamento, mas não falha sem a correção.
- O seed `space-fixtures` roda em `test` e `dev`.

### Ajuste mecânico em `modules/operations` (congelado)

- `ISpaceAccessProvider` foi movida (`git mv`) para `modules/operations/application/interfaces/`; 7 arquivos trocaram o caminho do import.
- `operation-options.factory.ts` monta o provider com um adaptador sobre `contextMemberQueries.findSpaceAccess`, mesma mensagem de negação. Contrato `execute(session)` mantido.

### Dívida e allowlist

Saíram `DIR-ARQ-006/use-case-implicit-return` (`get-acess`) e `DIR-ARQ-008/write-use-case-without-spec` (`switch-context`). `space` saiu de "Legado que viola" de `DIR-ARQ-006` e `DIR-ARQ-008`. Nenhuma aresta nova na allowlist.

### Validação

- `typecheck`, `check:rules`, `npm test` (216 `node:test` + 582 Vitest), `test:integration` (159), `build`, `db:seed:reset`, `check:seed` e `check:db` passam. `lint` fica em 130 problemas, igual ao baseline (nenhum arquivo tocado com erro novo).
- **Falta:** conferir à mão, no navegador, a troca de espaço pela sidebar (desktop e mobile) com os dados do seed (`ana` e os espaços compartilhados de `shared-spaces`).

### Árvore final

Igual à árvore NOVA do mapa, sem `view/`, blocks nem components: `domain/space/{models,core,infra,ui/themes}`, `features/switch-space/{factory,use-cases,actions,schemas}` e `features/list-user-spaces/{factory,use-cases}`. Desvio: `domain/space/models/space.schema.ts` (`CreateSpaceWithOwner`) foi adicionado.
