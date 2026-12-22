# Migração: `auth`

- **Status:** em validação (falta a conferência manual de login, cadastro com avatar e sidebar)
- **Ordem:** 11
- **Depende de:** fase 0 (leitura de sessão em `lib/server/`)

## Destino previsto

- A leitura de sessão usada por actions e pages vai para `lib/server/` na fase 0. Login, cadastro e avatar migram pela pipeline normal.

## Notas vindas da migração de `space`

- `login.use-case.ts` usa `defaultContext?.contextId ?? partyId`: assume que o espaço de fallback tem o mesmo id da pessoa, o que não é garantido. Decidir na etapa 1 de `auth`.
- `auth` já importa de `domain/space` (`spaceQueries`, `bindSpaceRepository`, `UserContextOption`, `getRoleLabel`) e de `features/list-user-spaces` e `features/switch-space`. O tipo `UserContextOption` mantém o nome; avaliar o vocabulário "espaço" (`DIR-ARQ-015`) na migração.

## Pipeline

- [x] **1. Casos de seed.** Mapa aprovado em 22/12/2026 com as propostas das dúvidas 1 a 11 (o usuário mandou executar 2 a 8). Módulo de seed cobrindo os estados que as telas precisam mostrar (vazio, arquivado, casos de borda) e fixtures no perfil `test` para os specs de queries (`DIR-SEED-004`, `DIR-TEST-003`). Mapear aqui também o destino de cada arquivo.
- [x] **2. Rede de segurança.** Specs `node:test` dos 4 use cases, integração em `tests/integration/auth-repository.integration.spec.ts` (muda para `domain/auth/infra/repositories/` na etapa 3), seed `auth-fixtures` (`test` e `dev`); login sem vínculo de dono cai no primeiro espaço ativo ou falha (Dúvida 1); `P2002` lido também pelo índice (Prisma 7 não preenche `meta.target`). Specs de caracterização dos use cases de escrita e das queries na forma atual. As asserções sobrevivem à migração; só o `setup()` muda.
- [x] **3. Domain.** `domain/auth` com models (`Credential`, `CreateParty`, `Profile`), `core/avatar-url`, queries e repositórios separados, `instances.ts`, hasher em função e tradução de `P2002` em `DomainError` na infra; mappers e `findById` apagados; spec de integração em `domain/auth/infra/repositories/`. O legado passa a importar do domain. `birthDate` civil na fronteira do Prisma (legado converte com `toCivilString`). `models/`, `core/` (só o que é puro), repositórios e queries com class fields e cliente injetável, `instances.ts`; remover interfaces 1:1 e mappers triviais (`DIR-CORE-*`, `DIR-INFRA-*`, `DIR-ARQ-019`).
- [x] **4. Aplicação.** `makeLogin`, `makeSignup` (com `runInTransaction`), `makeUpdateAvatar` e `makeGetUserContext` (absorve `get-profile`) com factories e specs Vitest; schemas de `login` e `signup` (campos compartilhados com os passos do wizard, `callbackUrl` interno). Os use cases legados saem na etapa 5, junto com a troca das actions. Use cases em `make*` com `runWithSpaceAccess` e, quando houver, `runInTransaction`; uma `factory.ts` por feature (`DIR-APP-*`); specs em Vitest (`DIR-TEST-*`).
- [x] **5. Transporte.** `loginAction` (sessão gravada na action, navegação no cliente), `signupAction`, `updateAvatarAction` (`safeParse` + `revalidatePath` do layout), `logoutAction`; pages com `safeParse` de `callbackUrl` (signup) e layout privado pela factory de `user-sidebar`; `proxy` em `lib/server/proxy-guard.ts`. Actions e Server Pages chamando só a factory da feature (`DIR-TRP-*`, `DIR-FE-002`, `DIR-FE-003`, `DIR-FE-009`).
- [x] **6. UI.** Sem `@modal` nem `default.tsx` novos (a doc do Next não foi consultada). Árvore final na seção "Execução". Views, blocks, components, hooks e `commands/` no lugar novo; desktop/mobile com hook base + delta; modais de outras features por rota (`DIR-FE-025` a `031`).
- [x] **7. Fechamento.** `modules/auth/` apagado; allowlist sem entradas de `auth`; `auth` fora de "Legado que viola". Apagar a pasta em `modules/`, remover as entradas do módulo das allowlists, transformar em erro as regras de fronteira para ele e marcar todos os itens de "Dívida legada" abaixo.
- [ ] **8. Validação.** Falta só a conferência manual (ver "Execução"). `typecheck`, `lint`, `check:rules`, testes, `check:db`, `check:seed` e telas conferidas à mão em desktop e mobile com os dados do seed. Atualizar `tracker.md`.

## Dívida legada a fechar

Itens que estavam em `legacy-backend.md` e `legacy-frontend.md`. A migração deixa o módulo conforme, então cada item é fechado em alguma etapa da pipeline. Ao fechar, remova também a entrada correspondente de `scripts/check-rules/allowlist.json`, se houver.

### DIR-ARQ-002 — Separação de datas por natureza (instantes vs. datas civis)

- [x] `birthDate` como `Date`

### DIR-ARQ-006 — Retorno explícito em use cases

- [x] `login`

