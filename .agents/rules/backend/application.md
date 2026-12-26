# Diretrizes de Aplicação (use cases e factory)

Nível: **orquestração** de cada feature: `features/<feature>/use-cases/` e `features/<feature>/factory.ts`.

## [DIR-APP-001] Use cases funcionais atômicos (`make*`) com `Deps` tipadas por `models/`

- **Escopo:** `features/*/use-cases/*.use-case.ts`
- **Invariante:** Cada use case é atômico (uma ação por arquivo) e é uma função construtora `make<Verbo><Entidade>(deps)` que devolve a função de execução. `deps` é um tipo local `<Verbo><Entidade>Deps` que lista só as funções consumidas, com assinaturas escritas com tipos de `domain/*/models` e primitivos.
- **Gatilho (WHEN):** Ao criar ou refatorar um use case.
- **Ação obrigatória (THEN):** Nomear o arquivo `<verbo>-<entidade>.use-case.ts`, exportar `make<Verbo><Entidade>(deps)` e tipar `deps` à mão, só com o que é usado (ex.: `findByIdAndContextId: (id: number, contextId: number) => Promise<WalletEntity | null>`).
- **Antipadrão (NEVER):** Classe com `constructor` para use case sem estado; injetar o repositório inteiro quando o fluxo usa um ou dois métodos; importar qualquer coisa de `domain/*/infra` no use case, nem mesmo `import type`; um use case chamar outro.
- **Por quê:** Segregação de interfaces sem arquivos de interface, testes com funções inline e use case que não sabe que existe Prisma. Se o repositório mudar e deixar de bater com as `Deps`, o erro de tipo aparece na factory, que é onde as pontas se encontram.
- **Verificação:** lint bloqueando `@/domain/*/infra/**` em `features/*/use-cases/**` (fase 0); spec co-localizado com fakes inline (`DIR-TEST-001`).
- **Status:** confirmada
- **Origem:** work-tracker.api `DIR-APP-001`, adaptada (12/2026), `DEC-004`

## [DIR-APP-002] Taxonomia de verbos e fronteira do `Result<T>`

- **Escopo:** `features/*/use-cases/*.use-case.ts`
- **Invariante:** Todo use case retorna explicitamente `Promise<Result<T>>`. `DomainError` vira `failure(err.message)`. Erro inesperado é capturado, registrado com `console.error` no servidor e devolvido como `failure` com mensagem genérica, nunca com `error.message`; essa captura é feita pelo helper da `DIR-APP-003`. Os nomes seguem taxonomia fixa: `list*` (coleção paginada), `get*` (leitura pontual ou perfil) e verbos de intenção de negócio para escrita (`create*`, `update*`, `archive*`, `restore*`, `adjust*`, `settle*` etc.).
- **Gatilho (WHEN):** Ao nomear um use case ou implementar seu retorno e tratamento de erro.
- **Ação obrigatória (THEN):** Declarar o tipo de retorno, deixar o helper converter `DomainError` e erro inesperado, e reservar verbos de persistência (`find*`, `save*`, `insert*`, `sum*`, `count*`) para `domain/*/infra`.
- **Antipadrão (NEVER):** Verbos genéricos na aplicação (`fetch*`, `retrieve*`, `remove*`, `handle*`); `failure(error.message)` para erro inesperado; deixar `DomainError` escapar sem conversão.
- **Por quê:** `failure` tem forma única para a UI, mensagens técnicas não vazam, e a nomenclatura é previsível para pessoas e agentes.
- **Verificação:** tipagem (retorno explícito) e `check:rules` (`DIR-APP-002/failure-raw-error-message`, `/use-case-implicit-return`).
- **Status:** confirmada
- **Implementa:** `DIR-UX-006`
- **Origem:** work-tracker.api `DIR-APP-002`, adaptada à decisão de capturar erros inesperados (12/2026), `DEC-006`

## [DIR-APP-003] Concerns transversais via helper `runWithSpaceAccess`

