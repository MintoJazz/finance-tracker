# Migração: `movements`

- **Status:** não iniciado
- **Ordem:** 3
- **Depende de:** `cycles`; parte de domain de `cards` (ou aresta na allowlist)

## Destino previsto

- `domain/movements/`: `models/`, `infra/` (fetchers `movement-statement`, `link-periods`, `statement-search`; mappers e specs; queries `wallet-statement`, `card-statement`, `balance-amount`; `registries/`), `ui/` (`statement-table`, `statement-list`, `statement-item`, `movement-filter`, `account-links`, `movement-list`, `wallet-movement-search`, skeletons, `themes/`).
- Features: o extrato da carteira entra em `wallet-profile`; o do cartão na tela de cartão; as entradas do ciclo na tela de cartão (ou capacidades, se ganharem regra própria, `DIR-APP-006`).

## Saldo

- A soma do razão (`sumByBalance`) já está em `domain/movements/infra` (`balanceAmountQueries`, `DEC-018`). Na migração, o saldo segue a `DIR-ARQ-024`: quem exibe declara o tipo na própria infra e a `factory.ts` da feature liga.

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

### DIR-ARQ-008 — Cobertura mínima de specs co-localizados (escopo enxuto)

- [ ] faltam specs co-localizados (use cases de escrita, serviços puros, mappers com lógica)

### DIR-ARQ-012 — Isolamento de `infra/mock`

- [ ] `statement-playground-view.tsx`

### DIR-FE-007 — Filtros na URL e paginação/scroll infinito no servidor

- [ ] validação manual de paginação/filtros sem `safeParse` em `use-wallet-movements-data.ts`, `use-movement-entry-filters.ts`, `use-wallet-movement-filters.ts`

### DIR-FE-017 — Formatação via helpers globais e extração de estado derivado

- [ ] `date-fns` direto em `movement-filter/index.tsx`

### DIR-FE-019 — Carga inicial sempre via Server Page (sem useEffect de fetch no mount)

- [ ] refetch no mount quando há `page > 1` ou filtros na URL em `use-wallet-movements-data.ts`, `use-cycle-movements-paginated.ts` _(item compartilhado com `movements`, `cards`)_

### DIR-FE-020 — Fronteira entre módulos em ui/ via fachada pública ou composição em app/

- [ ] `get-cycle-movement-entries.action.ts` ← `cards` (hook recebido de `cycles`)

## Notas

- Não tem use case de escrita: é o lado de **leitura** do ledger (extratos). O lado de escrita é `operations`, que fica por último.
- `movement.factory.ts` instancia `WalletPrismaQueries` e `CardPrismaQueries` para resolver balances. No código novo, quem junta essas instâncias é a `factory.ts` de cada feature (`DIR-ARQ-018`), não o domínio de movimentos. Como `cards` ainda não terá migrado, levar junto a parte de domain de `cards` (models e queries) ou registrar a aresta na allowlist.
- `statement-playground-view.tsx` importa mock (`DIR-ARQ-012`): remover ou mover para uma rota de desenvolvimento.
- Ao migrar, remove as arestas temporárias de `wallet-profile` e `domain/cycles`, e promove a seção de lançamentos do extrato de ciclo para `domain/movements/ui`.
