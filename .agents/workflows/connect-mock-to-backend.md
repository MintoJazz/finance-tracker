# Conectar mock ao backend

Leia quando: um ou mais métodos na factory retornam mock (com ou sem UI pronta) ou uma tela/rota legada usa dados de `infra/mock`/action mockada e precisa ser ligada ao backend real.
Não se aplica a: criar módulo novo do zero ou só ajustes visuais.

## Antes de começar

- Ler `.agents/rules/README.md` (índice e qual conjunto vale para cada caminho), `.agents/rules/architecture.md` e `.agents/rules/backend/`, `.agents/rules/frontend/` (se houver UI pronta ou legada) e `.agents/rules/database/` (se houver escrita no ledger ou SQL cru). Código em `modules/**` segue também `.agents/rules/legacy/modules.md`.
- **Identificar a origem:**
  - **Contrato na factory (padrão atual):** os tipos de leitura e schemas Zod de entrada já estão em `models/` e a factory (`infra/factories/`) entrega o mock de `infra/mock/`, já na forma `make…().execute(input)` (saída de `define-screen-contract.md`). O frontend pode nem existir ainda.
  - **Tela legada (mock na UI):** mapear o que é mock (`mocked: true`, toast de simulação, fallback `MOCK_*`) e o que já existe no módulo (rota, action, hook, use cases, views `vw_*`); seguir também a seção "Tela legada" abaixo.
- Não carregar `business/domain.md` nem `business/ux.md` inteiros: quando uma regra tocada tiver `Implementa: DIR-DOM-xxx`/`DIR-UX-xxx`, ler só a regra citada.

## Fase 1 — Análise (sem escrever código)

1. Inspecionar os métodos mockados em `infra/factories/`, os tipos/schemas em `models/` e eventuais dados ou comentários em `infra/mock/`.
2. Levantar as regras `DIR-ARQ`, `DIR-DB` e `DIR-DOM` aplicáveis (somente as citadas em `Implementa:`).
3. Mapear:
   - DTOs e métodos necessários no repositório (`application/interfaces/`).
   - Use cases a criar e os casos de borda + mensagens `failure("mensagem")` já codificados no mock.
   - **Simplificações do mock que o backend precisa garantir** (ordenação, cálculo derivado, filtros, paginação etc.) — levantadas pelo agente a partir do contrato/mock ou trazidas pelo usuário.
   - Lacunas ou descobertas tardias (ambiguidade de ledger, caso de borda não coberto no mock, necessidade de alterar `models/`, mensagens ou estados visíveis na tela).

## Fase 2 — Decisão (checkpoint obrigatório)

Antes de criar ou editar qualquer arquivo, apresentar o plano de implementação ao usuário — **mesmo quando não houver ambiguidades** — contendo:

- Arquivos a criar/alterar, assinaturas e modelagem no ledger (quando houver escrita).
- Casos de borda e mensagens de erro identificados no mock.
- Garantias de backend propostas para compensar simplificações do mock (ou espaço para o usuário indicá-las).
- Eventuais dúvidas, lacunas de domínio ou descobertas tardias.

**Aguardar aprovação explícita antes de iniciar a execução.** Se houver descoberta tardia que exija mudar `models/`, mensagem de erro de regra ou estado visível na tela, parar e apontar que ela volta à etapa de origem (contrato ou design).

## Fase 3 — Execução (após aprovação)

> Se o módulo não tem UoW/policies, imite a estrutura de `modules/wallets` e use `failure` direto (`DIR-ARQ-003`).