- **Escopo:** `features/*/use-cases/*.use-case.ts`, `lib/server/run-with-space-access.ts`
- **Invariante:** O acesso ao espaço é uma leitura do domínio `space`, não uma feature: `findSpaceAccess(contextId, partyId)` em `domain/space/infra` devolve as permissões derivadas do papel por uma regra pura de `domain/space/core`, ou `null` para quem não é membro ativo do espaço. O bloco repetido de todo use case com acesso ao espaço (checar acesso, checar permissão, registrar acesso negado com `console.warn` no formato `[NomeUseCase] ... partyId=…, contextId=…`, converter `DomainError` e capturar erro inesperado com mensagem genérica) está num único helper, composto no use case. **Não encontrado:** uma leitura por id devolve `success(null)` quando o registro não existe; `failure` fica para acesso negado e falha técnica. A page chama `notFound()` para `null` e mostra `ErrorView` para `failure`, inclusive em modal (`DIR-FE-002`).
- **Gatilho (WHEN):** Ao implementar um use case que exige acesso ao espaço ou permissão.
- **Ação obrigatória (THEN):** Envolver o corpo do use case com `runWithSpaceAccess(session, { useCase, permission, deniedMessage }, fn)`, recebendo `findSpaceAccess` pelas `Deps` (injetado pela factory a partir de `domain/space/infra/instances.ts`), e escrever no corpo só a regra de negócio. O helper tipa essa função de forma estrutural, sem importar `domain/`.
- **Antipadrão (NEVER):** Copiar a busca de acesso + `console.warn` + `try/catch` em cada use case; criar uma feature ou use case só para buscar o acesso; registrar acesso negado sem `partyId` e `contextId`.
- **Por quê:** Remove o maior bloco de boilerplate do backend e deixa segurança e tratamento de erro idênticos em todo o sistema.
- **Verificação:** revisão; `check:rules` sinalizando `try {` e `console.warn` manual em `features/*/use-cases/**` (fase 0).
- **Status:** confirmada
- **Implementa:** `DIR-DOM-006`
- **Origem:** work-tracker.api `DIR-APP-003`; absorve `DIR-ARQ-004`, `DIR-ARQ-005` e `DIR-ARQ-006` para o código novo (12/2026)

## [DIR-APP-004] Transação por port funcional, sem tipos do Prisma

- **Escopo:** `features/*/use-cases/*.use-case.ts`, `types/transaction.types.ts`, `lib/server/run-in-transaction.ts`, `domain/*/infra/instances.ts`
- **Invariante:** Escritas atômicas usam o port `RunInTransaction<TTx>` (de `types/`), recebido nas `Deps`. O use case declara um tipo local com as funções que precisam rodar dentro da transação (ex.: `SettleCycleTx`) e recebe essas funções já ligadas a ela no callback. O tipo do cliente de transação do Prisma só aparece em `lib/server/run-in-transaction.ts` (`makeRunInTransaction`) e em `domain/*/infra`.
- **Gatilho (WHEN):** Ao implementar escrita que altera mais de uma tabela ou exige atomicidade.
- **Ação obrigatória (THEN):** Declarar `runInTransaction: RunInTransaction<XTx>` nas `Deps`, executar as escritas dependentes só pelo objeto `tx` recebido e lançar `DomainError` dentro do callback para desfazer a transação. Na factory, montar o port com `makeRunInTransaction((client) => ({ ...funções de bind<Entidade>Repository(client) }))`; operação longa passa `{ maxWait, timeout }` como segundo argumento. A factory nunca importa `lib/server/prisma` (o cliente é o padrão de `makeRunInTransaction`).
- **Antipadrão (NEVER):** `Prisma.TransactionClient` ou qualquer tipo do Prisma em use case; `prisma.$transaction` fora de `lib/server/`; escrever fora do `tx` dentro de um fluxo transacional; retornar `failure(...)` de dentro do callback; transação implícita via `AsyncLocalStorage`.
- **Por quê:** A atomicidade fica explícita no fluxo de aplicação, sem acoplar o use case ao ORM, e o teste usa um fake trivial: `runInTransaction: (work) => work(fakeTx)`.
- **Verificação:** lint bloqueando `@prisma/*` e `prisma/generated` em `features/*/use-cases/**` (fase 0); `check:rules` (`factory-imports-prisma-client`: `features/*/factory.ts` não importa `lib/server/prisma`); specs dos fluxos multi-escrita.
- **Status:** confirmada
- **Origem:** work-tracker.api `DIR-APP-004`, adaptada; substitui o UoW de `DIR-ARQ-003` no código novo (12/2026), `DEC-005`

