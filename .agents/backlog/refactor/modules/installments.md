# Migração: `installments`

- **Status:** não iniciado
- **Ordem:** 8
- **Depende de:** `agreements`, `categories` e `recurrences`; `space` e `auth` (legados, até o fim); UI: `entity-picker` de `operations`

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

- [ ] Passar datas civis (`"YYYY-MM-DD"`) às calculadoras de `domain/agreements/core`, que ainda aceitam `Date` por causa do legado (`DIR-ARQ-002`). Quem migrar por último entre este módulo e `recurrences` tira o `Date |` das assinaturas.

## Regra de baixa (`DEC-024`, `DIR-DB-050`)

A regra já existe em `domain/agreements` e a criação e a troca de cartão a gravam (tarefa [`../settlement-rule.md`](../settlement-rule.md)). Falta ler por ela.

- [ ] O cartão e o tipo (em fatura × mês a mês) passam a vir da regra. Hoje são deduzidos dos `TRANSFER` (`ChangeInstallmentCardUseCase` usa `hasCardTransfer`; `vw_installment_summary` deduz `cardBalanceId`).
- [x] Criação em fatura: grava a regra (destino = cartão) e os N `TRANSFER` antecipados na mesma transação.
- [x] Troca de cartão: grava a versão nova da regra e refaz os `TRANSFER` das parcelas em aberto, na mesma transação (hoje pela UoW legada; ao migrar, manter).
- [ ] `vw_installment_summary.cardBalanceId`: decidir se passa a ler a regra ou continua lendo o `TRANSFER` (com a invariante, os dois coincidem).
- [ ] Specs a ajustar: `installment-prisma.repository.spec.ts`, `change-installment-card.use-case.spec.ts`, `installment-summary.view.spec.ts`.

## Dívida legada a fechar

Itens que estavam em `legacy-backend.md` e `legacy-frontend.md`. A migração deixa o módulo conforme, então cada item é fechado em alguma etapa da pipeline. Ao fechar, remova também a entrada correspondente de `scripts/check-rules/allowlist.json`, se houver.

### DIR-ARQ-001 — Paginação no servidor com exceção para séries temporais

- [ ] `listInstallmentsByContextId` filtra `type`/`status`/`q` em memória e pagina no cliente

### DIR-ARQ-002 — Separação de datas por natureza (instantes vs. datas civis)

- [ ] `toDay` usando `format(date, "yyyy-MM-dd")` em fuso local

### DIR-ARQ-005 — Log padronizado de falha de acesso e permissão

- [ ] `change-category`, `get-by-id`, `get-form-options`, `update-name`

### DIR-ARQ-008 — Cobertura mínima de specs co-localizados (escopo enxuto)

- [ ] faltam specs co-localizados (use cases de escrita, serviços puros, mappers com lógica)

### DIR-ARQ-009 — Isolamento de testes unitários e asserções obrigatórias em queries

- [ ] `return;` precoce sem asserções em specs de queries

### DIR-ARQ-012 — Isolamento de `infra/mock`

- [ ] 3 rotas `@modal` e `shared.ts`

### DIR-FE-001 — Server Pages consomem Use Case via Factory, não Server Actions

- [ ] `@modal/(.)create/page.tsx`, `@modal/(...)installments/[id]/{adjust-deadlines,adjust-values,change-card,change-category,edit}/page.tsx`

### DIR-FE-002 — Tratamento de sessão, falhas de carga e logging em Server Pages

- [ ] fallback para mock em `@modal/(.)create/page.tsx` e `change-category/page.tsx` (`DIR-ARQ-012`); `notFound()` genérico sem log nos 5 modais `[id]` (`adjust-deadlines`, `adjust-values`, `change-card`, `change-category`, `edit`) _(o fallback para mock das páginas de formulário saiu na migração de `categories`)_

### DIR-FE-003 — Validação de params e searchParams com Zod safeParse em Server Pages

- [ ] `Number(id)`/`Number.isInteger` nos 5 modais `[id]`

### DIR-FE-004 — Rotas de modal centralizadas na raiz do módulo e fechamento via helper global

- [ ] `setTimeout(..., 300)` fora de helper global (`create`, `edit`, `adjust-values`, `adjust-deadlines`, `change-card`, `change-category`)

### DIR-FE-006 — Estrutura de views com AdaptiveConfig e lógica comum em hooks/

- [ ] `archive-installment-modal/index.ts` sem hook/AdaptiveConfig; `installments-overview/shared.ts`

### DIR-FE-007 — Filtros na URL e paginação/scroll infinito no servidor

- [ ] `page.tsx` ignora `searchParams`; `installments-overview/shared.ts` filtra com `filterInstallments` do mock (`DIR-ARQ-012`); `desktop/hook.ts` e `mobile/hook.ts` fazem `.slice()` local

### DIR-FE-008 — Pipeline único em Server Actions, sem try/catch local

- [ ] `adjust-installment-deadlines` e `archive-installment` mockadas sem Factory + `id` manual; `adjust-installment-values`, `change-installment-card`, `change-installment-category`, `update-installment-name`, `get-installment-by-id` com `id` sem `safeParse`; `get-installment-form-options.action.ts` sem retorno explícito

### DIR-FE-009 — Escopo de revalidatePath e invalidação entre módulos

- [ ] `"layout"` em 5 escritas + revalidação cross-module (`/cards`, `/categories`) sem comentário em `adjust-installment-values`, `change-installment-card`, `change-installment-category`, `update-installment-name` (`create` tem comentários, mas usa `"layout"`)

### DIR-FE-011 — Preservação do Result Pattern no cliente e consistência de toasts

- [ ] actions no cliente sem `catch`/toast genérico em `installments/ui/views/{adjust-deadlines,adjust-values,change-card,change-category,edit}-modal/hook.ts` e `installments-overview/shared.ts`

### DIR-FE-012 — Estados de submitting em forms/wizards e Skeleton em carregamentos assíncronos

- [ ] `isSubmitting` como prop opcional em vez de `formState.isSubmitting` em `installment-action-modal-shell.tsx`

### DIR-FE-014 — Organização de menu-actions por superfície e montagem de contexto em hooks

- [ ] `actionsMenuContext` montado em `installments-overview/shared.ts` (`DIR-FE-006`)

### DIR-FE-015 — Fluxo de arquivar/restaurar por estado local, com confirmação e via revalidatePath

- [ ] `?archive=` manual em `installments-overview/shared.ts`

### DIR-FE-016 — Centralização de temas e rótulos de status

- [ ] cores inline em `installment-progress.tsx`

### DIR-FE-017 — Formatação via helpers globais e extração de estado derivado

- [ ] `date-fns` direto em `installment-values-form/preview-card.tsx`, `adjust-installment-values-modal/mobile/index.tsx`, `installment-form.utils.ts`

### DIR-FE-020 — Fronteira entre módulos em ui/ via fachada pública ou composição em app/

- [ ] ← `movements`, `operations`, `recurrences`, `agreements`
