# Arquitetura atual de `operations`

Leitura do código em 18/12/2026. Descreve como o módulo funciona hoje, não como deveria ficar. Partes ainda não levantadas estão na fase B de `plan.md`.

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

## O que já é bom

- O interpretador e o compilador são puros e têm specs (`interpreter.spec.ts`, `compiler.spec.ts`, `summary.spec.ts`).
- O executor já trabalha por handlers, um por tipo de nó, dentro de uma transação.
- A revisão já é declarativa: cada intenção devolve linhas tipadas (`money`, `date`, `text`), e um renderizador desenha todas.
- A abertura já é por rota (`operationHref`, `@modal`), de qualquer tela, sem importar UI.