## [DIR-APP-005] `factory.ts` como composition root e porta de entrada da feature

- **Escopo:** `features/*/factory.ts`
- **Invariante:** Cada feature com servidor tem um `factory.ts`, que é o único contato entre a camada de aplicação e actions/pages. Ele importa as instâncias de `domain/*/infra/instances.ts` (e as funções de outras factories, `DIR-ARQ-020`), extrai os métodos, compõe os `make*` e expõe funções prontas nomeadas `<verbo><Entidade>`.
- **Gatilho (WHEN):** Ao conectar um use case à infraestrutura ou expô-lo para actions e pages.
- **Ação obrigatória (THEN):** `import "server-only"` na primeira linha; `export const archiveWallet = makeArchiveWallet({ findByIdAndContextId: walletRepository.findByIdAndContextId, ... })`. Para desenvolver a tela antes do backend, trocar aqui as `Deps` por funções fake, marcadas com `// TODO(dev-mock)`, nunca no use case nem na action.
- **Antipadrão (NEVER):** Instanciar repositório ou queries na factory (usar `instances.ts`, `DIR-INFRA-003`); obrigar o chamador a fazer `makeX(...)(...)` ou `.execute(...)`; regra de negócio na factory; deixar fake de desenvolvimento em código que vai para produção.
- **Por quê:** Cada feature tem uma porta previsível; trocar implementação, mockar a tela ou injetar uma capacidade nova acontece num lugar só, sem mexer em actions, pages ou views.
- **Verificação:** `check:rules` exigindo `server-only` em `features/*/factory.ts` e bloqueando `new *Repository`/`new *Queries` fora de `instances.ts` (fase 0).
- **Status:** confirmada
- **Origem:** work-tracker.api `DIR-INFRA-003`, adaptada para factory por feature (12/2026), `DEC-003`

## [DIR-APP-006] Leitura usada por várias telas

- **Escopo:** `features/*/use-cases/**`, `features/*/factory.ts`
- **Invariante:** Uma leitura usada por mais de uma tela é composta na própria feature de cada tela quando é só consulta mais checagem de acesso. Quando tem regra de acesso ou de negócio própria, vira uma feature de capacidade (só `factory.ts` e `use-cases/`, sem UI), injetada nas telas pela factory.
- **Gatilho (WHEN):** Ao perceber que duas telas precisam do mesmo dado.
- **Ação obrigatória (THEN):** Aplicar o critério acima; a parte pura de uma orquestração compartilhada vai para `domain/*/core`. Duas coisas repetidas entre features são aceitas e não se extraem (`DEC-029`): (1) a leitura trivial, isto é, acesso, busca e "não encontrado" em torno de uma consulta única (`get-card`, `get-recurrence`, `get-installment`, o extrato de carteira e o de cartão); (2) a cola de transação em torno de um plano puro do `core` (abrir a transação, ler, chamar o plano, gravar), como nos ajustes de limite, prazos e valor.
- **Antipadrão (NEVER):** Uma feature de tela importar o use case de outra tela; criar use case que chama outro use case para reaproveitar fluxo; extrair a leitura trivial ou a cola de transação para um use case ou helper comum só para tirar a repetição (a regra repetida é que vai para o `core`).
- **Por quê:** Evita dependência entre telas sem forçar uma capacidade para toda consulta trivial.
- **Verificação:** revisão.
- **Status:** confirmada
- **Origem:** Planejamento da refatoração (12/2026)
