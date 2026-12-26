# Arquitetura atual de `operations`

Leitura do código em 18/12/2026, completada em 22/12/2026 (fase B de `plan.md`). Descreve como o módulo funciona hoje, não como deveria ficar. O comportamento descrito aqui está fixado pelos specs de caracterização (seção "Specs de caracterização", no fim).

## A ideia central

`operations` não é um conjunto de telas: é um **motor de operações**. Um assistente só, montado a partir de peças declarativas.

Toda operação começa num **rascunho** (`OperationDraft`, em `models/operation-input.schema.ts`):

- **natureza:** `PAY` ou `RECEIVE`;
- **fatia base** (`BaseOperationSlice`): conta (`custodyBalanceId`, `custodyType`), valor, vencimento, competência, descrição, categoria e subcategoria;
- **uma fatia por intenção ativa**, com a chave da intenção (ex.: `CHOOSE_CARD_INVOICE: { from, to, dueDate, label }`).

**Intenção** é o conceito-chave: um plugin que muda o assistente. A definição (`IntentDefinition`, em `application/intents/types.ts`) tem:

- `schema` da fatia e `initialSlice`;
- `addSteps` e `removeSteps`;
- `excludes`, `requires` e `implies` (compatibilidade com outras intenções);
- `offer`: em quais passos a pílula aparece, rótulo, descrição, ícone e uma condição (`when`);
- `autoActivateWhen`;
- `validate`;
- `plan`: a contribuição ao plano de gravação;
- `summaryCard`: o cartão da intenção na revisão.

Intenções hoje: `CREATE_CATEGORY`, `CREATE_SUBCATEGORY`, `CHOOSE_CARD_INVOICE` (`application/intents/catalog.ts`).

## O caminho de uma operação

```
URL (?nature=PAY&custodyBalanceId=3 ...)
   │  seed (models/operation-seed.schema.ts): pré-preenche o rascunho
   ▼
CATÁLOGO = passos base + intenções         application/intents/catalog.ts, steps/base/
   ▼
INTERPRETADOR (puro)                       application/steps/interpreter.ts
   passos ativos (ponto fixo), ofertas por passo, conflitos, ativação automática
   ▼
ASSISTENTE (cliente)                       ui/components/operation-wizard/
   provider do rascunho (context.tsx); cada id de passo → views desktop e mobile
   (STEP_VIEWS_CATALOG); opções na abertura (contas, categorias) ou sob demanda (faturas)
   ▼
REVISÃO                                    application/summary/
   cartões da base + summaryCard de cada intenção; um renderizador só
   ▼  action executar (ui/actions/execute-operation.action.ts)
SCHEMA COMPOSTO                            createOperationInputSchema (models/operation-input.schema.ts)
   montado a partir do catálogo; valida de novo no servidor
   ▼
COMPILADOR (puro)                          application/plan/compiler.ts
   rascunho → PLANO: grafo de nós (CREATE_CATEGORY_BALANCE, CREATE_DIRECT_ENTRY)
   ligados por ponteiros (custody, categoryRoot, counterpart, mainEntry, extras),
   cada um apontando para algo existente ou para a saída de outro nó; ordem topológica
   ▼
EXECUTOR (Prisma)                          infra/executors/operation-plan-prisma.executor.ts
   uma transação; para cada nó, o handler do tipo dele grava (infra/executors/handlers/)
```

Exemplos:

- **Comprar no cartão criando uma categoria nova:** dois nós. "Criar categoria" sai primeiro, e o lançamento usa o id gerado por ele.
- **Escolher a fatura:** não cria nó. Preenche a competência do lançamento (`base.competanceDate`), e é assim que a compra cai na fatura escolhida.

O `EntityRef` já prevê portas de saída (`port`) para nós que produzem mais de uma entidade. O comentário no código cita "receivable" e "payable" de cobranças.

## Organização atual

Por camada técnica, dentro do módulo:

| Pasta | O que tem |
| --- | --- |
| `models/` | rascunho, fatia base, seed, opções, fatias das intenções |
| `application/intents/` | definições das intenções e catálogo |
| `application/steps/` | passos base, passos das intenções, ordem (`order.ts`), interpretador |
| `application/plan/` | ponteiros, nós, compilador |
| `application/summary/` | montagem da revisão |
| `application/services/` | opções de conta |
| `application/use-cases/` | executar, opções do assistente, opções de conta, opções de fatura |
| `infra/executors/` | executor transacional e um handler por tipo de nó |
| `infra/factories/` | `OperationOptionsFactory` (liga use cases, providers e executor) |
| `infra/providers/` | opções de categoria |
| `ui/components/operation-wizard/` | provider do rascunho, catálogo de views por passo, views dos passos |
| `ui/components/entity-picker/` | seletor genérico, mais conta, categoria e subcategoria |
| `ui/components/operation-summary/`, `intent-pills-bar/` | revisão e pílulas |
| `ui/views/operation-wizard-modal/` | o modal (desktop e mobile) |
| `ui/playground/` | playground com mock (`DIR-ARQ-012`) |

Adicionar uma intenção hoje mexe em seis ou sete pastas.

## Passos por viewport

Cada passo lógico tem uma versão desktop e uma lista de passos mobile (`StepViews`: `desktop: step`, `mobile: [steps]`). O desktop é um modal; o mobile, um assistente mais quebrado (ex.: "detalhes" é um passo no desktop e vira descrição e data no mobile). A diferença é de desenho, não só de disposição.

## Pontos de acoplamento

1. **O tipo do rascunho junta as fatias de todas as intenções** (`OperationDraft extends OperationIntentSlices`, em `models/intents/index.ts`). Cada intenção nova mexe num tipo central.
2. **O interpretador chama o compilador** (`computeOperationPointersAndNodes`) para calcular os ponteiros usados nas condições das ofertas.
3. **Cada definição de intenção mistura regra de gravação com apresentação no assistente.** Schema, validação, compatibilidade e plano ficam ao lado de passos, oferta (rótulo, ícone), ativação e cartão de resumo.
4. **Os passos recriam peças que já têm dono.** Os passos de criar categoria (`name-field`, `color-field`, `icon-field`, `desktop-form`) reimplementam o formulário de `categories` e importam a UI dele por caminhos internos (`DIR-FE-020`, na allowlist).
5. **A factory legada liga leituras de vários domínios** (`walletQueries`, `CardPrismaQueries`, `cycleQueries`, acesso ao espaço). É esperado num ponto que pode tocar qualquer domínio, mas cresce com cada intenção.
6. **O executor recebe um `contextId` só.** Um plano com nós em mais de um espaço não cabe hoje.

## Quem importa `@/modules/operations` de fora do módulo

| Arquivo | O que importa | Para quê |
| --- | --- | --- |
| `app/(private)/layout.tsx` | `OPERATION_GLOBAL_ACTIONS` (`ui/global-actions.tsx`) | Receber e Pagar em todas as páginas privadas (`GlobalActionsProvider defaultActions`) |
| `app/(private)/@modal/(.)operations/new/page.tsx` | `parseOperationSeedFromSearchParams` (`models/`), `OperationOptionsFactory` (`infra/factories/`), `OperationWizardModalConfig` (`ui/views/`) | A rota do assistente (modal interceptado) |
| `app/(private)/operations/playground/page.tsx` | `OperationPlaygroundView` (`ui/playground/`) | Playground com mock |
| `features/wallet-profile/commands/profile.ts` | `operationHref` (fachada `ui/index.ts`) | Receber e Pagar com a carteira escolhida; sobrescrevem as ações globais pelo `globalId` |
| `features/card-profile/commands/profile.ts` | `operationHref` (fachada) | Comprar com o cartão escolhido |