### DIR-ARQ-008 — Cobertura mínima de specs co-localizados (escopo enxuto)

- [x] faltam specs co-localizados (use cases de escrita, serviços puros, mappers com lógica)

### DIR-FE-003 — Validação de params e searchParams com Zod safeParse em Server Pages

- [x] `callbackUrl` sem `safeParse` em `login/page.tsx` e `signup/page.tsx`

### DIR-FE-006 — Estrutura de views com AdaptiveConfig e lógica comum em hooks/

- [x] `login/index.tsx` e `signup/index.tsx` sem `AdaptiveConfig`/`desktop/`/`mobile/`

### DIR-FE-008 — Pipeline único em Server Actions, sem try/catch local

- [x] `login`, `signup`, `logout`, `update-avatar` sem `safeParse` e/ou retorno explícito

### DIR-FE-009 — Escopo de revalidatePath e invalidação entre módulos

- [x] `update-avatar.action.ts` sem `revalidatePath`

### DIR-FE-011 — Preservação do Result Pattern no cliente e consistência de toasts

- [x] actions no cliente sem `catch`/toast genérico em `auth/ui/views/{login,signup}/hook.ts`

### DIR-FE-020 — Fronteira entre módulos em ui/ via fachada pública ou composição em app/

- [x] `signup-avatar-step.tsx` ← `storage` (fechado na migração de `storage`: o passo usa `useUpload` de `domain/storage/ui` com as actions de `features/upload-file`)

## Mapa de destino

Etapa 1, levantado em 22/12/2026. **Aguarda aprovação e resposta às dúvidas (seção 12) antes de qualquer `git mv`.**

Achados que moldam o mapa:
- `auth` tem duas rotas públicas (`/login`, `/signup`) e a sidebar do layout privado. A etapa de avatar do cadastro não é rota: é o segundo estágio da tela `/signup`.
- O módulo mistura duas entidades: `Auth` (credencial) e `Party` (a pessoa). Todo o resto do legado só consome dele a **sessão** (`SessionHandler`, `SessionPayload`), que já vive em `lib/server/session` e `types/session.types.ts`. Esses dois pontos de consumo somem na migração.
- `Party.findById`, `PartySchema`, `CreatePartySchema`, `AuthSchema` e `SessionPayloadSchema` não têm uso fora de `modules/auth/models` (conferido por busca). `AuthMapper` e `PartyMapper` só repassam campos.
- `SignupUseCase` importa `Prisma` (`P2002`), o que `DIR-APP-004` proíbe. A tradução do erro de unicidade precisa descer para a infra (Dúvida 4).
- `signup-avatar-step.tsx` (339 linhas) repete `MAX_FILE_SIZE` e `ACCEPTED_TYPES`, que já são `UPLOAD_POLICIES.AVATAR` em `domain/storage/core`.
- `callbackUrl` é lido nas duas pages. O login o ignora (a action sempre faz `redirect("/")`) e o `proxy` nunca o preenche. O signup o usa em `router.push(callbackUrl)` sem validar: aceita URL externa (Dúvida 5).
- O `AuthSocial` recebe `mode` e não o usa; os botões Apple e Google não têm ação.
- Os passos do wizard repetem as regras do `SignupSchema` com mensagens diferentes (Dúvida 7).
- `proxy.ts` (raiz) importa `AuthMiddlewareGuard` de `modules/auth/infra/handlers`: some com a pasta.

### 1. Árvore ATUAL

```
modules/auth/
├── models/
│   ├── auth.schema.ts                  # Auth (sem uso fora do módulo)
│   ├── login.schema.ts                 # LoginSchema
│   ├── party.schema.ts                 # Party, CreateParty (sem uso)
│   ├── profile.schema.ts               # Profile (id, name, email, avatarUrl, initials)
│   ├── session.schema.ts               # SessionPayload (duplica types/session.types.ts)
│   ├── signup.schema.ts                # SignupSchema (birthDate como Date)
│   └── user-context.schema.ts          # UserContextData (perfil + espaços + espaço ativo)
├── application/
│   ├── interfaces/                     # todas 1:1
│   │   ├── auth-repository.interface.ts, party-repository.interface.ts
│   │   ├── password-hasher.interface.ts
│   │   └── signup-uow.interface.ts
│   └── use-cases/                      # classes com try/catch local
│       ├── login.use-case.ts           # retorno implícito; contextId ?? partyId
│       ├── singup.use-case.ts          # importa Prisma; sem spec
│       ├── update-avatar.use-case.ts   # sem spec
│       ├── get-profile.use-case.ts
│       └── get-user-context.use-case.ts (+spec node:test)
├── infra/
│   ├── cryptography/bcrypt-hasher.ts
│   ├── factories/auth.factory.ts       # classe estática AuthFactory
│   ├── handlers/{session.handler.ts, proxy.handler.ts}
│   ├── mappers/{auth,party}.mapper.ts  # triviais
│   ├── repositories/{auth,party}-prisma.repository.ts   # leitura e escrita misturadas
│   └── uow/prisma-signup.uow.ts
└── ui/
    ├── actions/{login,logout,signup,update-avatar}.action.ts   # SessionHandler legado, sem safeParse
    ├── components/
    │   ├── auth-social.tsx
    │   ├── login-form/{index.tsx, types.ts}
    │   ├── signup-form/{index.tsx, types.ts, steps/{index,account.step,profile.step,review.step}, steps/signup-avatar-step.tsx}
    │   └── user-sidebar/index.tsx
    └── views/{login,signup}/{index.tsx, hook.ts, types.ts}

app/(public)/login/page.tsx, app/(public)/signup/page.tsx   # ViewRenderer + callbackUrl sem safeParse
app/(private)/layout.tsx                                     # SessionHandler + AuthFactory + UserSidebar
proxy.ts                                                     # AuthMiddlewareGuard
```

