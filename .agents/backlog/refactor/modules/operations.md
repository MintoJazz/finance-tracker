# Migração: `operations`

- **Status:** concluído em 26/12/2026 pela trilha própria em [`../../operations/`](../../operations/README.md) (`DEC-023`, `DEC-030`)
- **Ordem:** último
- **Depende de:** todos os módulos que ele escreve ou lê

> Ajuste mecânico da migração de `space` (22/12/2026): `ISpaceAccessProvider` passou a morar em `modules/operations/application/interfaces/` e `operation-options.factory.ts` monta o provider sobre `contextMemberQueries.findSpaceAccess`.
>
> Este arquivo guarda a dívida legada do módulo, que continua valendo como insumo do redesenho. O plano, as perguntas de desenho e a inbox estão em `.agents/backlog/operations/`.

## Destino

- `domain/operations`, `features/record-operation`, `features/operation-choose-card-invoice` e `app/(private)/@modal/(.)operations/new`. A dívida abaixo saiu com o código antigo.

## Pipeline

- [x] **1. Casos de seed.** Módulo de seed cobrindo os estados que as telas precisam mostrar (vazio, arquivado, casos de borda) e fixtures no perfil `test` para os specs de queries (`DIR-SEED-004`, `DIR-TEST-003`). Mapear aqui também o destino de cada arquivo.
- [x] **2. Rede de segurança.** Specs de caracterização dos use cases de escrita e das queries na forma atual. As asserções sobrevivem à migração; só o `setup()` muda.
- [x] **3. Domain.** `models/`, `core/` (só o que é puro), repositórios e queries com class fields e cliente injetável, `instances.ts`; remover interfaces 1:1 e mappers triviais (`DIR-CORE-*`, `DIR-INFRA-*`, `DIR-ARQ-019`).
- [x] **4. Aplicação.** Use cases em `make*` com `runWithSpaceAccess` e, quando houver, `runInTransaction`; uma `factory.ts` por feature (`DIR-APP-*`); specs em Vitest (`DIR-TEST-*`).
- [x] **5. Transporte.** Actions e Server Pages chamando só a factory da feature (`DIR-TRP-*`, `DIR-FE-002`, `DIR-FE-003`, `DIR-FE-009`).
- [x] **6. UI.** Views, blocks, components, hooks e `commands/` no lugar novo; desktop/mobile com hook base + delta; modais de outras features por rota (`DIR-FE-025` a `031`).
- [x] **7. Fechamento.** Apagar a pasta em `modules/`, remover as entradas do módulo das allowlists, transformar em erro as regras de fronteira para ele e marcar todos os itens de "Dívida legada" abaixo.
- [x] **8. Validação.** `typecheck`, `lint`, `check:rules`, testes, `check:db`, `check:seed` e telas conferidas à mão em desktop e mobile com os dados do seed. Atualizar `tracker.md`.

## Dívida legada a fechar

Itens que estavam em `legacy-backend.md` e `legacy-frontend.md`. A migração deixa o módulo conforme, então cada item é fechado em alguma etapa da pipeline. Ao fechar, remova também a entrada correspondente de `scripts/check-rules/allowlist.json`, se houver.

### DIR-ARQ-005 — Log padronizado de falha de acesso e permissão

- [x] os 3 use cases

### DIR-ARQ-008 — Cobertura mínima de specs co-localizados (escopo enxuto)

- [x] faltam specs co-localizados (use cases de escrita, serviços puros, mappers com lógica)

### DIR-ARQ-012 — Isolamento de `infra/mock`

- [x] `playground-view.tsx`

### DIR-FE-003 — Validação de params e searchParams com Zod safeParse em Server Pages

- [x] `@modal/(.)operations/new/page.tsx` usa `operation-seed.schema.ts` com conversões manuais misturadas

### DIR-FE-004 — Rotas de modal centralizadas na raiz do módulo e fechamento via helper global

- [x] `setTimeout(..., 300)` fora de helper global (`operation-wizard-modal/hook.ts`)

### DIR-FE-005 — Um default.tsx por slot paralelo declarado na raiz e sem layouts pass-through

- [x] `operations/default.tsx` retornando `null` sem slot paralelo próprio

### DIR-FE-008 — Pipeline único em Server Actions, sem try/catch local

- [x] `execute-operation.action.ts` sem `safeParse` + `try/catch` devolvendo `err.message`

### DIR-FE-009 — Escopo de revalidatePath e invalidação entre módulos

- [x] `execute-operation.action.ts` revalida 6 módulos com `"layout"` sem comentário

### DIR-FE-010 — Schemas dedicados por operação e Wizards com useFormContext e sub-schema por step

- [x] `.shape.*` em `operation-wizard/steps/intents/category-creation-steps/index.tsx` e `base/{custody-step,amount-step,details-step/desktop.step,details-step/mobile.steps}`

### DIR-FE-011 — Preservação do Result Pattern no cliente e consistência de toasts

- [x] action no cliente sem `catch`/toast genérico em `operations/ui/views/operation-wizard-modal/hook.ts`

### DIR-FE-015 — Fluxo de arquivar/restaurar por estado local, com confirmação e via revalidatePath

- [x] `router.refresh()` em `operation-wizard-modal/hook.ts`

### DIR-FE-019 — Carga inicial sempre via Server Page (sem useEffect de fetch no mount)

- [x] `card-invoice-picker.tsx` busca faturas via `useEffect` no mount quando o wizard abre com cartão pré-selecionado

### DIR-FE-020 — Fronteira entre módulos em ui/ via fachada pública ou composição em app/

- [x] ← `movements`, `categories`

## Notas

- **Por último:** é o módulo mais transversal e o de maior risco (escreve no razão). Migrar quando o padrão estiver estável.

## Recebido de `cycles`

Movidos na migração de `cycles` (só o seletor de fatura usa): `get-card-invoice-options` (use case e action) e o make na `operation-options.factory.ts`.

- [x] `DIR-FE-008`: validação manual em `get-card-invoice-options.action.ts`
- O seletor de fatura está em `../../operations/inbox.md` (`OPS-001`).

## Ajustes mecânicos vindos da migração de `auth` (22/12/2026)

Só troca de import, sem mudar contrato (`DEC-023`): `SessionHandler.getSession()` virou `getSession()` de `lib/server/session` em `modules/operations/ui/actions/{execute-operation,get-card-invoice-options}.action.ts`, e o tipo `SessionPayload` passou a vir de `types/session.types` (`Session as SessionPayload`) em 8 arquivos de `modules/operations/application/`.