- `app/(private)/operations/new/page.tsx` não importa o módulo: importa a página do modal.
- `app/(private)/operations/page.tsx` abre o assistente por links literais (`/operations/new`, `?nature=PAY`, `?nature=RECEIVE`), sem `operationHref`.
- Nenhum domínio importa o módulo. As duas features estão na allowlist `DIR-ARQ-023/new-code-imports-legacy`.
- Ferramental que cita o módulo: `scripts/check-rules/` (globs e allowlist), `eslint-suppressions.json`, `package.json` (`test:legacy`) e as duas configs do Vitest (specs de caracterização).

## Rotas de entrada e seeds

| Entrada | URL | Seed |
| --- | --- | --- |
| Ação global Receber | `/operations/new?nature=RECEIVE` | `{ nature: "RECEIVE" }` |
| Ação global Pagar | `/operations/new?nature=PAY` | `{ nature: "PAY" }` |
| Perfil da carteira: Receber, Pagar | `…?nature=<n>&custodyBalanceId=<id>&custodyType=WALLET` | natureza, conta e tipo |
| Perfil do cartão: Comprar | `…?nature=PAY&custodyBalanceId=<id>&custodyType=CREDIT` | natureza, conta e tipo |
| `/operations`: Nova Operação | `/operations/new` | nenhum (o passo de natureza aparece) |
| `/operations`: Registrar Pagamento, Registrar Recebimento | `?nature=PAY`, `?nature=RECEIVE` | natureza |
| `/operations/playground` | sem rota de modal | presets na própria página, sobre `MOCK_OPERATION_OPTIONS` |

- `@modal/(.)operations/new` intercepta a navegação de dentro do app. `/operations/new` (acesso direto ou recarga) renderiza `OperationsPage` com a mesma página do modal por cima. `/operations/layout.tsx` só confere a sessão. As três rotas estão em `app/(private)/header-routes.ts`.
- A página: sem sessão, `redirect("/login")`; seed por `parseOperationSeedFromSearchParams` (ignora campo inválido, aceita `walletId` como sinônimo de `custodyBalanceId`, `intents` separado por vírgula ou repetido); opções iniciais por `GetOperationOptionsUseCase`; falha de carga vira log e `loadError` (o modal mostra o erro no lugar do formulário); `ViewContainer` com `key` de natureza e conta e o viewport do dispositivo.
- Dos campos do seed, só `nature`, `custodyBalanceId` e `custodyType` são usados por alguma tela. `intents`, `categoryId`, `subcategoryId`, `amount`, `description`, `dueDate` e `competanceDate` são aceitos e ninguém os envia.
- Ao concluir: a action revalida `/operations`, `/wallets`, `/cards`, `/commitments` e `/contracts` (layout); o hook do modal mostra o toast, chama `router.refresh()` e fecha (`setTimeout` de 300 ms, depois `router.back()` ou `router.replace("/operations")`).

## Catálogo completo

### Passos base (`application/steps/base/`)

| Id | Ordem | Campos | Condição | Validação no servidor | Telas desktop / mobile |
| --- | --- | --- | --- | --- | --- |
| `base.entry` | 1000 | `nature` | pulado quando o **seed** traz natureza | — | 1 / 1 (natureza) |
| `base.details` | 2000 | `base.description`, `base.dueDate` | — | só o schema da base | 1 / 2 (`base.details.description`, `base.details.dates`) |
| `base.custody` | 3000 | `base.custodyBalanceId`, `base.custodyType` | — | recebimento com tipo `CREDIT` é recusado | 1 / 1 (`CustodyEntityPicker`, de `operations`) |
| `base.amount` | 4000 | `base.amount` | — | maior que zero | 1 / 1 |
| `base.category` | 5000 | `base.categoryId` | — | obrigatória | 1 / 1 (`CategoryEntityPicker` de `domain/categories`, sem criar) |
| `base.subcategory` | 5100 | `base.subcategoryId` | há categoria raiz (ponteiro `categoryRoot`) | opcional | 1 / 1 (`SubcategoryEntityPicker`) |
| `base.review` | 9000 | — | — | — | 1 / 1 (cartões da revisão) |