### 2. Árvore NOVA

```
domain/auth/
├── models/
│   ├── party.schema.ts                  # Party (a pessoa; birthDate como "YYYY-MM-DD")
│   ├── profile.schema.ts                # Profile (projeção do usuário logado; Dúvida 2)
│   └── credential.schema.ts             # Credential (Auth: partyId, email, passwordHash, lastLoginAt) — só o que a leitura devolve
├── core/
│   └── avatar-url.ts (+spec)            # resolveAvatarSource(avatarUrl): "full" | "key" | "none"
├── infra/
│   ├── instances.ts                     # authQueries, partyQueries, authRepository, partyRepository, passwordHasher,
│   │                                    # bindAuthRepository(client), bindPartyRepository(client)
│   ├── password-hasher.ts               # hash/compare (bcryptjs); função, não classe
│   └── repositories/
│       ├── auth-prisma.queries.ts       # findByEmail                    (+integration.spec)
│       ├── auth-prisma.repository.ts    # create, updateLastLoginAt      (+integration.spec)
│       ├── party-prisma.queries.ts      # findProfileById, findByDocumentNumber (+integration.spec)
│       └── party-prisma.repository.ts   # create, updateAvatar           (+integration.spec; unicidade vira DomainError)
└── ui/
    └── components/
        ├── auth-header.tsx              # logo + título + "já tem conta?/não tem conta?" (login e signup)
        └── auth-social.tsx              # separador + botões sociais + termos (sem a prop `mode`)

features/login/                          # TELA /login (formulário)
├── factory.ts                           # login
├── use-cases/login.use-case.ts (+spec)  # makeLogin(deps)
├── schemas/login.schema.ts              # LoginSchema
├── actions/login.action.ts              # safeParse → login → createSession → redirect("/")
├── hooks/use-login.ts                   # form RHF + submit + toast + catch genérico
├── components/login-form.tsx            # só props (form, onSubmit)
└── view/{index.tsx, types.ts}           # compõe AuthHeader + LoginForm + AuthSocial

features/signup/                         # TELA /signup (wizard + estágio de avatar)
├── factory.ts                           # signup
├── use-cases/signup.use-case.ts (+spec) # makeSignup(deps) com runInTransaction
├── schemas/{signup.schema.ts, signup-search-params.schema.ts}
├── actions/signup.action.ts
├── hooks/{use-signup.ts, use-signup-avatar.ts}
├── components/
│   ├── signup-form.tsx                  # Wizard com os passos (só props)
│   ├── signup-steps/{index.ts, account.step.tsx, profile.step.tsx, review.step.tsx}
│   ├── avatar-dropzone.tsx              # círculo clicável/arrastável + preview
│   ├── avatar-file-info.tsx             # nome do arquivo + Trocar/Remover
│   └── avatar-step-header.tsx
├── blocks/avatar-step/index.tsx         # estado de interface: file, previewUrl, isDragging, ref do input
└── view/{index.tsx, types.ts}           # stage "signup" | "avatar": compõe header + form + social, ou o block

features/update-avatar/                  # operação só de confirmação (DEC-015), sem UI própria
├── factory.ts                           # updateAvatar
├── use-cases/update-avatar.use-case.ts (+spec)
├── actions/update-avatar.action.ts      # sessão → safeParse → factory → revalidate
└── schemas/update-avatar.schema.ts

features/logout/                         # operação só de confirmação, sem use case (Dúvida 3)
└── actions/logout.action.ts             # destroySession + redirect("/login")

features/user-sidebar/                   # TELA: seção do shell privado (perfil + espaços + troca + sair)
├── factory.ts                           # getUserContext (liga perfil, listUserSpaces e createDownloadUrl)
├── use-cases/get-user-context.use-case.ts (+spec)   # absorve get-profile
├── hooks/use-user-sidebar.ts            # opções do seletor, perfil, troca de espaço, logout
└── view/{index.tsx, types.ts}           # compõe AppSidebar (componente global)

lib/server/
└── proxy-guard.ts                       # guardRequest(request): decisão do proxy (Dúvida 6)
proxy.ts                                 # só repassa a guardRequest

prisma/seed/
├── modules/auth-fixtures.ts             # perfis test + dev
└── presets/auth-fixtures.preset.ts
```

### 3. Comparação lado a lado, arquivo por arquivo

