# Desenho de `operations`

Desenho aprovado em 22/12/2026 (`DEC-030`, `DEC-031`). O critério de avaliação são as propriedades de `properties.md`, nunca uma lista de casos. O escopo da primeira etapa é o comportamento atual: lançamentos em carteiras e cartões, escolha da fatura no cartão e categoria escolhida ou criada no caminho.

## Visão geral

- **`domain/operations`** é o domínio do topo: o que uma operação é (rascunho, plano), o motor genérico e as regras de cada intenção. Pode importar `models` e `core` de qualquer domínio; nenhum domínio importa `operations`.
- **`features/record-operation`** é a anfitriã: executa, carrega as opções iniciais, tem os passos base e a moldura. Tamanho fixo.
- **`features/operation-<intenção>`** é uma extensão do assistente: a apresentação de uma intenção, os passos dela e as leituras próprias. Uma por intenção.
- **A rota em `app/`** é o único ponto que junta a anfitriã com as extensões.
- **As intenções compõem os donos.** Nada que tem dono é reimplementado em `operations` (`DEC-031`).

## Estrutura

```
domain/operations/
├── models/   rascunho, fatia base, plano (nós, ponteiros, portas), seed
├── core/
│   ├── pointers.ts        ponteiros do rascunho (conta, categoria, contrapartida...)
│   ├── schema.ts          schema do rascunho montado a partir das regras
│   ├── compiler.ts        rascunho → plano (ordem topológica)
│   ├── execute-plan.ts    chama o handler do tipo de cada nó (handlers injetados)
│   ├── flow.ts            interpretador: passos ativos, ofertas, ativação automática
│   ├── summary.ts         dados da revisão da base
│   ├── bases/<base>.ts         de onde a operação parte: o que pede e o que grava + registro (index.ts)
│   └── intents/<intenção>.ts   regra de cada intenção + registro (index.ts)
└── ui/
    ├── extension.types.ts contrato entre a anfitriã e as extensões
    ├── frame/             moldura do assistente (desktop: modal; mobile: passos)
    ├── review/            desenho da revisão
    └── href.ts            operationHref

features/record-operation/
├── factory.ts      acesso, opções iniciais, handlers (tipo de nó → escrita do dono)
├── use-cases/      executar, opções iniciais
├── actions/
├── schemas/        seed da URL
├── blocks/steps/   passos base: conta, valor, detalhes, categoria (classificação)
├── view/           recebe as extensões por props
└── hooks/          rascunho

features/operation-<intenção>/
├── presentation.ts   fluxo, oferta, passos, resumo
├── blocks/steps/<passo>/   desktop/mobile só onde diferem
├── use-cases/ · actions/ · factory.ts   leituras próprias, se houver

app/(private)/@modal/(.)operations/new/
├── page.tsx        servidor: sessão, seed, opções iniciais
└── wizard.tsx      "use client": importa a anfitriã e as extensões e monta a lista
```

`wizard.tsx` existe porque uma página de servidor não pode passar componentes e funções como props para um componente de cliente.

## Contratos

### Rascunho e plano (`domain/operations/models`)

```ts
type OperationDraft = {
  kind?: { key: BaseKey; slice };   // a base; ausente é o lançamento simples
  nature: "PAY" | "RECEIVE";
  base: BaseSlice;                 // conta, valor, datas, descrição, classificação
  intents: Partial<IntentSlices>;  // uma fatia por intenção ativa
};

type PlanNode = {
  id: string;
  action: NodeAction;
  contextId?: number;              // padrão: o espaço da operação
  input: unknown;
  refs: Record<string, EntityRef>;
};
type EntityRef = { kind: "existing"; id: number } | { kind: "node"; nodeId: string; port?: string };
```

### Base (`domain/operations/core/bases/<base>.ts`, `DEC-034`)

A base é de onde a operação parte; a intenção é o que a complementa. São duas: `SIMPLE` (lançamento simples) e `PAY_CYCLE` (liquidar ciclo).

```ts
interface OperationBase<K extends string, S> {
  key: K;
  slice: z.ZodType<S>;             // o que só ela guarda, em `kind.slice`
  seed?: z.ZodType;                // o que o endereço traz (`kind={"key","slice"}` em JSON); sem ele, não abre por endereço
  parts: BasePart[];               // "entry" | "classification" | "description" | "account": o resto não é pedido, mostrado nem gravado
  acceptsAccount?(kind, slice): boolean;
  refusesFutureDate?: string;
  plan(ctx: PlanContext, slice: S): void;
}
```