`base.competanceDate` não pertence a nenhum passo base: só entra no payload pelo passo da fatura. A data editável é só o vencimento.

### Intenções (`application/intents/`)

| Chave | Passos que acrescenta | Remove | Oferecida em | Condição da oferta | Ativação automática | No plano | Cartão na revisão |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `CREATE_CATEGORY` | `intent.create_category.{basics,color,icon}` (5010, 5020, 5030) | `base.category` | `base.category` e os próprios passos | sempre | — | nó `CREATE_CATEGORY_BALANCE` sem pai; aponta `categoryRoot` e `counterpart` para ele | "Criar Categoria" |
| `CREATE_SUBCATEGORY` | `intent.create_subcategory.{basics,color,icon}` (5110, 5120, 5130) | `base.subcategory` | `base.subcategory` e os próprios passos | há `categoryRoot` | a raiz é nó do plano, ou é categoria existente sem filhas (só com as opções carregadas) | nó `CREATE_CATEGORY_BALANCE` com pai `categoryRoot`; aponta `counterpart` para ele | "Criar Subcategoria" |
| `CHOOSE_CARD_INVOICE` | `intent.choose_card_invoice` (3100) | — | `base.custody`, o próprio passo, `base.amount` | `custodyType` `CREDIT`, ou a conta é cartão nas opções | — | nenhum nó: o compilador (não o `plan` da intenção) põe `from` como competência do lançamento | "Fatura do Cartão" |

- Nenhuma intenção declara `excludes`, `requires` ou `implies`.
- Telas: nova categoria e nova subcategoria têm uma tela no desktop (`desktop-form`: nome, cor e ícone com prévia; cor e ícone não têm tela própria) e três no mobile (nome, cor, ícone). A fatura tem uma tela nos dois (`CardInvoicePicker`, que busca as faturas por action num `useEffect`).
- As pílulas (`IntentPillsBar`) ficam no rodapé de cada passo e mostram as intenções oferecidas ali, ativas ou disponíveis.

### Tipos de nó e handlers (`infra/executors/handlers/`)

| Tipo | Quem emite | Handler | O que grava | O que confere |
| --- | --- | --- | --- | --- |
| `CREATE_DIRECT_ENTRY` | o compilador (`base.direct_entry`), sempre que nenhuma intenção preencheu `mainEntry` | `CreateDirectEntryHandler` | `Entry` `DIRECT` com dois `Movements`: conta com `-valor` no pagamento e `+valor` no recebimento, contrapartida com o inverso; `direction` legado preenchido; datas civis gravadas ao meio-dia UTC; competência igual ao vencimento quando nula | conta e contrapartida resolvidas, no contexto e não arquivadas; **não confere o tipo do saldo** |
| `CREATE_CATEGORY_BALANCE` | `CREATE_CATEGORY`, `CREATE_SUBCATEGORY` | `CreateCategoryBalanceHandler` | `Balance` `CATEGORY` com nome aparado; aparência só se houver cor ou ícone | `validateCanCreateCategory` (`domain/categories/core`); repete o `create` de `domain/categories/infra` (`OPS-007`) |

O registro (`makeDefaultNodeActionRegistry`) tem os dois. O executor abre `prisma.$transaction` no cliente global, roda os nós na ordem topológica e devolve o mapa nó → id e os atalhos `mainEntryId`, `custodyBalanceId`, `categoryRootId` e `counterpartBalanceId`. Tipo sem handler: `UNHANDLED_NODE_ACTION`.

## Leituras de opções

