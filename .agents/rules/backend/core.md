# Diretrizes de Núcleo (`models/` e `core/`)

Nível: **contratos e regra pura** de cada domínio, em `domain/<entidade>/models/` e `domain/<entidade>/core/`. Os fatos de negócio que essas regras implementam estão em `business/domain.md`.

Prefixo `DIR-CORE` (as regras de negócio usam `DIR-DOM`).

## [DIR-CORE-001] `models/` só com schemas Zod e tipos inferidos

- **Escopo:** `domain/*/models/*.schema.ts`
- **Invariante:** `models/` contém exclusivamente schemas Zod e tipos inferidos (`z.infer`), sem lógica de negócio, sem classes e sem dependência de Prisma, Next ou APIs do Node.
- **Gatilho (WHEN):** Ao definir entradas, saídas, filtros ou projeções compartilhadas entre features, use cases, infra e UI.
- **Ação obrigatória (THEN):** Declarar o schema Zod como fonte de verdade e exportar o tipo com `export type X = z.infer<typeof XSchema>`. Schemas por operação (`Create`, `Update`) ficam em `features/*/schemas/`, derivados do schema base (`DIR-FE-010`).
- **Antipadrão (NEVER):** Cálculo, validação com I/O ou classes com getters em `models/`; `interface`/`type` manual espelhando um schema existente; importar `@prisma/*`, `prisma/generated` ou `next/*` em `models/`.
- **Por quê:** Contrato único entre as camadas, sem dessincronização entre validação em runtime e tipo estático.
- **Verificação:** grep em `check:rules` bloqueando `@prisma/`, `prisma/generated` e `next/` em `domain/*/models/**` (fase 0).
- **Status:** confirmada
- **Origem:** work-tracker.api `DIR-DOM-001` (12/2026)

## [DIR-CORE-002] Composição com primitivas de schema compartilhadas

- **Escopo:** `domain/*/models/*.schema.ts`, `features/*/schemas/**`, `lib/schemas/**`
- **Invariante:** Validações atômicas recorrentes (IDs positivos, paginação, datas civis, valores em centavos, parâmetros de rota) vêm de `lib/schemas/`.
- **Gatilho (WHEN):** Ao criar schema de entrada ou filtro com IDs, paginação ou formatos padrão do projeto.
- **Ação obrigatória (THEN):** Compor a partir das primitivas de `lib/schemas/` (ex.: `IdParamSchema`, `PaginationSearchParamsSchema`).
- **Antipadrão (NEVER):** Redefinir `z.number().int().positive()` ou regras de `page`/`pageSize` em cada schema.
- **Por quê:** Mensagens, coerções e limites iguais em todo o sistema.
- **Verificação:** revisão.
- **Status:** confirmada
- **Origem:** work-tracker.api `DIR-DOM-002` (12/2026)

## [DIR-CORE-003] Núcleo puro e síncrono

- **Escopo:** `domain/*/core/**/*.ts`
- **Invariante:** Todo código em `core/` (regras, cálculos, políticas, motores de ciclo) é feito de funções puras e síncronas: sem I/O, sem `async`, sem efeitos colaterais e sem ler o relógio. O domínio não recebe parâmetro que nomeie o consumidor (`scope`, `kind`, `variant`): o que varia entra como dado ou função (`DEC-026`).
- **Gatilho (WHEN):** Quando uma regra, cálculo ou validação puder ser expressa só com dados já carregados.
- **Ação obrigatória (THEN):** Extrair a lógica para `domain/<entidade>/core/`, recebendo tipos de `models/` ou primitivos. Quando a data de hoje importa, recebê-la como parâmetro. Função pura usada por um use case (plano, projeção, cálculo de janela) mora no `core` do domínio dono, nunca na pasta `use-cases/` da feature; a feature só guarda mapeamento de exibição exclusivo da tela. Os laços que montam o que o use case vai gravar (atualizações, cancelamentos, datas novas) são regra e ficam no `core`; o use case faz acesso, leitura, chamada ao `core` e gravação.
- **Antipadrão (NEVER):** `async`, `Promise`, Prisma, `fetch`, `new Date()` sem argumento ou import de `infra/`, `features/` ou `lib/server/` dentro de `core/`.
- **Por quê:** Separa decisão de negócio de orquestração e permite testes determinísticos sem mock.
- **Verificação:** grep em `check:rules` bloqueando `async`, `new Date()` e imports de `infra`/`lib/server` em `domain/*/core/**` (fase 0).
- **Status:** confirmada
- **Origem:** work-tracker.api `DIR-DOM-003` (12/2026)

## [DIR-CORE-004] `DomainError` sinaliza violação de regra no núcleo