Cada intenção diz em quais bases entra (`IntentRule.bases`; sem o campo, só no lançamento simples). A fatura (`CHOOSE_CARD_INVOICE`) entra nas duas. Numa base onde ela não entra, a intenção não é oferecida nem ativada, e o servidor recusa a fatia. Uma base que não existe é recusada: nunca vira um lançamento simples.

A apresentação (`OperationBaseView`, em `ui/extension.types.ts`) traz as etapas de cada tamanho de tela, as telas que só ela tem, o cartão da revisão e `editAt`. A do lançamento simples é da anfitriã; a de liquidar vem de `features/operation-pay-cycle`, ligada em `wizard.tsx`.

| Base | Computador | Celular |
| --- | --- | --- |
| Lançamento simples | descrição → valor e meio de pagamento → data, categoria e opcionais | descrição → meio de pagamento → valor → data → categoria → subcategoria → revisão |
| Liquidar ciclo | uma etapa só | meio de pagamento → valor → data → categoria (se faltar) → revisão |

O tipo (pagar ou receber) é a primeira etapa do lançamento simples quando a origem não o trouxe. Uma etapa que reúne assuntos os declara em `covers`; as intenções (`offerAt`) e a revisão (`stepId`) falam do assunto, e `stepOf` acha a etapa. Assim nenhuma extensão sabe como a base agrupa as telas.

### Regra de uma intenção (`domain/operations/core/intents/<intenção>.ts`)

```ts
interface IntentRule<K extends string, S> {
  key: K;
  slice: z.ZodType<S>;             // de preferência o schema do dono (DEC-031)
  initialSlice?: (draft: OperationDraft) => S;
  bases?: BaseKey[];               // padrão: só SIMPLE
  requires?: IntentKey[]; excludes?: IntentKey[]; implies?: IntentKey[];
  validate?: (draft: OperationDraft, slice: S) => Issue[];
  plan?: (ctx: PlanContext, slice: S) => void;   // usa o core do dono
}
export const INTENT_RULES = [/* ... */] as const;   // os tipos são inferidos daqui
```

A regra não tem texto de tela, ícone nem passo.

Uma intenção também pode assumir partes da base (`"entry" | "classification" | "description" | "account"`), com estes campos opcionais lidos por `core/base-parts.ts`:

- `replaces`: o que ela substitui. O plano não cria o nó, o schema não exige o campo, o passo some e a revisão não mostra a linha. Quem substitui a classificação ou a conta substitui o lançamento também.
- `changes`: o que ela só ajusta. Não convive com quem substitui a mesma parte.
- `acceptsAccount`: restringe os tipos de conta, além da regra da base.
- `defers`, `restores` e `startsWith`: a intenção deixa de pedir uma parte da base (`defers`) até que outra, que depende dela, a traga de volta (`restores`). Com `startsWith`, a segunda já liga junto quando o rascunho tem o que ela pede. Adiada a conta, o plano recebe `pointers.account` nulo.
- `refusesFutureDate`: a mensagem de quem só aceita data até hoje. O passo da data bloqueia os dias futuros no calendário e recusa o que for digitado; sem o campo, a data é livre. Quem grava confere de novo.

Intenções registradas:

| Intenção | O que faz | Etapas próprias |
| --- | --- | --- |
| `CHOOSE_CARD_INVOICE` | O lançamento do cartão cai na fatura escolhida | fatura |
| `CREATE_ONE_TIME` | No lugar do lançamento, cria uma conta a pagar ou a receber de vencimento único; nada é lançado até o pagamento (`DEC-035`, `DEC-039`) | nenhuma |
| `CLASSIFY_ONE_TIME` | No acordo pontual, a categoria volta a ser pedida (`DEC-039`) | nenhuma: traz de volta a da base |
| `SUGGEST_PAYMENT_METHOD` | No acordo pontual, o meio de pagamento volta a ser pedido, como sugestão (`DEC-039`) | nenhuma: traz de volta a da base |
| `STYLE_NEW_CATEGORY` | Ao criar uma categoria, pede também a cor e o ícone; sem ela, valem os padrões | nenhuma: liga as telas de aparência da classificação |

Uma intenção com `seed` pode abrir já ligada pelo endereço (`intent={"key","slice"}` em JSON), como a base com `kind`. Sem ele, ou numa base que ela não complementa, o endereço é ignorado e a operação abre sem ela.

### Extensão (`domain/operations/ui/extension.types.ts`)