| Atual | Destino | Observação |
| --- | --- | --- |
| `models/auth.schema.ts` | `domain/auth/models/credential.schema.ts` | só o que a leitura de login devolve (`partyId`, `email`, `passwordHash`) |
| `models/party.schema.ts` | `domain/auth/models/party.schema.ts` | `PartySchema` sem uso: fica só o que o `create` e as leituras devolvem; `birthDate` civil (`DIR-ARQ-002`); `CreatePartySchema` **apagar** |
| `models/profile.schema.ts` | `domain/auth/models/profile.schema.ts` | Dúvida 2 (nome) |
| `models/session.schema.ts` | **apagar** | duplica `types/session.types.ts`; operations troca só o import (seção 6) |
| `models/login.schema.ts` | `features/login/schemas/login.schema.ts` | schema de operação |
| `models/signup.schema.ts` | `features/signup/schemas/signup.schema.ts` | `birthDate` civil; campos compõem os passos do wizard (Dúvida 7) |
| `models/user-context.schema.ts` | `features/user-sidebar/` (tipo no use case ou `view/types.ts`) | só a sidebar consome; `UserContextOption` continua de `domain/space` |
| `interfaces/*.interface.ts` (4) | **apagar** | 1:1 (`DIR-ARQ-019`); `Deps` inline |
| `use-cases/login.use-case.ts` | `features/login/use-cases/login.use-case.ts` | `makeLogin`; `Result` explícito; corrige `contextId ?? partyId` (Dúvida 1) |
| `use-cases/singup.use-case.ts` | `features/signup/use-cases/signup.use-case.ts` | nome corrigido; `runInTransaction`; sem `Prisma` |
| `use-cases/update-avatar.use-case.ts` | `features/update-avatar/use-cases/` | `AttachmentReader`/`DownloadUrlProvider` viram `Deps` |
| `use-cases/get-profile.use-case.ts` | `features/user-sidebar/use-cases/get-user-context.use-case.ts` | só a factory da sidebar o usa; `isFullUrl` vai para `core/avatar-url.ts` |
| `use-cases/get-user-context.use-case.ts` (+spec) | `features/user-sidebar/use-cases/` | `makeGetUserContext`; spec migra para Vitest |
| `infra/cryptography/bcrypt-hasher.ts` | `domain/auth/infra/password-hasher.ts` | funções `hashPassword`/`comparePassword`; a porta nas `Deps` é a função |
| `infra/factories/auth.factory.ts` | **apagar** | vira 5 `factory.ts` (`DIR-APP-005`) |
| `infra/handlers/session.handler.ts` | **apagar** | fachada de `lib/server/session`; consumidores importam `getSession`/`createSession`/`destroySession` |
| `infra/handlers/proxy.handler.ts` | `lib/server/proxy-guard.ts` | Dúvida 6 |
| `infra/mappers/{auth,party}.mapper.ts` | **apagar** | triviais (`DIR-INFRA-004`); `select` do Prisma no lugar |
| `infra/repositories/auth-prisma.repository.ts` | `domain/auth/infra/repositories/auth-prisma.{queries,repository}.ts` | separa leitura e escrita; class fields + `DbClient` |
| `infra/repositories/party-prisma.repository.ts` | `domain/auth/infra/repositories/party-prisma.{queries,repository}.ts` | `findById` (sem uso) **apagar** |
| `infra/uow/prisma-signup.uow.ts` | **apagar** | `makeRunInTransaction` + `bindAuthRepository(tx)` etc. na factory de `signup` |
| `ui/actions/login.action.ts` | `features/login/actions/login.action.ts` | pipeline `DIR-TRP-002` |
| `ui/actions/signup.action.ts` | `features/signup/actions/signup.action.ts` | idem |
| `ui/actions/update-avatar.action.ts` | `features/update-avatar/actions/update-avatar.action.ts` | + `safeParse`, + `revalidatePath` (`DIR-FE-009`) |
| `ui/actions/logout.action.ts` | `features/logout/actions/logout.action.ts` | Dúvida 3 |
| `ui/components/auth-social.tsx` | `domain/auth/ui/components/auth-social.tsx` | usada por login e signup; remove `mode` (`DIR-FE-027`) |
| `ui/views/{login,signup}/index.tsx` (cabeçalho) | `domain/auth/ui/components/auth-header.tsx` | par com a mesma composição (seção 4) |
| `ui/components/login-form/*` | `features/login/components/login-form.tsx` | `types.ts` some (tipo inline) |
| `ui/components/signup-form/index.tsx`, `types.ts` | `features/signup/components/signup-form.tsx` | |
| `ui/components/signup-form/steps/{account,profile,review}` | `features/signup/components/signup-steps/` | derivam do schema único (Dúvida 7) |
| `ui/components/signup-form/steps/signup-avatar-step.tsx` | `features/signup/blocks/avatar-step/` + `components/avatar-*` + `hooks/use-signup-avatar.ts` | estado de interface no block; upload e actions no hook; limites vêm de `UPLOAD_POLICIES.AVATAR` |
| `ui/components/user-sidebar/index.tsx` | `features/user-sidebar/view/index.tsx` + `hooks/use-user-sidebar.ts` | |
| `ui/views/login/{hook,types}.ts` | `features/login/hooks/use-login.ts`, `view/types.ts` | |
| `ui/views/signup/{hook,types}.ts` | `features/signup/hooks/use-signup.ts`, `view/types.ts` | |
| `app/(public)/login/page.tsx`, `signup/page.tsx` | mesmas rotas | importam a view da feature; `safeParse` do `searchParams` |
| `app/(private)/layout.tsx` | mesma rota | `getSession` + `getUserContext` + `UserSidebar` das features novas |