- **Escopo:** `domain/*/core/**/*.ts`, `lib/domain-error.ts`
- **Invariante:** Violações de invariante de negócio no núcleo lançam `DomainError` (de `lib/`). A conversão para `Result<T>` é responsabilidade do use case (`DIR-APP-002`).
- **Gatilho (WHEN):** Ao detectar uma regra violada numa função pura ou política de `core/`.
- **Ação obrigatória (THEN):** `throw new DomainError("Mensagem clara de negócio")`.
- **Antipadrão (NEVER):** Retornar `Result` (`success`/`failure`) dentro de `core/`; lançar `new Error(...)` genérico para regra de negócio esperada.
- **Por quê:** A composição de funções puras fica limpa, e o use case distingue com segurança recusa de negócio de falha técnica.
- **Verificação:** specs de `core/` com `toThrow(DomainError)`.
- **Status:** confirmada
- **Origem:** work-tracker.api `DIR-DOM-004` (12/2026)

---

## [DIR-ARQ-013] Projeção de leitura por contexto no backend (View Model para componentes canônicos)

- **Escopo:** `features/*/use-cases/**`, `domain/*/infra/{repositories,mappers,fetchers}/**` e `modules/operations/**` (legado congelado, `DEC-023`).
- **Invariante:** Leituras que alimentam componentes canônicos de domínio (`DIR-FE-022`) são servidas por use case, `*Queries` (com porta própria na aplicação) e mapper de projeção próprios do contexto, devolvendo o contrato já traduzido na perspectiva da conta. O contrato é semântico, não visual: carrega o significado (natureza, rótulo no vocabulário do contexto, efeito sobre o saldo ou a dívida, se é favorável, relação com as outras contas) e nunca cor, ícone, rota ou prefixo de texto decididos para a tela (ícone e cor cadastrados pelo usuário são dado da entidade e viajam na `EntityOption`, `DIR-ARQ-015`) — nunca uma rota única delegando `scope` para a UI. A mecânica de busca comum fica num fetcher interno da `infra/`, sem porta, que não conhece contexto (recebe a busca declarada pela `*Queries`), devolve linhas cruas e nunca é chamado pela aplicação; cada `*Queries` projeta essas linhas com o mapper do seu contexto (composição, nunca herança). _(Regime: código novo obrigatório, legado em catraca.)_
- **Propriedade da query:**
  - **Módulo transversal** (ex.: `domain/movements/infra`): quando todos os contextos leem a mesma estrutura física de tabela/fundação de query (`MovementStatementPrismaFetcher`, compartilhado por `WalletStatementPrismaQueries` e `CardStatementPrismaQueries`), cada `*Queries` declarando a própria busca (`StatementSearch`: base de data e filtros por tipo) e o mapper com a própria tabela de tipos, internamente na `infra/`.
  - **Módulo consumidor** (ex.: `features/card-profile`, `features/recurrence-profile`): quando calcular ou classificar os itens depende de regras próprias daquela entidade (ex.: ciclos/parcelas). O consumidor importa do domínio dono o contrato (`domain/cycles/models`) e a mecânica (motor de janelas e o fetcher `CycleAggregationPrismaFetcher`); a projeção é dele (ex.: `RecurrenceCycleListPrismaQueries` + `RecurrenceCycleItemMapper`). O fetcher com SQL cru mora em `infra/repositories/` (`DIR-ARQ-011`).
- **Gatilho (WHEN):** Ao criar ou estender uma consulta de leitura que alimenta um componente canônico compartilhado entre contextos diferentes.
- **Ação obrigatória (THEN):** Criar use case, `*Queries` com porta própria (e seu schema de filtro) e mapper de projeção do contexto devolvendo o contrato canônico; compor na `infra/` o fetcher comum de busca/paginação.
- **Antipadrão (NEVER):** Retornar um dado "neutro" de uma rota única e passar `scope` para a UI decidir rótulos, sinais ou subtítulos; usar herança (`extends Base*Queries`) entre queries de contextos diferentes; dar porta ao fetcher ou chamá-lo da aplicação; indexar tabelas centrais por uma chave de contexto (`scope`) que obrigue editá-las a cada contexto novo; concentrar regras de entidades consumidoras dentro de um módulo transversal transformando-o em módulo-deus.
- **Por quê:** Aproveita o lado Query do CQRS, mantém o componente canônico fechado para modificação quando surgem novos contextos (`DIR-FE-021`) e isola regras de filtragem e perspectiva no backend.
- **Legado que viola:** nenhum conhecido — ver a seção `DIR-ARQ-013` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Verificação:** revisão — Projeção por contexto e composição na infra. Estado: revisão.
- **Status:** confirmada
- **Origem:** Piloto de contrato (`installment-profile`) e análise de `movements` / `cycles` (12/2026)
- **Implementa:** `DIR-UX-010`

