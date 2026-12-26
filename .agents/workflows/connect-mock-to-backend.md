# Conectar mock ao backend

Leia quando: uma ou mais funções da `factory.ts` de uma feature devolvem mock (com ou sem UI pronta), ou uma tela/rota usa dados mockados (action mockada, fallback `MOCK_*`) e precisa ser ligada ao backend real.
Não se aplica a: criar feature nova do zero ou só ajustes visuais. Não se aplica a `modules/operations`: congelado até o redesenho (`DEC-023`; use `.agents/backlog/operations/inbox.md`).

> Atualizado para a estrutura `domain/` + `features/` em 22/12/2026. Ainda não executado nesta forma.

## Antes de começar

- Ler `.agents/rules/README.md` (índice e qual conjunto vale para cada caminho), `.agents/rules/architecture.md`, `.agents/rules/backend/`, `.agents/rules/frontend/` (se houver UI pronta) e `.agents/rules/database/` (se houver escrita no ledger ou SQL cru).
- **Identificar a origem:**
  - **Contrato na factory (padrão):** os tipos de leitura estão em `domain/<entidade>/models/`, os schemas de entrada em `features/<f>/schemas/`, e `features/<f>/factory.ts` exporta funções com a assinatura final `(session, input) => Promise<Result<T>>` devolvendo o mock de `features/<f>/mocks.ts` (saída de `define-screen-contract.md`). O frontend pode nem existir ainda.
  - **Tela com mock na UI:** mapear o que é mock (`mocked: true`, toast de simulação, fallback `MOCK_*`) e o que já existe (rota, action, hook, use cases, views `vw_*`); seguir também a seção "Tela com mock na UI" abaixo.
- Não carregar `business/domain.md` nem `business/ux.md` inteiros: quando uma regra tocada tiver `Implementa: DIR-DOM-xxx`/`DIR-UX-xxx`, ler só a regra citada.

## Fase 1: Análise (sem escrever código)

1. Inspecionar as funções mockadas em `features/<f>/factory.ts`, os tipos/schemas e o `mocks.ts`, começando pelo comentário do topo, que lista o que o mock finge.
2. Levantar as regras `DIR-ARQ`, `DIR-DB` e `DIR-DOM` aplicáveis (somente as citadas em `Implementa:`).
3. Mapear:
   - Funções necessárias nos repositórios e queries de `domain/<entidade>/infra/` (e o que já existe lá, para reusar).
   - Use cases `make*` a criar e os casos de borda e mensagens `failure("mensagem")` já codificados no mock.
   - Leituras e comandos que outra feature já tem no real: o contrato deixa tudo mock, mesmo esses. Aqui se decide como compor cada um (`DIR-APP-006`: leitura trivial repetida na feature, capacidade quando há regra própria), sem importar use case de outra tela.
   - Dados de outro domínio: dono e ponto de ligação na factory (`DIR-ARQ-024`, `DIR-APP-006`).
   - **Simplificações do mock que o backend precisa garantir** (ordenação, cálculo derivado, filtros, paginação etc.), levantadas a partir do contrato/mock ou trazidas pelo usuário.
   - Lacunas ou descobertas tardias (ambiguidade de ledger, caso de borda não coberto no mock, necessidade de alterar `models/`, mensagens ou estados visíveis na tela).

## Fase 2: Decisão (checkpoint obrigatório)

Antes de criar ou editar qualquer arquivo, apresentar o plano de implementação ao usuário, **mesmo sem ambiguidades**:

- Arquivos a criar/alterar, assinaturas e modelagem no ledger (quando houver escrita).
- Casos de borda e mensagens de erro identificados no mock.
- Garantias de backend propostas para compensar simplificações do mock (ou espaço para o usuário indicá-las).
- Dúvidas, lacunas de domínio ou descobertas tardias.

**Aguardar aprovação explícita antes de executar.** Se a descoberta tardia exigir mudar `models/`, mensagem de erro de regra ou estado visível na tela, parar e apontar que volta à etapa de origem (contrato ou design).

## Fase 3: Execução (após aprovação)