```ts
interface OperationExtension<K extends IntentKey = IntentKey> {
  key: K;
  flow: {
    addSteps: StepId[];
    offerAt?: StepId[];
    offerWhen?: (draft: OperationDraft, pointers: Pointers) => boolean;
    autoActivateWhen?: (draft: OperationDraft, pointers: Pointers) => boolean;
    takesOver?: boolean;            // aparece mesmo em conflito com outra ativa; ligar esta desliga a outra
  };
  offer: { label: string; icon: LucideIcon; description?: string };
  steps: Record<StepId, { desktop?: StepComponent; mobile: StepComponent[] }>;
  replacesBaseSummary?: boolean;    // o cartão dela entra no lugar do da base na revisão
  summary?: (draft: OperationDraft) => SummaryCard | null;
}
interface StepProps {
  draft: OperationDraft;
  setBase(patch: Partial<BaseSlice>): void;
  setIntentSlice(key: IntentKey, slice: unknown): void;
  options: OperationOptions;
}
```

Uma extensão só acrescenta passos. Quem precisa de outras etapas é outra base. Três campos opcionais servem às telas próprias:

- `editAt` (na base): para onde vai o lápis da revisão no valor e na data. Aponta a tela do celular (`payment.amount`); no computador, o assistente cai no passo que a contém.
- `requireValid` (na tela): "Continuar" fica desligado enquanto o schema da tela recusa.
- `keepFieldFocus` (na tela): o `autoFocus` do campo vale ao trocar de passo; sem ele, o foco vai para a seção.

## O caminho de uma operação

1. Qualquer tela usa `operationHref(seed)` e abre a rota `@modal/(.)operations/new`.
2. A página (servidor) valida a sessão e o seed, chama as opções iniciais pela factory da anfitriã e renderiza `<OperationWizard seed options />`.
3. `wizard.tsx` (cliente) entrega à view da anfitriã a lista de extensões.
4. O hook do rascunho guarda o `OperationDraft`. A cada mudança: `computePointers` e `interpretFlow` (passos ativos, ofertas por passo, ativação automática).
5. A moldura renderiza cada passo ativo com o componente da anfitriã ou da extensão: uma seção do modal no desktop, uma página por item de `mobile[]` no mobile.
6. Ativar uma intenção grava `draft.intents[key] = initialSlice(draft)` e reinterpreta o fluxo.
7. O passo de uma extensão lê e escreve só a própria fatia; se precisa de dados, chama a própria action.
8. A revisão mostra o cartão da base e o `summary(draft)` de cada extensão ativa.
9. Executar: action → use case da anfitriã → `composeDraftSchema(INTENT_RULES).safeParse` → `compileOperation` → acesso a cada `contextId` distinto do plano → `runInTransaction(tx => executePlan(plan, handlers(tx)))` → revalidação. O servidor nunca precisa das extensões.

## Categoria: classificação no passo base

Escolher ou criar categoria e subcategoria **não é intenção**. O passo base de categoria usa o mecanismo de classificação de `domain/categories`, o mesmo de recorrências e parcelamentos:

- modelo: `category-classification.schema`;
- regra: `resolve-category-selection`, `classification-patch`;
- tela: `domain/categories/ui/blocks/category-classification/` (controles e passos de nova categoria com cor e ícone);
- escrita: `resolveSubcategoryId`, dentro da transação da operação, antes do lançamento.

Saem as intenções `CREATE_CATEGORY` e `CREATE_SUBCATEGORY`, o nó `CREATE_CATEGORY_BALANCE` e o handler duplicado (`OPS-002`, `OPS-007`).

### Conferência com a experiência atual (fase B, 22/12/2026)

Comparação do assistente de hoje (desktop e mobile) com o bloco `category-classification`. O comportamento atual está em `architecture.md` e nos specs de caracterização.

#### O que o bloco já cobre