### 4. Features, árvore de UI e comparação

| Feature | Classe | Por quê |
| --- | --- | --- |
| `login` | tela com formulário (rota `/login`) | uma rota, uma view |
| `signup` | tela com formulário (rota `/signup`) | wizard + estágio de avatar na mesma view |
| `update-avatar` | operação só de confirmação (`DEC-015`) | action pública chamada pelo hook do `signup` |
| `logout` | operação só de confirmação | action pública chamada pela sidebar (Dúvida 3) |
| `user-sidebar` | tela (seção do shell privado, sem rota própria) | lê perfil e espaços; Dúvida 8 |

**Árvore de UI e teste da `DIR-FE-026`** (pergunta que decidiu: 1 página inteira? 2 seção com interação própria? 3 só props? 4 duas ou mais features?):

```
features/login/view/index.tsx                 → view (1): AuthHeader + LoginForm + AuthSocial; sem estado
features/login/components/login-form.tsx      → component (3): recebe form e onSubmit
domain/auth/ui/components/auth-header.tsx     → domain (4): login e signup
domain/auth/ui/components/auth-social.tsx     → domain (4): login e signup

features/signup/view/index.tsx                → view (1): stage "avatar" → AvatarStep; senão AuthHeader + SignupForm + AuthSocial
features/signup/blocks/avatar-step/index.tsx  → block (2): seção com interação própria; guarda file, previewUrl, isDragging e o ref do input
features/signup/components/signup-form.tsx    → component (3): Wizard + passos, sem estado próprio (o estado é do Wizard global)
features/signup/components/avatar-dropzone.tsx   → component (3)
features/signup/components/avatar-file-info.tsx  → component (3)
features/signup/components/avatar-step-header.tsx → component (3)

features/user-sidebar/view/index.tsx          → view (1): compõe `AppSidebar` (global) com a fatia do hook
```

- **Hooks:** `use-login` (form, submit, toast); `use-signup` (submit do cadastro, `stage`, toasts; devolve `{ stage, form, avatar }`); `use-signup-avatar` (`useUpload` + `updateAvatarAction` + toasts; devolve `avatar: { isSaving, onSave(file), onSkip }`); `use-user-sidebar` (opções do seletor, perfil, troca de espaço via `switchSpaceAction`, `logoutAction`). Nenhum tem delta desktop/mobile: o layout é o mesmo nos dois viewports (Dúvida 9).
- **Fatias:** `signup` recebe `form: { onSubmit, initialData }` e `avatar: { isSaving, onSave, onSkip }`; o block `avatar-step` recebe só `avatar`.
- **Estado:** `stage` fica no hook porque nasce do resultado da action (fluxo), não é estado puramente visual; `file`/`previewUrl`/`isDragging` ficam no block.
- **Pares entre features da mesma entidade (`DIR-FE-027`):**
  - cabeçalho de `login` × `signup` (logo + título + frase com link): mesma composição → `AuthHeader` com props `title`, `prompt`, `linkLabel`, `linkHref`;
  - `AuthSocial` nas duas: sobe como está, sem `mode`;
  - `login-form` × `signup-form`: **não viram um par**: um é `Form` de RHF com dois campos, o outro é `Wizard` de três passos com schema por passo; só compartilham o invólucro global de `components/form`.
- **Mapa linha × painel:** não há lista mobile.

### 5. Regras puras para `core/`

- `domain/auth/core/avatar-url.ts`: `resolveAvatarSource(avatarUrl)` decide se o valor guardado já é uma URL (`http://`, `https://`, `/`) ou uma chave do storage que precisa de URL assinada. Hoje é um `if` solto no `GetProfileUseCase`. Spec Vitest.
- Nada em `signup` nem `login`: normalização de CPF fica no schema Zod; comparação de senha é do hasher.
- Do `get-profile` o que sobra no use case é orquestração (ler perfil, assinar URL com fallback `null`).

### 6. Arestas com outros módulos

**O que `auth` usa:** nenhum módulo legado. Já usa `domain/space`, `domain/storage`, `features/list-user-spaces`, `features/switch-space`, `features/upload-file`. **Nenhuma aresta nova na allowlist.**

**Quem usa `auth` (trocam de import):**

| Consumidor | Usa | Troca por |
| --- | --- | --- |
| `proxy.ts` | `AuthMiddlewareGuard` | `lib/server/proxy-guard` |
| `app/(private)/layout.tsx` | `SessionHandler`, `AuthFactory`, `UserContextData`, `UserSidebar` | `getSession`, `getUserContext` e `UserSidebar` de `features/user-sidebar` |
| `app/(private)/operations/layout.tsx`, `app/(private)/@modal/(.)operations/new/page.tsx` | `SessionHandler.getSession` | `getSession` de `lib/server/session` |
| `modules/operations/ui/actions/{execute-operation,get-card-invoice-options}.action.ts` | `SessionHandler.getSession` | `getSession` (**ajuste mecânico**, `operations` congelado) |
| `modules/operations/application/**` (4 use cases, 3 specs e a interface `space-access-provider`) | tipo `SessionPayload` | `import type { Session as SessionPayload } from "@/types/session.types"` (**ajuste mecânico**: 1 linha por arquivo, sem renomear uso) |
| `app/(public)/login/page.tsx`, `signup/page.tsx` | views e hooks do módulo | views das features novas |

