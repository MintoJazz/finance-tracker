# Conectar tela mockada ao backend

Leia quando: uma tela/rota usa dados de `infra/mock` ou action mockada e precisa ser ligada ao backend real.
Não se aplica a: criar módulo novo do zero ou só ajustes visuais.

## Antes de começar

- Ler `.agents/rules/architecture.md`, `.agents/rules/frontend.md` e `.agents/rules/db.md` (se houver escrita no ledger ou SQL cru).
- **Identificar a origem da tela:**
  - **Tela feita por `build-mock-screen.md`:** existe `.agents/handoff/<modulo>-<tela>.md`. Ela é a fonte do contrato, das decisões de borda e das pendências. O mock está só em `infra/factories/` (`grep -rn "infra/mock" modules/<modulo>/infra/factories`).
  - **Tela legada (sem ficha):** mapear o que é mock (`mocked: true`, toast de simulação, fallback `MOCK_*`) e o que já existe no módulo (rota, action, hook, use cases, views `vw_*`); seguir também a seção "Tela legada" abaixo.
- Não carregar `domain.md` nem `ux.md` inteiros: quando uma regra tocada tiver `Implementa: DIR-DOM-xxx`/`DIR-UX-xxx`, ler só a regra citada.

## Passos (na ordem)

> Se o módulo não tem UoW/policies, imite a estrutura de `modules/wallets` e use `failure` direto (`DIR-ARQ-003`).

1. **Contrato (`application/interfaces/`)**: adicionar DTOs e método no repositório. Com ficha: derivar das tabelas "Leituras" e "Mutações"; os tipos de `models/` não mudam.
2. **Use case + spec (`application/use-cases/`)**: criar use case com **a mesma assinatura do use case mockado** (UoW se envolver >1 repositório ou rollback; senão repositório direto) e `.spec.ts` isolado com fakes inline (ref.: `change-installment-card.use-case.ts`; `change-installment-category.use-case.ts` viola `DIR-ARQ-005`). Cada "Erro de regra → mensagem" da ficha vira um caso no spec com a mesma mensagem; cada "Decisão de borda" também.
3. **Repositório + factory + integração (`infra/`)**: implementar em `*-prisma.repository.ts` (filtrar `contextId` em SQL cru/`vw_*`), trocar o mock pelo use case real em `*.factory.ts` e cobrir em `*-prisma.repository.spec.ts` com `inRollback`.
4. **Pendências da ficha**: resolver cada item de "Pendências para a conexão" (ordenação, cálculo derivado etc.) no backend.
5. **Conferir UI (sem reescrever)**: com ficha, actions, rota e hooks já estão no formato final — só confirmar que nada mudou de assinatura. Se for preciso alterar a UI, parar e apontar o motivo.
6. **Validar**: rodar `npx tsx --test <spec-unitário>`, `npx tsx --test <spec-integração>`, `npm run typecheck`, `npm run lint` (ou `npx eslint <arquivos-tocados>`) e `grep -rn "infra/mock" modules/<modulo>/infra/factories` (sem ocorrências do módulo, `DIR-ARQ-012`). Remover cenários de `infra/mock/<modulo>/` que não sirvam a specs ou stories.

## Tela legada (sem ficha)

Além dos passos acima, a UI ainda não está no formato final:

- **Action (`ui/actions/`)**: validar sessão, IDs e payload com `Schema.safeParse`, chamar factory e executar `revalidatePath` sem `try/catch` local (`DIR-FE-008`).
- **Hook e rota (`ui/views/*/hook.ts`, `app/.../page.tsx`)**: na rota, carregar via Factory (`DIR-FE-001`), validar `params`/`searchParams` com `lib/schemas/route-params.schema.ts` (`DIR-FE-003`), tratar erro com log + `ErrorView` sem fallback de mock (`DIR-FE-002`, `DIR-ARQ-012`); no hook, tratar `result.success` sem `throw` e trocar toast de simulação por sucesso real (`DIR-FE-011`).

## Regras que mais importam

- **Mais propensas a quebrar:** `DIR-ARQ-005` (`console.warn` com `[NomeUseCase]`/`partyId`/`contextId`), `DIR-ARQ-006` (`Promise<Result<T>>`), `DIR-ARQ-012` (zero `infra/mock/`), `DIR-DB-029` (`REVERSAL`), `DIR-ARQ-002` (`Date` vs `YYYY-MM-DD`) e `DIR-FE-001`/`002`/`003`/`008`/`011`.
- **Também aplicáveis:** `DIR-ARQ-011` (`contextId` em SQL cru), `DIR-ARQ-003`/`004`/`008`/`009`, `DIR-DB-003`/`011`/`024`/`025`/`048`/`049`.

## Decisões que NÃO são suas

- Modelagem no ledger quando há ambiguidade (mutação in-place vs `REVERSAL` + novo `Entry`): resolver primeiro pela `DIR-DOM` citada em `Implementa:`; se ela não cobrir o caso, parar e registrar a lacuna de domínio (não decidir no código).
- Comportamento de borda não definido na UI (reenvio idempotente vs erro; fallback `[]` vs `notFound()`): com ficha, seguir "Decisões de borda"; se o caso não estiver lá, parar e perguntar.
- Mudar mensagem de erro de regra ou tipo de `models/` definidos na ficha.
- Alterar outras telas/rotas ou refatorar legado fora do escopo pedido.

## Armadilhas

- Vizinhos legados: `change-installment-category.use-case.ts` omite `console.warn` (`DIR-ARQ-005`); `change-category/page.tsx` viola `DIR-ARQ-012` e `DIR-FE-001`/`002`/`003`; `changeCategory` reaponta pernas in place — só vale para pernas `CATEGORY` (`DIR-DB-048`).
- Modais legados copiam `setTimeout(300)` para fechar — usar o helper global `useRouteModal` (`hooks/use-route-modal.ts`, `DIR-FE-004`).
- Novo método na interface do repositório exige stub mínimo nos fakes inline de outros `*.use-case.spec.ts` do módulo.
- Views SQL (`vw_*`) e consumidores (`cycles`, `cards`) ignoram estornos e estornados (`DIR-DB-049`) — conferir antes de gravar no razão.
- `npm run lint` global pode falhar por erros pré-existentes; validar também com `npx eslint <arquivos-tocados>`.