| Experiência atual | No bloco |
| --- | --- |
| Escolher categoria existente, com busca | `CategoryPickerControl` (mobile) e `CategoryComboboxControl` (desktop) |
| Subcategoria filtrada pela categoria escolhida | `useSubcategoryList` |
| Trocar a categoria descarta a subcategoria | `selectCategoryPatch` |
| Nova categoria obriga nova subcategoria | `createCategoryPatch` cria o rascunho da subcategoria; `refineClassification` exige |
| Categoria existente sem filhas obriga criar subcategoria | o mesmo resultado pela validação: a lista vem vazia, com "Digite para criar" |
| Formulário de nova categoria no desktop: prévia ao vivo, nome, cor e ícone numa tela | `CategoryAppearanceFields` (o próprio arquivo diz que veio do `desktop-form` do assistente) |
| Nova categoria no mobile em três telas: nome → cor → ícone | `createNewEntitySteps`; desde `DEC-039`, só com a opção "Escolher cor e ícone" ligada (na operação, `STYLE_NEW_CATEGORY`; nos formulários, `APPEARANCE_OPTION`). Sem ela, resta o nome da subcategoria de uma categoria nova; no computador, nem isso: os dois nomes são digitados na etapa da descrição |
| Subcategoria nova herda a cor da categoria | `createSubcategoryPatch` e `createCategoryPatch` |
| Busca de ícone com tradução | `searchTokens` injetado (a anfitriã passa `translateIconSearchAction`, como hoje) |
| Cor e ícone padrão (`#06B6D4`, `Tag`) e nome até 50 caracteres | iguais (`category.schema`) |
| Seed com `categoryId`/`subcategoryId` | `resolveCategorySelection` monta o par a partir de um id |
| Nomes na revisão | `describeClassification` |
| Escrita na transação, antes do lançamento | `resolveSubcategoryId` |

#### O que falta

1. **Caminho dos campos.** O bloco lê e escreve `categoryId`, `newCategory`, `subcategoryId` e `newSubcategory` na raiz do formulário (`useWatch`, `setValue`, nomes dos campos e schemas dos passos). No rascunho da operação a classificação fica dentro da fatia base. Cabe por props: um prefixo de caminho opcional (ex.: `path="base"`), sem mudar quem já usa o bloco (M, porque passa por controles, hooks, passos e schemas). Alternativa sem mexer no bloco: os quatro campos ficam na raiz do rascunho. Decidir junto com o formato de `BaseSlice`.
2. **Mais de uma tela no desktop.** No desktop o bloco é uma linha com os dois campos e dois passos condicionais (nova categoria, nova subcategoria, com `when`). O contrato de passos de `design.md` tem `desktop?: StepComponent` (uma tela por passo). Não é falta do bloco: o passo base de classificação precisa aceitar uma lista também no desktop, ou a anfitriã monta esse passo fora do contrato das extensões (ligado ao ponto em aberto 1).
3. **Cor da categoria nova no mobile.** No assistente, trocar a cor da nova categoria leva a cor para a nova subcategoria. No bloco isso só acontece no desktop (`NewCategoryFields`); no mobile (`createNewEntitySteps`) a subcategoria fica com a cor do momento da criação. Cabe no bloco, igual ao desktop (P), e vale também para recorrências e parcelamentos.
4. **Variante do seletor no mobile.** O assistente usa `variant="carousel"` no mobile e `"grid"` no desktop; `CategoryPickerControl` e `SubcategoryPickerControl` não repassam `variant`. Cabe por props (P), se a variante for mantida.

#### Diferenças a aceitar

Mudam o que o usuário vê: precisam de aprovação antes da migração.

1. **Subcategoria obrigatória.** Hoje a subcategoria é opcional e o lançamento pode ir para a categoria raiz (`architecture.md`, estranheza 3, fixada no spec de execução). O bloco exige subcategoria, como recorrências e parcelamentos. É a única diferença de regra; a recomendação é aceitar, porque mantém uma classificação só no sistema (`DEC-031`). A alternativa seria uma prop `requireSubcategory` no schema e nos patches.
2. **Criar pelo campo de busca, não pela pílula.** Hoje "Nova categoria" e "Nova subcategoria" são pílulas no rodapé que trocam o passo de escolha pelos passos de criação. No bloco, cria-se digitando o nome no campo ("Criar 'x'"), e os passos de aparência entram logo depois. Consequência direta de categoria deixar de ser intenção.
3. **Desktop numa tela só para escolher.** Hoje categoria e subcategoria são dois passos com grade de cartões; no bloco, uma linha com dois campos de busca. As telas de nova categoria e nova subcategoria continuam uma cada.
4. **Revisão sem os cartões "Criar Categoria" e "Criar Subcategoria".** A categoria nova aparece no cartão da base (com o marcador de nova, via `describeClassification`), não num cartão de intenção.
5. **Textos.** Placeholders, títulos dos passos e mensagens de validação passam a ser os do bloco (ex.: "Selecione ou crie uma subcategoria").

#### Resultado