### 7. Dados de outro domínio (`DIR-ARQ-024`)

| Valor exibido | Domínio dono | Onde é lido | Onde é ligado (factory) | Precisa entrar na consulta do consumidor? (prova no código) |
| --- | --- | --- | --- | --- |
| Lista de espaços do usuário na sidebar | `space` | `domain/space/infra` (`spaceQueries.findActiveByParty`) | `features/list-user-spaces/factory.ts`, injetada em `features/user-sidebar/factory.ts` | não: a sidebar mostra a lista inteira, sem ordenar, filtrar nem paginar pelo perfil |
| URL assinada do avatar | `storage` | `domain/storage/infra` (`fileStorage.createDownloadUrl`) | `features/user-sidebar/factory.ts` | não: calculada depois de ler o perfil; o perfil não é filtrado nem ordenado por ela |
| Espaço padrão no login (id) | `space` | `domain/space/infra` (`spaceQueries.findDefaultByParty`/`findActiveByParty`) | `features/login/factory.ts` | não: valor usado para gravar a sessão, não exibido |
| Anexo confirmado do avatar | `storage` | `domain/storage/infra` (`attachmentRepository.findById`) | `features/update-avatar/factory.ts` | não: leitura pontual por id |

Nenhuma linha com "sim": sem decisão pendente em `decisions.md` por este critério.

### 8. Casos de seed

`ana-user` e `other-users` já criam usuários com senha padrão, mas só em `dev`/`demo` e sem casos de borda. Novo módulo `auth-fixtures`, em `test` e `dev` (a integração usa o banco do dev, como `space-fixtures` e `storage-fixtures`), com `dependsOn` só do que for preciso:
- **login feliz:** usuário com `Auth` e espaço padrão (dono); senha padrão do seed;
- **dois espaços como dono:** o padrão é o mais antigo (já provado em `space`; aqui prova o fluxo do login);
- **sem espaço próprio ativo, mas membro ativo de outro** (vínculo de dono `REMOVED`): caso do `contextId ?? partyId` (Dúvida 1);
- **sem nenhum vínculo ativo:** o login deve falhar (Dúvida 1);
- **perfil:** avatar como chave do storage, como URL completa (`https://`), como caminho (`/`) e `null`; pessoa **sem `Auth`** (dependente: perfil com e-mail `""`);
- **cadastro:** e-mail já usado e CPF já usado, com `documentNumber` fixo na fixture; CPF e e-mail para o caso de sucesso ficam livres (o spec cria e apaga);
- **avatar:** anexo `CONFIRMED` do próprio usuário, `PENDING` do próprio usuário e `CONFIRMED` de outra pessoa (a regra `ownerPartyId`).

Specs de integração (`DIR-TEST-003`, sem `if (!found) return`): `findByEmail` (achado e ausente), `findProfileById`, `findByDocumentNumber`, `create` de pessoa e credencial dentro de transação (unicidade vira `DomainError`), `updateLastLoginAt`, `updateAvatar`. As telas `/login` e `/signup` não têm estados vazio nem arquivado.

### 9. Dívida legada: em qual etapa fecha

| Item | Etapa |
| --- | --- |
| `DIR-ARQ-002`: `birthDate` como `Date` | 3 (repositório converte com `civilToUtcDate` na fronteira do Prisma) e 4 (schema do signup com data civil) |
| `DIR-ARQ-006`: `login` | 4 (`makeLogin` com `Result` explícito) |
| `DIR-ARQ-008`: faltam specs | 2 (caracterização `node:test`) e 4 (Vitest) |
| `DIR-FE-003`: `callbackUrl` sem `safeParse` | 5 |
| `DIR-FE-006`: views sem estrutura | 6 (Dúvida 9) |
| `DIR-FE-008`: actions sem `safeParse`/retorno explícito | 5 |
| `DIR-FE-009`: `update-avatar` sem `revalidatePath` | 5 |
| `DIR-FE-011`: hooks sem `catch`/toast genérico | 6 |

Etapa 4 (ou 7): saem da allowlist `DIR-ARQ-006/use-case-implicit-return` e as três entradas de `DIR-ARQ-008/write-use-case-without-spec` (`login`, `singup`, `update-avatar`). Etapa 7: `auth` sai de "Legado que viola" de `DIR-ARQ-002` (`architecture.md`), `DIR-FE-003` (`backend/transport.md`), `DIR-FE-009` e `DIR-FE-011` (`frontend/data.md`), `DIR-ARQ-006`, `DIR-ARQ-008`, `DIR-FE-006`, `DIR-FE-008` e `DIR-FE-020` (`legacy/modules.md`).

### 10. Preparação para `operations`