| Leitura | Quando | O que consulta | Domínio |
| --- | --- | --- | --- |
| `GetOperationOptionsUseCase` | na página do modal, ao abrir | acesso por `contextMemberQueries.findSpaceAccess` (exige `canViewBalances`) | `space` |
| | | contas: `CustodyOptionsService` junta `walletQueries.listActiveWallets` (saldo pela soma do razão, `balanceAmountQueries.sumByBalance`) e `cardQueries.listActiveCards` (limite disponível pela mesma soma) em `CustodyOption`, por nome | `wallets`, `cards`, `movements` |
| | | categorias: `categoryQueries.listActiveCategoryOptions` (`EntityOption`) e `listActiveSubcategoryOptions` (`SubcategoryOption`) | `categories` |
| `GetCardInvoiceOptionsUseCase` | pela action `getCardInvoiceOptionsAction`, no passo da fatura, a cada troca de cartão ou de ano | acesso (`canViewBalances`); `CycleHorizonCalculator` (mensal, ano civil + deslocamento); `cycleQueries.findCycleRulesInWindow` (o id do cartão como `agreementId`); `CycleWindowEngine.generateWindows` com início sintético na 1ª regra e âncora no vencimento; `cycleQueries.aggregateCycleOptions` (`CREDIT`, com projetadas) → `CycleOption` (contrato antigo) | `cycles` |
| `GetCustodyOptionsUseCase` | nunca: montado na factory e sem uso | contas, como acima | `wallets`, `cards` |

- O seletor de fatura pré-escolhe a fatura que contém o vencimento informado; senão, a primeira aberta; senão, a primeira.
- A execução (`ExecuteOperationUseCase`) não lê opções: acesso (`canManageBalances`), `createOperationInputSchema(catálogo, seed).safeParse`, `compileOperationPlan`, executor com `session.contextId`. `OperationExecutionDomainError` e `CategoryDomainError` voltam com a mensagem; o resto vira mensagem genérica.
- A factory monta a própria `walletQueries` com `makeWalletQueries(balanceAmountQueries.sumByBalance)`, igual à exportada por `domain/wallets/infra/instances.ts`.

## Comportamento atual que parece estranho

Anotado na caracterização (22/12/2026). Nada foi corrigido: os specs fixam o comportamento como está. Se o redesenho mudar algum item de propósito, a mudança edita a asserção e este item.

**Destino decidido (`DEC-032`):** 1, 2, 6, 7, 8, 13 e 14 são corrigidos no redesenho; 3, 4 e 5 somem com a classificação e a subcategoria obrigatória; 9 é regra de `categories` (`BUG-008`); 10 fica até a `DIR-DB-025` ser revista; 11 e 12 são limpeza da migração.