A experiência atual cabe no bloco. Ficam para a migração os itens 1 a 4 de "O que falta" (um médio, dois pequenos, um de contrato) e a aprovação das cinco diferenças, com a subcategoria obrigatória como a única que muda o que é gravado.

## A extensão da fatura

- **Regra** (`domain/operations/core/intents/choose-card-invoice.ts`): fatia `{ from, to, dueDate, label }`; exige conta de cartão; o `plan` preenche a competência do lançamento com a data da fatura, sem nó novo.
- **Feature** (`features/operation-choose-card-invoice/`): `presentation.ts` (passo da fatura; oferta nos passos conta, fatura e valor quando a conta é cartão; resumo com fatura e vencimento); `blocks/steps/invoice/` com o navegador de anos e o seletor global `components/entity-picker`, que mantém a aparência que o passo já tinha; leitura das faturas por use case, action e factory próprios. Absorve o `OPS-001`.

## Limites

- **Anfitriã:** muda só quando entra um tipo de nó novo (uma linha no registro de handlers). Intenções que só mudam campos ou reaproveitam nós não mexem nela.
- **Intenção nova:** feature `operation-*`, arquivo de regra com linha no registro e linha em `wizard.tsx`.
- **`check:rules`:**
  - extensão não importa a anfitriã nem outra extensão;
  - só `wizard.tsx` importa extensões;
  - regra de intenção não importa outra regra;
  - só factories importam infra;
  - nenhum domínio importa `domain/operations`.

## Decisões da fase B (`DEC-032`, 22/12/2026)

- **Passos base na anfitriã.** Conta, valor, detalhes e categoria (classificação) ficam em `features/record-operation`; o caso mínimo não depende de extensão.
- **Registro de handlers na factory da anfitriã**, uma linha por tipo de nó, ligando o nó à porta de escrita do dono.
- **Subcategoria obrigatória.** As cinco diferenças de "Categoria: classificação no passo base" estão aprovadas.
- **Quatro correções de comportamento**, cada uma com teste que substitui a asserção de caracterização:
  1. o servidor busca a conta e a contrapartida pelo dono e confere tipo, contexto e arquivamento (estranhezas 1 e 2 de `architecture.md`);
  2. o servidor recalcula a fatura a partir do cartão e da data, com a regra de `cycles` (estranhezas 6 e 7);
  3. o vencimento padrão é a data local, não UTC (estranheza 8);
  4. mensagens de erro em português para o usuário; chaves técnicas e `err.message` só no log (estranhezas 13 e 14).

## Resultado da prova (fase D, 22/12/2026)

Registro histórico; o que valeu no fim está em "Resultado da migração". Rota de prova `/operations-proof/new` (apagada). Tamanho em linhas (código / specs): `domain/operations` 931 / 522; anfitriã 775 / 483; extensão da fatura 238 / 49; rota 45. Donos: `movements` (modelo, `buildDirectEntry`, mapper, `createEntry`), `wallets` e `cards` (regra de conta que aceita lançamento), `cycles` (fatura como `CycleListItem`, fatura padrão, seleção na linha). Paridade com o legado em `features/record-operation/use-cases/execute-operation.parity.integration.spec.ts` (19 casos, banco real, tudo desfeito no fim).

### Os três pontos em aberto

1. **Nomes: manter `record-operation` e `operation-*`.** Nada na prova pediu outro nome; a anfitriã grava uma operação e as extensões acrescentam passos a ela.
2. **Classificação na raiz do rascunho, não dentro da base.** O bloco `category-classification` lê e escreve `categoryId`, `newCategory`, `subcategoryId` e `newSubcategory` na raiz do formulário e funciona sem mudança. O prefixo `path="base"` seria uma mudança de porte médio no bloco (todos os passos, a linha e o resumo) sem ganho: a base ficou com `{accountId, accountKind, amount, dueDate, description}`.
3. **Passo com várias telas: lista nos dois formatos.** `StepScreens = { desktop?: StepScreen[]; mobile: StepScreen[] }`; `desktop` ausente cai no mobile. A classificação tem de fato três telas no desktop (escolher, nova categoria, nova subcategoria). O quadro (`ui/frame/screen-steps.tsx`) transforma a lista em passos do `Wizard`.

### O que o desenho não resolveu ou ficou torto (ajustes propostos)

