# Migração: `recurrences`

- **Status:** não iniciado
- **Ordem:** 7
- **Depende de:** `agreements` e `categories`; `space` e `auth` (legados, até o fim); UI: `entity-picker` de `operations`

## Destino previsto

- A mapear na etapa 1.

## Pipeline

- [ ] **1. Casos de seed.** Módulo de seed cobrindo os estados que as telas precisam mostrar (vazio, arquivado, casos de borda) e fixtures no perfil `test` para os specs de queries (`DIR-SEED-004`, `DIR-TEST-003`). Mapear aqui também o destino de cada arquivo.
- [ ] **2. Rede de segurança.** Specs de caracterização dos use cases de escrita e das queries na forma atual. As asserções sobrevivem à migração; só o `setup()` muda.
- [ ] **3. Domain.** `models/`, `core/` (só o que é puro), repositórios e queries com class fields e cliente injetável, `instances.ts`; remover interfaces 1:1 e mappers triviais (`DIR-CORE-*`, `DIR-INFRA-*`, `DIR-ARQ-019`).
- [ ] **4. Aplicação.** Use cases em `make*` com `runWithSpaceAccess` e, quando houver, `runInTransaction`; uma `factory.ts` por feature (`DIR-APP-*`); specs em Vitest (`DIR-TEST-*`).
- [ ] **5. Transporte.** Actions e Server Pages chamando só a factory da feature (`DIR-TRP-*`, `DIR-FE-002`, `DIR-FE-003`, `DIR-FE-009`).
- [ ] **6. UI.** Views, blocks, components, hooks e `commands/` no lugar novo; desktop/mobile com hook base + delta; modais de outras features por rota (`DIR-FE-025` a `031`).
- [ ] **7. Fechamento.** Apagar a pasta em `modules/`, remover as entradas do módulo das allowlists, transformar em erro as regras de fronteira para ele e marcar todos os itens de "Dívida legada" abaixo.
- [ ] **8. Validação.** `typecheck`, `lint`, `check:rules`, testes, `check:db`, `check:seed` e telas conferidas à mão em desktop e mobile com os dados do seed. Atualizar `tracker.md`.

## Herdado de `agreements`

- [ ] Levar `adjust-recurrence-amount` e `adjust-recurrence-deadlines` (`application/use-cases/`, código novo no legado, exceção à `DIR-ARQ-017`) para uma feature cada, em `make*` com `runWithSpaceAccess` e factory própria, como os de `features/adjust-card-*`.
- [ ] Compor os dois modais na view de cada feature, sobre `domain/agreements/ui` (`DEC-026`).
- [ ] Passar datas civis (`"YYYY-MM-DD"`) às calculadoras de `domain/agreements/core`, que ainda aceitam `Date` por causa do legado (`DIR-ARQ-002`). Quem migrar por último entre este módulo e `installments` tira o `Date |` das assinaturas.

## Regra de baixa (`DEC-024`, `DIR-DB-050`)

Depende da regra existir em `domain/agreements` (tarefa [`../settlement-rule.md`](../settlement-rule.md), ainda não iniciada).

- [ ] Cartão padrão por recorrência, declarado na regra (destino `CREDIT`), sem `TRANSFER` antecipado.
- [ ] Ponto f da `DEC-024`: quem grava o fato de cada ciclo no cartão quando ele acontece, e com qual `EntryType`.
- [ ] Ponto a da `DEC-024`: decidido que as recorrências futuras aparecem como previstas no cartão, calculadas na leitura e nunca gravadas (sem `EntryType` novo; a agregação da fatura não muda). Em aberto: onde a leitura é calculada, o contrato e como a tela mostra previstos e lançamentos.
- [ ] Repasse e reembolso automáticos de recorrências compartilhadas seguem a `DIR-DB-051`; a escrita entre contextos está em `operations/inbox.md` (`OPS-006`).

## Dívida legada a fechar

Itens que estavam em `legacy-backend.md` e `legacy-frontend.md`. A migração deixa o módulo conforme, então cada item é fechado em alguma etapa da pipeline. Ao fechar, remova também a entrada correspondente de `scripts/check-rules/allowlist.json`, se houver.

### DIR-ARQ-001 — Paginação no servidor com exceção para séries temporais

- [ ] `listRecurrencesByContextId` filtra `OVERDUE`/`ACTIVE` em memória e pagina no cliente

### DIR-ARQ-002 — Separação de datas por natureza (instantes vs. datas civis)

- [ ] `new Date(startsAt/endsAt)` em `get-recurrence-cycles.use-case.ts` e `createdAt` como `z.union([z.string(), z.date()])` em `recurrence-profile.schema.ts`

### DIR-ARQ-005 — Log padronizado de falha de acesso e permissão

- [ ] `Update`, `Archive`, `Restore`, `SetActive`, `GetFormOptions`

### DIR-ARQ-006 — Retorno explícito em use cases

- [ ] `Archive`, `Restore`, `SetActive`

### DIR-ARQ-007 — Validação de filtros de listagem com `safeParse` na Server Action

- [ ] `get-recurrences.action` sem parse; `get-recurrence-cycles.action` com `.parse` em `try/catch`

### DIR-ARQ-008 — Cobertura mínima de specs co-localizados (escopo enxuto)

- [ ] faltam specs co-localizados (use cases de escrita, serviços puros, mappers com lógica)

### DIR-ARQ-009 — Isolamento de testes unitários e asserções obrigatórias em queries

- [ ] `return;` precoce sem asserções em specs de queries

### DIR-ARQ-012 — Isolamento de `infra/mock`