1. **Deps e use case (`features/<f>/use-cases/`)**: criar `make<Verbo><Entidade>(deps)` com `Deps` tipadas por `domain/*/models` (`DIR-APP-001`), **com a mesma assinatura da função mockada na factory**. Envolver o corpo com `runWithSpaceAccess` (`DIR-APP-003`). Se envolver mais de uma escrita atômica, usar o port `runInTransaction` recebido nas `Deps` (`DIR-APP-004`); nenhum tipo do Prisma no use case. O use case não importa nada de `infra/`, nem `import type`.
2. **Spec (`*.use-case.spec.ts`, Vitest)**: obrigatório para use case de escrita (`DIR-TEST-002`), com fakes inline das `Deps`. Cada erro de regra (`failure("mensagem")`) e caso de borda codificado no mock vira um caso com a mesma mensagem; cobrir também as garantias de backend acordadas. Regra pura vai para `domain/<entidade>/core/` com spec irmão (`DIR-CORE-003`).
3. **Infra (`domain/<entidade>/infra/`)**: implementar em `repositories/*-prisma.repository.ts` (escrita) ou `*-prisma.queries.ts` (leitura, `DIR-INFRA-001`), como class fields (`DIR-INFRA-002`), filtrando `contextId` em SQL cru e `vw_*` (`DIR-ARQ-011`); expor em `instances.ts` (`DIR-INFRA-003`). Buscas por ID não filtram `removedAt` e expõem `isArchived` (`DIR-ARQ-010`). Cobrir queries com spec de integração contra banco real, sem `return;` precoce (`DIR-TEST-003`).
4. **Factory (`features/<f>/factory.ts`)**: trocar o mock pelo use case real, ligando as instâncias de `domain/*/infra/instances.ts` nas `Deps`. É o único arquivo da feature que importa `domain/*/infra` (`DIR-ARQ-018`).
5. **Conferir a UI (quando existir, sem reescrever)**: actions, rota e hooks já estão no formato final; só confirmar que nada mudou de assinatura. Se for preciso alterar a UI, parar e apontar o motivo. Para tela com mock na UI, aplicar a seção abaixo.
6. **Validar**: `npx vitest run <spec>`, `npm run test:integration` (se tocou queries ou repositórios), `npm run typecheck`, `npm run check:rules`, `npm run lint` (ou `npx eslint <arquivos-tocados>`), `npm run check:db` (se houver escrita no ledger). Conferir que a função conectada não devolve mais mock e remover `mocks.ts` (ou os cenários) que nada mais usa, incluindo specs e stories.

## Tela com mock na UI

Além dos passos acima, a UI ainda não está no formato final:

- **Action (`features/<f>/actions/`)**: validar sessão (`getSession`), payload com `Schema.safeParse`, chamar só a `factory.ts` da própria feature e `revalidatePath` sem `try/catch` local nem `error.message` (`DIR-TRP-001`, `DIR-TRP-002`).
- **Page e hook**: na rota, carregar pela factory (nunca por Server Action, `DIR-TRP-001`), validar `params`/`searchParams` com `safeParse` usando `lib/schemas/route-params.schema.ts` (`DIR-FE-003`), tratar sem sessão com `redirect("/login")` e falha de carga com log + `ErrorView`, sem fallback de mock (`DIR-FE-002`); no hook, tratar `result.success` sem `throw` e trocar toast de simulação por sucesso real (`DIR-FE-011`).

## Regras que mais importam

- **Mais propensas a quebrar:** `DIR-APP-003` (`runWithSpaceAccess`: `console.warn` com `[NomeUseCase]`/`partyId`/`contextId` e erro inesperado genérico), `DIR-APP-002` (`Promise<Result<T>>`), `DIR-ARQ-012` (zero `infra/mock/`), `DIR-DB-029` (`REVERSAL`), `DIR-ARQ-002` (`Date` vs `YYYY-MM-DD`) e `DIR-TRP-001`/`002`, `DIR-FE-002`/`003`/`011`.
- **Também aplicáveis:** `DIR-ARQ-011` (`contextId` em SQL cru), `DIR-ARQ-024`, `DIR-TEST-001` a `003`, `DIR-DB-003`/`011`/`024`/`025`/`048`/`049`.

## Decisões que NÃO são suas

- Modelagem no ledger quando há ambiguidade (mutação in-place vs `REVERSAL` + novo `Entry`): resolver primeiro pela `DIR-DOM` citada em `Implementa:`; se ela não cobrir o caso, parar e registrar a lacuna de domínio (não decidir no código).
- Comportamento de borda não definido no contrato (reenvio idempotente vs erro; fallback `[]` vs `notFound()`): seguir o que está codificado no mock; se o caso não estiver lá, parar e perguntar no checkpoint.
- Mudar mensagem de erro de regra ou tipo de `models/` definidos no contrato: descoberta tardia volta à etapa de origem (contrato ou design).
- Alterar outras telas/rotas ou refatorar fora do escopo pedido.

## Armadilhas

- Modais novos fecham pelo helper global `useRouteModal` (`hooks/use-route-modal.ts`, `DIR-FE-004`); não copie `setTimeout(300)` de código antigo.
- Função nova nas `Deps` de um use case exige stub mínimo nos fakes dos specs dele.
- Views SQL (`vw_*`) e consumidores (`cycles`, `cards`) ignoram estornos e estornados (`DIR-DB-049`): conferir antes de gravar no razão.
- Reclassificar categoria in place só vale para pernas `CATEGORY` (`DIR-DB-048`).
- Dado calculado por outro domínio (saldo, situação do ciclo) chega por injeção na factory; não importe a `infra` de outro domínio (`DIR-ARQ-018`, `DIR-ARQ-024`).
- `npm run lint` global pode falhar por erros pré-existentes; validar também com `npx eslint <arquivos-tocados>`.