- **O que `operations` usa:** só a sessão (`getSession`, tipo `Session`). Ajuste mecânico: 4 importações de `SessionHandler` (2 actions em `modules/operations/ui/actions`, mais `operations/layout.tsx` e a page `@modal` em `app/`) e 8 importações de tipo (`SessionPayload`). Registrar em `modules/operations.md`.
- **Transação aberta por outro:** o cadastro é o único dono da transação (`runInTransaction`); `bindAuthRepository(tx)`, `bindPartyRepository(tx)` e `bindSpaceRepository(tx)` (este já existe).
- **Peças de UI de escolha ou formulário que o dono já usa:** nenhuma.
- **Regras puras que uma operação vai precisar:** nenhuma.
- **Inbox de `operations`:** nenhum item.

### 11. O que a etapa 2 vai cobrir (rede de segurança)

`node:test`, na forma atual: `LoginUseCase` (senha errada, e-mail ausente, sucesso e atualização do último login, contexto padrão, fallback), `SignupUseCase` (e-mail e CPF existentes, corrida `P2002` por e-mail, CPF e outro alvo, sucesso na transação), `UpdateAvatarUseCase` (anexo ausente, de outra pessoa, não confirmado, sucesso com e sem `fileStorage`), `GetProfileUseCase` (id inválido, ausente, avatar chave, URL completa, falha de assinatura). Integração das queries e dos repositórios em `tests/integration/auth-repository.integration.spec.ts` (muda para `domain/auth/infra/repositories/` na etapa 3). Bug resolvido nesta etapa: `contextId ?? partyId` (Dúvida 1).

### 12. Dúvidas (cada uma com proposta)

1. **`contextId ?? partyId` no login.** Hoje, quem não tem vínculo de dono ativo recebe uma sessão com `contextId = partyId`, que pode apontar para o espaço de outra pessoa (o acesso é negado, mas a sessão fica inutilizável). Proposta: usar o primeiro vínculo ativo (`findActiveByParty`, que já ordena por papel e criação) e, se não houver nenhum, `failure("Você não pertence a nenhum espaço ativo.")`. Spec que prova os dois ramos na etapa 2. Muda o comportamento só nesses casos.
2. **Entidade e nome do domínio.** Proposta: um só `domain/auth` com `Credential` e `Party` (a pessoa). Alternativa: `domain/party` (a entidade é a pessoa) + `domain/auth` para a credencial; só vale a pena quando `agreements` ou outro módulo precisar de `Party`. Sobre `Profile`: não é nível de `EntityOption`/`XSummary` (`DIR-ARQ-015` proíbe `*Profile` como nível); proposta: tratá-lo como projeção do usuário logado para a sidebar, fora da regra como `MovementListItem`, mantendo o nome. Alternativa: `PartySummary extends EntityOption`, com o avatar em `icon`, o que muda o contrato da sidebar.
3. **`logout` sem use case.** A action só chama `destroySession` e redireciona. Proposta: feature de confirmação com a action e sem `factory.ts`, já que `DIR-TRP-001` só pede a factory quando há aplicação. Alternativa: manter a action em `features/user-sidebar/actions/`.
4. **Erro de unicidade no cadastro.** Proposta: `partyRepository.create` e `authRepository.create` traduzem `P2002` em `DomainError("E-mail já cadastrado" | "CPF já cadastrado" | "Registro duplicado encontrado")` na infra; o use case só deixa o helper converter `DomainError` em `failure` (`DIR-APP-002`). O pré-cheque (`findByEmail`, `findByDocumentNumber`) continua, para a resposta rápida.
5. **`callbackUrl`.** Proposta: `signup-search-params.schema.ts` aceita só caminho interno (começa com `/`, não com `//`) e cai em `"/"` quando inválido; o login **não** lê `callbackUrl` (nenhum fluxo o preenche e a action sempre vai para `/`), então a page de login deixa de ler o parâmetro. Muda o comportamento: URL externa no `callbackUrl` do signup deixa de ser seguida.
6. **Destino do `proxy`.** Proposta: `lib/server/proxy-guard.ts` com a função de decisão (rotas públicas, sessão, redirecionamentos) e `proxy.ts` só repassando. É sessão, sem dono no negócio (`DIR-ARQ-021`). Alternativa: `features/login/`, o que acopla a feature a uma regra do projeto inteiro.
7. **Regras duplicadas nos passos do wizard.** O passo do CPF aceita 11 caracteres com pontuação (`"123.456.789-0"` passa) e só o `SignupSchema` final recusa ("CPF deve conter 11 dígitos"), depois do último passo. Proposta: um schema-base por campo em `signup.schema.ts` e os passos fazem `pick` dele. Antes → depois: o erro do CPF aparece no passo 2 com a mensagem "CPF deve conter 11 dígitos" (hoje "Informe o CPF/Documento (mínimo 11 dígitos)" ou só no fim). Aprovação pedida por mudar texto e momento da mensagem. Alternativa: manter os passos como estão e só tipar com `z.infer`.
8. **`user-sidebar` como feature.** Proposta: feature de tela do shell (factory com `getUserContext`, use case, hook, view), usada só pelo `layout.tsx` privado. Alternativa: `getUserContext` como capacidade e a sidebar em `components/` global; não serve, porque `components/` não pode ter vocabulário de domínio (`DIR-FE-031`).
9. **Views de `login` e `signup` sem `desktop/` e `mobile/`.** A `DIR-FE-006` (legado) pede `AdaptiveConfig`, mas o layout é idêntico nos dois viewports. Com `ViewContainer`, a view remonta ao mudar de viewport (`key={viewport}`) e o formulário perderia o que foi digitado (girar o celular, por exemplo). Proposta: `view/index.tsx` única, `hooks/` fora da view e a page usando `ViewRenderer` com `{ hook, View }`, sem `AdaptiveConfig`; o item de dívida fecha pela estrutura nova (view única, hook em `hooks/`). Alternativa: `AdaptiveConfig` com a mesma view nos dois lados, aceitando a remontagem.
10. **E-mail do login sem normalização.** `LoginSchema` não faz `trim().toLowerCase()`, o cadastro grava em minúsculas: quem digita "Ana@teste.com" recebe "E-mail ou senha inválidos". Fora da dívida do módulo; proposta: registrar em `bugs.md` e não mudar agora. Se preferir, entra na etapa 2 com spec.
11. **Botões Apple/Google do `AuthSocial`** não têm ação. Proposta: manter como estão (mudança visual) e só remover a prop `mode` sem uso.