- [ ] rotas `@modal`, `shared.ts` e 12 arquivos de `ui/` com `import type`

### DIR-ARQ-014 — Separação semântica de CQRS (Commands de domínio × Queries × Repository)

- [ ] possuem use cases `update-*` genéricos que agrupam alterações distintas; novos comandos devem nascer separados por intenção de domínio (refatoração dos existentes sob demanda) _(item compartilhado com `wallets`, `cards`, `recurrences`, `categories`)_

### DIR-FE-001 — Server Pages consomem Use Case via Factory, não Server Actions

- [ ] `[id]/page.tsx`, `@modal/(.)archived/page.tsx`, `@modal/(.)create/page.tsx`, `@modal/(...)recurrences/[id]/{adjust-amount,adjust-deadlines,edit}/page.tsx`

### DIR-FE-002 — Tratamento de sessão, falhas de carga e logging em Server Pages

- [ ] sem log em `archived/page.tsx`, `@modal/(.)archived/page.tsx`, `[id]/page.tsx` (perfil e ciclos); `notFound()` genérico sem log em `@modal/(...)recurrences/[id]/{adjust-amount,adjust-deadlines,edit}/page.tsx`; fallback para mock em `@modal/(.)create/page.tsx` e `edit/page.tsx` (`DIR-ARQ-012`)

### DIR-FE-003 — Validação de params e searchParams com Zod safeParse em Server Pages

- [ ] `[id]/page.tsx` usa `Number()` + `ErrorView` e mistura `safeParse` com `parseInt`/`trim`; 3 modais `[id]` (`adjust-amount`, `adjust-deadlines`, `edit`) usam `Number(id)` manual

### DIR-FE-004 — Rotas de modal centralizadas na raiz do módulo e fechamento via helper global

- [ ] `setTimeout(..., 300)` fora de helper global (`create`, `edit`)

### DIR-FE-005 — Um default.tsx por slot paralelo declarado na raiz e sem layouts pass-through

- [ ] `[id]/layout.tsx` pass-through (`return <>{children}</>`)

### DIR-FE-006 — Estrutura de views com AdaptiveConfig e lógica comum em hooks/

- [ ] `archive-recurrence-modal/index.ts` e `restore-recurrence-modal/index.ts` sem hook/AdaptiveConfig; `recurrences-overview/shared.ts`

### DIR-FE-007 — Filtros na URL e paginação/scroll infinito no servidor

- [ ] `recurrences-overview/shared.ts` filtra no cliente com `filterRecurrences` do mock (`DIR-ARQ-012`); `desktop/hook.ts` e `mobile/hook.ts` fazem `.slice()` local

### DIR-FE-008 — Pipeline único em Server Actions, sem try/catch local

- [ ] `get-recurrences.action.ts` sem `safeParse` e sem retorno explícito; `get-recurrence-form-options.action.ts` sem retorno explícito; `get-recurrence-cycles.action.ts` com `try/catch` e `.parse()`

### DIR-FE-009 — Escopo de revalidatePath e invalidação entre módulos

- [ ] `"layout"` nas 7 escritas (`create`, `update`, `archive`, `restore`, `set-active`, `adjust-amount`, `adjust-deadlines`)

### DIR-FE-011 — Preservação do Result Pattern no cliente e consistência de toasts

- [ ] omissão de `priority: "high"` em `archived-recurrences-list/index.tsx`

### DIR-FE-012 — Estados de submitting em forms/wizards e Skeleton em carregamentos assíncronos

- [ ] sem Skeleton dedicado em `recurrence-profile/{desktop,mobile}/index.tsx`

### DIR-FE-014 — Organização de menu-actions por superfície e montagem de contexto em hooks

- [ ] `actionsMenuContext` montado em `recurrences-overview/shared.ts` (`DIR-FE-006`)

### DIR-FE-015 — Fluxo de arquivar/restaurar por estado local, com confirmação e via revalidatePath

- [ ] `router.refresh()` após `restoreRecurrenceAction` em `recurrence-profile/{desktop,mobile}`; `archived-recurrences-list/index.tsx` restaura sem confirmação e chama `router.refresh()`

### DIR-FE-017 — Formatação via helpers globais e extração de estado derivado

- [ ] `date-fns` direto em `day-month-picker.tsx`, `recurrence-form.utils.ts`, `use-recurrence-cycle-filters.ts`

### DIR-FE-020 — Fronteira entre módulos em ui/ via fachada pública ou composição em app/

- [ ] `adjust-recurrence-*`, `recurrence-profile/*`, `recurrences-overview/shared.ts` ← `movements`, `categories`, etc.

### DIR-FE-023 — Lista mobile com `MobileListRow`, gaveta com `EntityDrawer`/`DrawerHeader` e mapa linha × painel

- [ ] listas de arquivados (`archived-*-list/index.tsx`) com `ListItem` e botão de restaurar na própria linha. Restaurar vai para a gaveta, com confirmação (`DEC-016`). _(item compartilhado com `cards`, `wallets`, `recurrences`)_

## Notas

- **Nota de auditoria (`DIR-FE-008`):** todos os use cases por trás das actions com `try/catch` já capturam exceções internamente. Antes de remover o `try/catch` de `get-recurrence-cycles.action.ts`, trocar o `.parse()` por `.safeParse()` e corrigir o `error.message` no use case de perfil (`DIR-ARQ-004`).
- **Cobertura pendente:** teste dedicado de isolamento entre contextos em `recurrence-prisma.queries.spec.ts` (`DIR-ARQ-011`).