## [DIR-ARQ-015] Leitura de entidade: identidade comum (`EntityOption`) e dois níveis (`XSummary` → `XDetails`)

- **Escopo:** `types/entity.types.ts`, `domain/*/models/**`, `domain/*/infra/repositories/*-prisma.queries.ts`, `domain/*/infra/mappers/**`; e `modules/operations/**` (legado congelado, `DEC-023`).
- **Invariante:** Toda entidade de domínio é lida por uma identidade comum a todas, `EntityOption`, e por no máximo dois níveis próprios, com nomes fixos. Cada formato estende o anterior: acrescenta campos, nunca renomeia nem remove. _(Regime: código novo obrigatório, legado em catraca.)_

  | Formato | Pergunta que responde | Conteúdo | Quem usa |
  | --- | --- | --- | --- |
  | `EntityOption` (um só, comum) | Quem é? | `id: number`, `name: string`, `icon: string \| null`, `color: string \| null` | referências a outra entidade (`DIR-ARQ-016`) e seletores que só mostram identidade |
  | `XSummary` (por entidade) | Como está? | `EntityOption` + valor, situação, datas, `isArchived` e referências | linha da lista, gaveta do item e seletor que mostra valor |
  | `XDetails` (por entidade) | O que mais há sobre ela? | `XSummary` + o que só a página mostra | página da entidade |

  ```ts
  interface RecurrenceSummary extends EntityOption {
    amount: number
    category: EntityOption | null // referência (DIR-ARQ-016)
    // ...
  }
  interface RecurrenceDetails extends RecurrenceSummary { /* só o que a página mostra */ }
  ```

- **`EntityOption` é fechada:** não há `WalletOption`, `CardOption` etc., e nenhum campo entra nela para atender a uma tela. Precisou de mais um campo (saldo, limite, dia de fechamento), usa `XSummary`. Única extensão: `SubcategoryOption`, com `parentId` e `parentName`, porque a subcategoria não se identifica sem a categoria.
- **Aparência:** `icon` e `color` são a aparência efetiva, resolvida pelo mapper do módulo dono: a própria ou, em recorrência e parcelamento, a da categoria. Sem nenhuma das duas, nulos (carteira e cartão não cadastram aparência hoje), e a UI usa as iniciais.
- **O que encadeia é o formato, não a consulta:** cada formato tem a sua leitura. A de `EntityOption` não calcula nada e só existe no módulo que tem seletor de identidade (hoje, categoria e cartão). A lista e a busca por ID do `XSummary` passam pela mesma montagem interna, para o item ser igual nos dois caminhos.
- **Dono:** `XSummary`, `XDetails` e todas as leituras são do módulo da entidade; quem precisa deles importa o tipo de `@/domain/<x>/models` e pede os dados às leituras do módulo dono. Exceção, só para referência (`DIR-ARQ-016`): a origem pode trazer a identidade do destino por junção na própria leitura. Valor, saldo, limite e situação de outra entidade nunca vêm por junção.
- **Seletor que mistura entidades** (meio de pagamento = carteira + cartão): formato próprio de quem consome, montado na aplicação a partir dos `XSummary` dos módulos donos, sem consulta nem cálculo próprios (referência: `CustodyOptionsService`, em `operations`). Não é um nível.
- **Fora da regra:** itens que são projeção por contexto, e não entidade com cadastro próprio (lançamento do extrato, ciclo), mantêm o contrato e os nomes da `DIR-ARQ-013` (`MovementListItem`, `CycleListItem`). Formatos de formulário e de escrita também ficam fora.
- **Gatilho (WHEN):** Ao criar uma leitura de entidade, acrescentar campo a uma existente ou precisar de dados de uma entidade em outro módulo.
- **Ação obrigatória (THEN):** Escolher o formato pela pergunta da tabela; declarar `XSummary` como extensão de `EntityOption` e `XDetails` como extensão de `XSummary` (`Schema.extend` ou `interface extends`); criar o nível só quando houver quem use (reserva sem página não tem `ReserveDetails`).
- **Antipadrão (NEVER):** Tipo de identidade por entidade (`WalletOption`, `*OptionDTO`) ou outro nome para um nível (`*Profile`, `*ListItem`, `*BasicInfo`); o mesmo dado com nomes diferentes entre formatos (`amount`/`currentBalance`, `id`/`balanceId`, `name`/`description`); campo opcional em `EntityOption`; consultar o banco para listar outra entidade ou repetir o cálculo dela em vez de usar a leitura do módulo dono; classe ou consulta genérica para os níveis.
- **Por quê:** Quem lê o código sabe pelo nome o que vem e quanto custa; a tela que recebe um formato aceita o seguinte sem conversão; o cálculo de saldo ou limite existe em um lugar só; como a identidade é de todas as entidades, um seletor não consegue engordá-la.
- **Legado que viola:** nenhum conhecido.
- **Verificação:** revisão — Formato, extensão e dono de cada leitura. Estado: revisão.
- **Status:** confirmada
- **Origem:** Padrão de vínculos entre entidades (12/2026)