- **`DIR-ARQ-018` e o domínio de topo.** `domain/operations` importa `models` e `core` de qualquer domínio; o `check:rules` não conhecia isso. Foi aberta uma exceção em `scripts/check-rules/boundaries.ts` (`cross-domain-import`, dono `operations`). Formalizar como regra.
- **`DIR-CORE-003` proíbe `async` no core, mas `execute-plan` é do core.** `executePlan` encadeia promessas com `then`/`reduce`. Propor: ou a regra admite `async` em função que só orquestra portas injetadas, ou `execute-plan` vai para um `use-cases/` da anfitriã.
- **`cards` não é domínio-base.** Reaproveitar `cards/core/card-entry-rule` em `installments` fere a `DIR-ARQ-018`; a tentativa foi desfeita. Decidir: `cards` vira base, ou a regra sobe para um lugar comum.
- **Os ponteiros encolheram.** A contrapartida é sempre o nó de classificação; só `account`/`accountKind` importam ao fluxo. Reavaliar se `pointers` precisa existir como contrato.
- **Falta invalidar uma fatia quando a entrada muda** (a fatura quando o cartão muda). Hoje o passo da fatura trata isso com `key` por cartão. Propor um `resetOn` na declaração de fluxo.
- **Fatia inativa é `null`, não `undefined`**, porque `deepMergeWizardData` ignora `undefined`. Documentar no contrato.
- **`CycleOption` ainda é a entrada de `toCardInvoiceCycle`.** A saída própria da tabela de `cycles` fica para a migração.
- **Specs de núcleo não podem ter arquivo de apoio** (`DIR-TEST-002` exige spec irmão para todo arquivo do core); as fixtures ficaram repetidas em cada spec.
- **A data civil gravada é `T12:00:00Z`**, igual ao legado; vale registrar como regra.

### Diferenças da paridade com o legado

Permitidas: subcategoria obrigatória (só a categoria, ou só a nova categoria, é recusada; não cria mais "Nova Subcategoria" sozinha); fatura recalculada pelo servidor (fatura inventada é recusada e a competência é sempre o início real do ciclo); conta conferida pelo dono (cartão marcado como carteira e cartão como contrapartida são recusados). Também mudam: a competência da base deixa de existir (era inalcançável na tela, estranheza 7); receber em cartão e fatura em carteira são recusados em português, sem chave técnica; vencimento padrão é a data local; subcategoria arquivada devolve a mensagem do dono das categorias.

### Reaproveitar na migração × refazer

- **Reaproveitar:** os donos (`movements`, `wallets`, `cards`, `cycles`), o núcleo de `domain/operations` (`compiler`, `schema`, `flow`, `summary`, `pointers`), `makeNodeHandlers` e a factory com o registro, o passo da fatura e os specs de paridade.
- **Refazer:** a exceção no `check:rules` (vira regra), `execute-plan` conforme a decisão sobre `async` no core, a saída própria de `CycleOption`, o link temporário e a rota de prova.
- **Não validado nesta prova:** o fluxo em tela, desktop e mobile (sem navegador no ambiente; só se confirmou que a rota compila e redireciona para `/login` sem sessão).

## Resultado da migração (fase E, 26/12/2026)

- **Rota real.** `/operations/new` usa a anfitriã e as extensões; a rota de prova, a tela de testes (`/operations/playground`) e `modules/operations` saíram.
- **Passo da fatura.** Voltou a usar o `EntityPicker` em vez da linha de ciclo com seleção: a linha mudava a aparência da tela, e uma migração não muda o que o usuário vê sem aprovação.
- **`CycleOption` saiu.** `toCardInvoiceCycle` recebe a linha agregada de `cycles` (`AggregatedCycleRow`) e devolve um `CycleListItem`.
- **Domínio do topo** está na `DIR-ARQ-018`; extensões e ponto de composição, na `DIR-FE-028`; as duas com checagem.
- **`execute-plan` fica no core**, encadeando promessas sem `async`: só orquestra portas recebidas, sem I/O próprio.
- **Regra de conta de `cards`** continua em `cards`; tornar `cards` domínio base só se justifica se a segunda etapa precisar dela em `installments`.
- **Fatia inativa é `null`** no rascunho, porque a mescla do assistente ignora `undefined`.
- **Falta** um `resetOn` na declaração de fluxo, para invalidar uma fatia quando a entrada dela muda; hoje o passo da fatura resolve com `key` por cartão. Entra quando a segunda intenção precisar.

## Em aberto

1. Fora da primeira etapa: continuar uma operação depois ou por outra pessoa (Q-13), regra de baixa entre espaços (`OPS-006`), planos com mais de um espaço de fato. O contrato não impede nenhum deles.