1. **O servidor confia no `custodyType` do rascunho.** Validação e compilador rodam sem as opções, então a fatura e a recusa de "receber no cartão" dependem só do tipo declarado. Um cartão marcado como carteira aceita recebimento (o cartão fica positivo); uma carteira marcada como cartão aceita fatura. O handler também não confere o tipo. No assistente o tipo vem certo, porque o seletor de conta copia o tipo da opção.
2. **A contrapartida pode ser qualquer saldo do contexto.** O handler só confere contexto e arquivamento: um cartão no lugar da categoria é aceito e vira um lançamento carteira → cartão.
3. **Categoria sem subcategoria é aceita e lança na raiz.** O passo de subcategoria é opcional. A classificação de `domain/categories` exige subcategoria (ver `design.md`, "Categoria: classificação no passo base").
4. **Nova categoria obriga nova subcategoria, de dois jeitos diferentes.** No assistente, `CREATE_CATEGORY` ativa `CREATE_SUBCATEGORY` e ela não pode ser desligada. No servidor, um payload só com `CREATE_CATEGORY` grava também uma "Nova Subcategoria" sem aparência: a intenção entra pela ativação automática, sem fatia, e o plano usa os padrões.
5. **Categoria existente sem filhas obriga criar subcategoria só no cliente.** A ativação automática depende das opções, que o servidor não tem; lá a mesma entrada cai na base sem subcategoria (item 3).
6. **A fatura não é conferida no servidor.** Qualquer data ISO em `from` vira a competência; `to`, `dueDate` e `label` só passam pela validação de formato e são descartados. O vencimento da fatura não é gravado: o lançamento guarda o vencimento informado no passo de detalhes.
7. **A competência do seed nunca chega ao servidor.** Nenhum passo base declara `base.competanceDate`, e a poda do assistente o remove quando a fatura está inativa. O servidor aceita a competência na base se ela vier (spec de execução). O passo da fatura grava `base.competanceDate` além da fatia, e o compilador sobrepõe com `from` de qualquer jeito.
8. **O passo de natureza só é pulado pelo seed**, mesmo com a natureza já no rascunho. O vencimento padrão no cliente vem de `new Date().toISOString()` (UTC: depois das 21h em Brasília vira o dia seguinte). _(Cliente, sem spec.)_
9. **Nome de categoria repetido é aceito**: duas raízes com o mesmo nome no mesmo contexto (regra de `domain/categories`, não de `operations`).
10. **`Movement.direction` (legado) continua sendo gravado** junto do sinal (`DIR-DB-025`).
11. **Código sem uso:** `findClosestActiveStep` (só no spec antigo), `GetCustodyOptionsUseCase`, `DISABLED_OPERATION_INTENTS` (vazio) e `BASE_ONLY_OPERATION_CATALOG` (é o catálogo completo).
12. **`addIntent` e `removeIntent`** (`context.tsx`) usam `lookups` sem tê-lo nas dependências do `useCallback`. _(Cliente, sem spec.)_
13. **As mensagens do schema composto chegam ao usuário como estão**, com a chave técnica: `A intenção "CHOOSE_CARD_INVOICE" não satisfaz a condição necessária dos dados atuais`, `A fatia "CREATE_SUBCATEGORY" não pode ser enviada sem estar listada em intents`.
14. **A action devolve `err.message` de exceção inesperada** (`DIR-APP-003`, na allowlist).

## Specs de caracterização

| Spec | Casos | Cobre |
| --- | --- | --- |
| `application/steps/interpreter.characterization.spec.ts` | 23 | o catálogo; passos ativos, ofertas por passo e intenções disponíveis na base e em cada combinação (nova subcategoria, nova categoria, fatura, fatura + nova subcategoria, fatura + nova categoria); ativação automática com e sem as opções; revogação da fatura |
| `application/plan/compiler.characterization.spec.ts` | 21 | o plano (nós, `dependsOn`, ponteiros, ordem) de cada combinação; padrões de rascunho incompleto; competência da fatura; ordem das intenções |
| `infra/executors/operation-plan-prisma.executor.characterization.integration.spec.ts` | 19 | o que o use case de execução grava no banco (seed `card-fixtures`): carteira (pagar, receber), cartão com e sem fatura escolhida (a fatura vem do use case de opções), categoria e subcategoria criadas, o que o servidor aceita sem conferir e as recusas |

- Rodam com Vitest: os dois primeiros em `npm test` (`test:unit`), o terceiro em `npm run test:integration`. `test:legacy` exclui `*characterization*` do glob de `modules/`.
- O spec de execução roda numa transação sempre desfeita. Como o executor abre a transação no `prisma` global, o spec redireciona `prisma.$transaction` para a transação do teste com `vi.mock`, sem mudar o código.
- Na migração, as asserções são o contrato, não os imports: os specs mudam de lugar e de import junto com o código.

## O que já é bom

- O interpretador e o compilador são puros e têm specs (`interpreter.spec.ts`, `compiler.spec.ts`, `summary.spec.ts`).
- O executor já trabalha por handlers, um por tipo de nó, dentro de uma transação.
- A revisão já é declarativa: cada intenção devolve linhas tipadas (`money`, `date`, `text`), e um renderizador desenha todas.
- A abertura já é por rota (`operationHref`, `@modal`), de qualquer tela, sem importar UI.