1. **Contrato (`application/interfaces/`)**: adicionar DTOs e métodos no repositório derivados dos métodos mockados na factory e dos tipos/schemas em `models/`. Os tipos de `models/` não mudam.
2. **Use case + spec (`application/use-cases/`)**: criar use case com **a mesma assinatura do método mockado na factory** (`execute(input): Promise<Result<T>>`; UoW se envolver >1 repositório ou rollback; senão repositório direto) e `.spec.ts` isolado com fakes inline (ref.: `change-installment-card.use-case.ts`; `change-installment-category.use-case.ts` viola `DIR-ARQ-005`). Cada erro de regra (`failure("mensagem")`) e caso de borda codificado no mock vira um caso no spec com a mesma mensagem; cobrir também as garantias de backend acordadas no checkpoint.
3. **Repositório + factory + integração (`infra/`)**: implementar em `*-prisma.repository.ts` (filtrar `contextId` em SQL cru/`vw_*`), trocar o mock pelo use case real em `*.factory.ts` e cobrir em `*-prisma.repository.spec.ts` com `inRollback`.
4. **Conferir UI (quando existir, sem reescrever)**: com o contrato na factory, a UI pode ainda não existir (pular este passo). Se já existir e não for legada, actions, rota e hooks já estão no formato final — só confirmar que nada mudou de assinatura; se for preciso alterar a UI, parar e apontar o motivo. Para tela legada, aplicar a seção "Tela legada" abaixo.
5. **Validar**: rodar `npx tsx --test <spec-unitário>`, `npx tsx --test <spec-integração>`, `npm run typecheck`, `npm run check:rules`, `npm run lint` (ou `npx eslint <arquivos-tocados>`), `npm run check:db` (se houver escrita no ledger) e conferir que os métodos conectados na factory não importam nem retornam mais mock (`grep -rn "infra/mock" modules/<modulo>/infra/factories`, `DIR-ARQ-012`). Remover dados/cenários de `infra/mock/<modulo>/` que não sirvam mais a outros métodos ainda mockados, specs ou stories.

## Tela legada (mock na UI)

Além dos passos acima, a UI ainda não está no formato final:

- **Action (`ui/actions/`)**: validar sessão, IDs e payload com `Schema.safeParse`, chamar factory e executar `revalidatePath` sem `try/catch` local (`DIR-FE-008`).
- **Hook e rota (`ui/views/*/hook.ts`, `app/.../page.tsx`)**: na rota, carregar via Factory (`DIR-FE-001`), validar `params`/`searchParams` com `lib/schemas/route-params.schema.ts` (`DIR-FE-003`), tratar erro com log + `ErrorView` sem fallback de mock (`DIR-FE-002`, `DIR-ARQ-012`); no hook, tratar `result.success` sem `throw` e trocar toast de simulação por sucesso real (`DIR-FE-011`).

## Regras que mais importam

- **Mais propensas a quebrar:** `DIR-ARQ-005` (`console.warn` com `[NomeUseCase]`/`partyId`/`contextId`), `DIR-ARQ-006` (`Promise<Result<T>>`), `DIR-ARQ-012` (zero `infra/mock/`), `DIR-DB-029` (`REVERSAL`), `DIR-ARQ-002` (`Date` vs `YYYY-MM-DD`) e `DIR-FE-001`/`002`/`003`/`008`/`011`.
- **Também aplicáveis:** `DIR-ARQ-011` (`contextId` em SQL cru), `DIR-ARQ-003`/`004`/`008`/`009`, `DIR-DB-003`/`011`/`024`/`025`/`048`/`049`.

## Decisões que NÃO são suas

- Modelagem no ledger quando há ambiguidade (mutação in-place vs `REVERSAL` + novo `Entry`): resolver primeiro pela `DIR-DOM` citada em `Implementa:`; se ela não cobrir o caso, parar e registrar a lacuna de domínio (não decidir no código).
- Comportamento de borda não definido no contrato (reenvio idempotente vs erro; fallback `[]` vs `notFound()`): seguir o que está codificado no mock da factory; se o caso não estiver lá, parar e perguntar no checkpoint.
- Mudar mensagem de erro de regra ou tipo de `models/` definidos no contrato — descoberta tardia volta à etapa de origem (contrato ou design).
- Alterar outras telas/rotas ou refatorar legado fora do escopo pedido.

## Armadilhas

- Vizinhos legados: `change-installment-category.use-case.ts` omite `console.warn` (`DIR-ARQ-005`); `change-category/page.tsx` viola `DIR-ARQ-012` e `DIR-FE-001`/`002`/`003`; `changeCategory` reaponta pernas in place — só vale para pernas `CATEGORY` (`DIR-DB-048`).
- Modais legados copiam `setTimeout(300)` para fechar — usar o helper global `useRouteModal` (`hooks/use-route-modal.ts`, `DIR-FE-004`).
- Novo método na interface do repositório exige stub mínimo nos fakes inline de outros `*.use-case.spec.ts` do módulo.
- Views SQL (`vw_*`) e consumidores (`cycles`, `cards`) ignoram estornos e estornados (`DIR-DB-049`) — conferir antes de gravar no razão.
- `npm run lint` global pode falhar por erros pré-existentes; validar também com `npx eslint <arquivos-tocados>`.
