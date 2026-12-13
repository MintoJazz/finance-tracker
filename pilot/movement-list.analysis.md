# Análise: extrato sem `scope` (contrato `MovementListItem`)

> 10/12. Só leitura. Alvo descrito em `DIR-ARQ-013`, `DIR-FE-021`, `DIR-FE-022` e no backlog (`legacy-backend.md#dir-arq-013`, `legacy-frontend.md#dir-fe-021`/`#dir-fe-022`). Depois desta, a lista de ciclos copia o padrão.

## Como é hoje

**Contextos:** só dois. `WALLET` (perfil da carteira) e `CARD` (extrato da fatura no perfil do cartão, via `cycles/ui/views/cycle-statement`).

**Backend (pode ficar):** o `scope` é usado na `infra/` para coisas de consulta, o que a `DIR-ARQ-013` permite para módulo transversal: tipo do lançamento por perspectiva (`SCOPED_ENTRY_TYPE_REGISTRY`), data de filtro (caixa em carteira, competência no cartão), tipos permitidos no filtro. Os use cases já são por contexto: `GetWalletMovementsUseCase` e `GetCardMovementsUseCase`, ambos devolvendo `Page<MovementEntry>`.

**UI (é aqui que a regra é violada):** os componentes recebem `scope` e decidem a apresentação:

| O que é decidido na UI | Onde | Regra de `scope` |
| --- | --- | --- |
| Rótulo do tipo | `themes/movement-entry-type.ts` | `SETTLEMENT` = "Pagamento de fatura" (cartão) / "Pagamento" (carteira) / "Quitação" (outros) |
| Sinal e cor do valor | `movement-entry/presentation.ts` | carteira: crédito = "+ " verde; cartão: crédito/quitação/estorno = "- " verde |
| Subtítulo (prefixo) | `themes/counterpart-kind.ts` | custódia: "Para: "/"De: " na carteira, "Pago com " no cartão; cartão "Fatura: "; contrato "Contrato: " |
| Link do subtítulo | idem | custódia navegável só fora da carteira; cartão e contrato sempre |
| Avatar | `movement-entry/movement-entry-avatar.tsx` | transferência = ícone fixo; quitação fora da carteira = ✓ verde; senão aparência da contraparte; senão ícone do tipo de contraparte |
| Opções do filtro de tipo | `movement-filter/index.tsx`, `hooks/use-movement-entry-filters.ts` | lista de tipos e rótulos por `scope` |

**Consumidores a alterar:** `wallets/ui/views/wallet-profile/{mobile,desktop}` (+ `hook.ts`, `types.ts`), `cycles/ui/views/cycle-statement/{mobile,desktop,types.ts}` + hook de paginação, `cards/ui/views/card-profile/{mobile,desktop}` (hook e filtro), playground do extrato, `ui/actions/get-wallet-movements.action.ts`, `ui/actions/get-cycle-movement-entries.action.ts`, `app/(private)/{wallets,cards}/[id]/page.tsx`.

## Achados fora do alvo (decidir se entram)

| # | Achado | Onde |
| --- | --- | --- |
| A1 | **Código morto:** pilha `WalletMovement` (schema, `wallet-movement.mapper.ts`, `listWalletMovements` na query e na interface), `MovementTable`, `MovementList.ActionsDrawer`, `wallet-movements-actions-menu`, `menu-actions/list.ts` + tipos `MovementItem*`, `themes/movement-type.ts`, `hooks/use-movement-entries-data.ts`. Nenhum consumidor fora deles mesmos. | `modules/movements/**` |
| A2 | **UI importa registro Prisma da `infra/`:** `movement-filter` (componente cliente) e `use-movement-entry-filters` importam `MovementEntryFilterPrismaRegistry`. Nenhuma regra/checagem pegou. | `ui/components/movement-filter/index.tsx:172`, `ui/hooks/use-movement-entry-filters.ts:28` |
| A3 | **Ação "Ver comprovante" contra a `DIR-DOM-038`** (anexo em lançamento fora de escopo). Fica oculta porque o mapper sempre manda `hasAttachment: false`. | `ui/menu-actions/entries.ts`, `infra/mappers/movement-entry.mapper.ts` |
| A4 | **Data como `Date \| string`** em `MovementEntry.date`, contra a `DIR-ARQ-002` (`dueDate` é data civil → `"YYYY-MM-DD"`). | `models/movement-entry.schema.ts` |

## Decisões

| # | Decisão | Proposta |
| --- | --- | --- |
| M1 | Campos do `MovementListItem` | `id`, `entryId`, `date` (`"YYYY-MM-DD"`), `title` (descrição), `typeLabel`, `subtitle: { text, href \| null } \| null`, `avatar` (ver M2), `amount` (centavos, absoluto), `sign: "+" \| "-" \| null`, `tone: "positive" \| "neutral"`, `isReversed`, `canReverse` |
| M2 | Avatar sem componente React no backend | `avatar: { kind: "icon", icon: <token>, tone } \| { kind: "appearance", icon, color }`. O token (`"transfer"`, `"settlement"`, `"category"`, `"wallet"`, `"card"`, `"contract"`, `"adjustment"`) vira ícone por um mapa **fixo e sem contexto** na UI |
| M3 | Onde a projeção acontece | dois mappers de projeção em `movements/infra/mappers/` (`wallet-movement-list-item.mapper.ts`, `card-movement-list-item.mapper.ts`) com spec; os use cases passam a devolver `Page<MovementListItem>`. O `MovementEntry` vira tipo interno da `infra/` (não sai do backend) |
| M4 | Filtro de tipo | o backend devolve as opções por contexto (`{ value, label }[]`) junto com a leitura ou num método próprio; a UI deixa de importar o registro Prisma (resolve A2) |
| M5 | Ações por linha | o componente recebe ações por props (como hoje `rowActions`); `canReverse` vem do backend em vez de a UI deduzir |
| M6 | Proteção contra regressão | tipo fechado: os componentes `movement-entry-*` recebem só `MovementListItem`, sem `scope`. Regra de ESLint (`no-restricted-imports`) proibindo `movements/ui/components/**` de importar `movement-entry.schema` e `infra/**` |
| M7 | Fachada | criar `movements/ui/index.ts` exportando lista, tabela, filtro, esqueletos (`DIR-FE-020`, `DEC-001`); consumidores passam a importar de `@/modules/movements/ui` |
| M8 | Playground | atualizar para o novo contrato; segue na allowlist da `DIR-ARQ-012` como está |
| M9 | Achados A1–A4 | A1 em commit separado **antes** (reduz o que a migração toca); A2 resolvido por M4; A3 remover a ação e o campo `hasAttachment`; A4 resolvido pelo `date` em M1 |

## Ordem de execução proposta

1. Commit 1: remover o código morto (A1), com typecheck e testes.
2. Commit 2: `MovementListItem` em `models/` + mappers de projeção com spec + use cases devolvendo o contrato + opções de filtro.
3. Commit 3: componentes sem `scope` + fachada + consumidores (carteira, fatura, playground).
4. Commit 4: regra de ESLint (M6) + catraca e backlog (`DIR-ARQ-013`, `DIR-FE-021`, `DIR-FE-022`: tirar `movements` de "Legado que viola") + catálogo da `DIR-FE-022` passa a "existe".

Validação em cada commit: `npm run typecheck`, `npm run check:rules`, `npx eslint <arquivos>`, specs de `movements`, e no fim a carteira e a fatura abertas no navegador sem mudança visual.
