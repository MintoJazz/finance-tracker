# Migração: `auth`

- **Status:** parcial na fase 0
- **Ordem:** 11
- **Depende de:** fase 0 (leitura de sessão em `lib/server/`)

## Destino previsto

- A leitura de sessão usada por actions e pages vai para `lib/server/` na fase 0. Login, cadastro e avatar migram pela pipeline normal.

## Notas vindas da migração de `space`

- `login.use-case.ts` usa `defaultContext?.contextId ?? partyId`: assume que o espaço de fallback tem o mesmo id da pessoa, o que não é garantido. Decidir na etapa 1 de `auth`.
- `auth` já importa de `domain/space` (`spaceQueries`, `bindSpaceRepository`, `UserContextOption`, `getRoleLabel`) e de `features/list-user-spaces` e `features/switch-space`. O tipo `UserContextOption` mantém o nome; avaliar o vocabulário "espaço" (`DIR-ARQ-015`) na migração.

## Pipeline

- [ ] **1. Casos de seed.** Módulo de seed cobrindo os estados que as telas precisam mostrar (vazio, arquivado, casos de borda) e fixtures no perfil `test` para os specs de queries (`DIR-SEED-004`, `DIR-TEST-003`). Mapear aqui também o destino de cada arquivo.
- [ ] **2. Rede de segurança.** Specs de caracterização dos use cases de escrita e das queries na forma atual. As asserções sobrevivem à migração; só o `setup()` muda.
- [ ] **3. Domain.** `models/`, `core/` (só o que é puro), repositórios e queries com class fields e cliente injetável, `instances.ts`; remover interfaces 1:1 e mappers triviais (`DIR-CORE-*`, `DIR-INFRA-*`, `DIR-ARQ-019`).
- [ ] **4. Aplicação.** Use cases em `make*` com `runWithSpaceAccess` e, quando houver, `runInTransaction`; uma `factory.ts` por feature (`DIR-APP-*`); specs em Vitest (`DIR-TEST-*`).
- [ ] **5. Transporte.** Actions e Server Pages chamando só a factory da feature (`DIR-TRP-*`, `DIR-FE-002`, `DIR-FE-003`, `DIR-FE-009`).
- [ ] **6. UI.** Views, blocks, components, hooks e `commands/` no lugar novo; desktop/mobile com hook base + delta; modais de outras features por rota (`DIR-FE-025` a `031`).
- [ ] **7. Fechamento.** Apagar a pasta em `modules/`, remover as entradas do módulo das allowlists, transformar em erro as regras de fronteira para ele e marcar todos os itens de "Dívida legada" abaixo.
- [ ] **8. Validação.** `typecheck`, `lint`, `check:rules`, testes, `check:db`, `check:seed` e telas conferidas à mão em desktop e mobile com os dados do seed. Atualizar `tracker.md`.

## Dívida legada a fechar

Itens que estavam em `legacy-backend.md` e `legacy-frontend.md`. A migração deixa o módulo conforme, então cada item é fechado em alguma etapa da pipeline. Ao fechar, remova também a entrada correspondente de `scripts/check-rules/allowlist.json`, se houver.

### DIR-ARQ-002 — Separação de datas por natureza (instantes vs. datas civis)

- [ ] `birthDate` como `Date`

### DIR-ARQ-006 — Retorno explícito em use cases

- [ ] `login`

### DIR-ARQ-008 — Cobertura mínima de specs co-localizados (escopo enxuto)

- [ ] faltam specs co-localizados (use cases de escrita, serviços puros, mappers com lógica)

### DIR-FE-003 — Validação de params e searchParams com Zod safeParse em Server Pages

- [ ] `callbackUrl` sem `safeParse` em `login/page.tsx` e `signup/page.tsx`

### DIR-FE-006 — Estrutura de views com AdaptiveConfig e lógica comum em hooks/

- [ ] `login/index.tsx` e `signup/index.tsx` sem `AdaptiveConfig`/`desktop/`/`mobile/`

### DIR-FE-008 — Pipeline único em Server Actions, sem try/catch local

- [ ] `login`, `signup`, `logout`, `update-avatar` sem `safeParse` e/ou retorno explícito

### DIR-FE-009 — Escopo de revalidatePath e invalidação entre módulos

- [ ] `update-avatar.action.ts` sem `revalidatePath`

### DIR-FE-011 — Preservação do Result Pattern no cliente e consistência de toasts

- [ ] actions no cliente sem `catch`/toast genérico em `auth/ui/views/{login,signup}/hook.ts`

### DIR-FE-020 — Fronteira entre módulos em ui/ via fachada pública ou composição em app/

- [x] `signup-avatar-step.tsx` ← `storage` (fechado na migração de `storage`: o passo usa `useUpload` de `domain/storage/ui` com as actions de `features/upload-file`)