## Execução (22/12/2026)

### Desvios do mapa aprovado

- Todas as propostas das dúvidas 1 a 11 foram seguidas (o usuário mandou executar 2 a 8), com estes ajustes:
  - **Login sem redirect na action** (Dúvida 9, efeito colateral): `loginAction` devolve `Result<{ contextId }>` e o hook faz `router.replace("/")`. Evita um `redirect()` dentro do `runWithFeedback`, que capturaria exceções. O cookie é gravado na action, então o resultado visível é o mesmo.
  - **Tradução de `P2002` feita na etapa 3**, nos repositórios (`rethrowSignupConflict`), e não na 4: o `signup` do legado já precisou dela.
  - **Dúvida 7:** o passo de CPF agora diz "CPF deve conter 11 dígitos" e o de nome "Nome deve ter pelo menos 2 caracteres" (antes "Informe o CPF/Documento (mínimo 11 dígitos)" e "Informe seu nome completo"). O CPF com pontuação e menos de 11 dígitos é recusado no passo, não só no fim.
  - **Mensagens de erro inesperado** de `signup` ("Erro ao cadastrar usuário") e `update-avatar` ("Erro ao salvar foto de perfil") passam à genérica de `runSafely`.
  - `birthDate` do cadastro: de `Date` para `"YYYY-MM-DD"` (picker → `toDateString`), gravado como meia-noite UTC. Antes ia como meia-noite local; nenhuma leitura usa o campo.
  - `AuthSocial` sem a prop `mode`; `getUserContext` trata o `Profile` como projeção (`Profile` mantido).
  - Specs de integração: o trecho "espaço do login" saiu de `domain/auth` para `tests/integration/auth-login-space.integration.spec.ts` (importa `domain/space`, `DIR-ARQ-018`).
- Ajuste mecânico em `operations` (congelado): 4 trocas de `SessionHandler.getSession` por `getSession` (2 actions + layout e page `@modal` em `app/`) e 8 de `SessionPayload` por `Session as SessionPayload`. Nenhum contrato mudou.
- Fora da dívida, registrado em `bugs.md`: BUG-007 (login não normaliza o e-mail).

### Árvore final de UI

```
features/login/        view/{index.tsx,types.ts}  components/login-form.tsx  hooks/use-login.ts
features/signup/       view/{index.tsx,types.ts}  blocks/avatar-step/{index.tsx,types.ts}
                       components/{signup-form, avatar-dropzone, avatar-file-info, avatar-step-actions, avatar-step-header}.tsx
                       components/signup-steps/{index.ts, account.step, profile.step, review.step}
                       hooks/{use-signup.ts, use-signup-avatar.ts}
features/user-sidebar/ view/{index.tsx,types.ts}  hooks/use-user-sidebar.ts
domain/auth/ui/components/{auth-header.tsx, auth-social.tsx}
```

Igual à árvore aprovada. `view/` de `login` e `signup` é única (sem `desktop/` e `mobile/`, Dúvida 9).

### Autorrevisão da etapa 6

- `view/index.tsx` de `login`, `signup` e `user-sidebar` só compõem; nenhum tem `useState`. `useSignup` guarda `stage` (fluxo nascido do resultado da action).
- O único block (`avatar-step`) não busca dados nem chama action: recebe `avatar` (`onSave`, `onSkip`, `isSaving`) por props.
- Pares entre features: `AuthHeader` e `AuthSocial` subiram para `domain/auth/ui`; `login-form` × `signup-form` ficaram separados (um `Form` de dois campos, um `Wizard`).

### Validação (22/12/2026)

- `typecheck`, `check:rules`, `npm test` (212 legados + 626 Vitest), `test:integration` (175), `build`, `db:seed:reset`, `check:seed` e `check:db` verdes. `lint`: 124 problemas contra 129 antes (nenhum novo; os do módulo saíram com os arquivos).
- Smoke com o servidor de dev: `/` sem sessão redireciona (307) para `/login`; `/login` e `/signup` respondem 200; `callbackUrl=https://mal.com` chega ao hook como `"/"`.
- **Falta conferir à mão**, em desktop e mobile: login com credencial certa e errada, cadastro completo (3 passos) e o envio da foto (precisa do MinIO), sidebar (troca de espaço, avatar e sair).