## [DIR-ARQ-016] Referência a outra entidade é sempre uma `EntityOption`, dentro do item de origem

- **Escopo:** `domain/*/models/**`, `domain/*/infra/repositories/*-prisma.queries.ts`, `domain/*/infra/mappers/**` e `modules/operations/**` (legado congelado, `DEC-023`).
- **Invariante:** Quando um item aponta para outra entidade, ele carrega a `EntityOption` dela (`DIR-ARQ-015`), nunca o `XSummary` nem um formato próprio. A referência não é um nível: os níveis dizem quanto se sabe **de uma** entidade; a referência liga **duas**. Pertence ao contrato da origem, é derivada do que já está gravado e o destino não sabe que é referenciado. _(Regime: código novo obrigatório, legado em catraca.)_
- **Duas formas:**
  - **Campo nomeado**, quando a origem é uma entidade (`XSummary`) e o tipo do destino é sempre o mesmo: campo com o nome do papel, do tipo `EntityOption` (ou `SubcategoryOption`), nulo quando não houver. O significado está no nome do campo.

    ```ts
    interface RecurrenceSummary extends EntityOption {
      category: EntityOption | null
      // ...
    }
    interface InstallmentSummary extends EntityOption {
      category: EntityOption | null
      card: EntityOption | null
      // ...
    }
    ```

  - **Lista `links`**, quando a origem é um item de contrato canônico (`DIR-ARQ-013`: lançamento, ciclo), em que o tipo e a quantidade de destinos mudam a cada item. Cada entrada traz o tipo do destino, o rótulo da relação já resolvido pelo mapper do contexto, a `EntityOption` e, quando o destino é um ciclo específico (uma fatura), o `period` dele. Traz todas as entidades ligadas, exceto a que está aberta, mesmo as que não têm página: quem sabe se há página é a UI.

    ```ts
    links: [
      {
        type: "CREDIT",
        label: "Fatura",
        target: { id: 7, name: "Nubank", icon: null, color: null },
        period: { from: "2026-11-04", to: "2026-12-03" },
      },
      {
        type: "CATEGORY",
        label: "Categoria",
        target: { id: 31, name: "Mercado", icon: "cart", color: "#1D9E75" },
        period: null,
      },
    ]
    ```

- **`period`:** sai da data de competência do lançamento (`DIR-DB-041`) com o `CycleWindowEngine`, que só faz conta de datas. Custa uma consulta a mais por página do extrato, com os contratos e as regras das contas que aparecem nela. Nunca usa o `CycleAggregationPrismaFetcher`: o vínculo precisa saber qual é o ciclo, não quanto ele vale. Só se calcula para destino cuja página abre num ciclo. Se o ciclo não for encontrado, `period` é nulo.
- **Gatilho (WHEN):** Ao fazer uma leitura devolver dados de outra entidade junto com o item.
- **Ação obrigatória (THEN):** Escolher a forma (campo nomeado ou `links`); preencher na mesma leitura da origem, por junção, sem uma consulta por item; devolver só identidade. O rótulo só promete o que o dado entrega: sem `period`, é "Cartão", não "Fatura". Quem quer o estado do destino abre a página dele.
- **Antipadrão (NEVER):** Criar `XLink` como nível da entidade; `links` genérico em `XSummary`; `navigable` ou outra decisão de navegação no contrato; referência com saldo, situação ou outro `XSummary` aninhado; somar lançamentos, ou consultar contrato por contrato, para achar o `period`; rota, `href` ou componente no contrato; tabela ou coluna para guardar o vínculo; enum de relação traduzido para texto na UI.
- **Por quê:** O item fica leve e sem aninhamento (um resumo nunca puxa outro); uma relação nova muda só a origem; a UI do vínculo não precisa conhecer as regras entre entidades.
- **Legado que viola:** _sem legado conhecido._ Referência: `types/account-link.types.ts` (contrato) e `domain/movements/infra/repositories/link-periods.ts` (`period`).
- **Verificação:** revisão — Referências só como `EntityOption` e sem rota no contrato. Estado: revisão.
- **Status:** confirmada
- **Origem:** Padrão de vínculos entre entidades (12/2026)
- **Implementa:** `DIR-UX-013`
