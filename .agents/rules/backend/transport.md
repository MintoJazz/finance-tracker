# Diretrizes de Transporte (Server Actions e Server Pages)

Nível: **a borda do servidor**: Server Actions em `features/*/actions/` e Server Pages, layouts e Server Components de carga em `app/**`. Esta camada traduz a requisição e chama a factory; não tem regra de negócio.

## [DIR-TRP-001] Actions e Server Pages só falam com a factory da feature

- **Escopo:** `features/*/actions/**`, `app/**/page.tsx`, `app/**/layout.tsx`
- **Invariante:** Actions e Server Pages importam da aplicação apenas a `factory.ts` da feature (e schemas de `domain/*/models` ou `features/*/schemas` para o `safeParse`). Server Pages carregam dados chamando a factory diretamente, nunca uma Server Action.
- **Gatilho (WHEN):** Ao criar ou alterar uma action, page, layout ou Server Component de carga.
- **Ação obrigatória (THEN):** Validar sessão e entrada e chamar a função pronta da factory (`archiveWallet(session, input)`).
- **Antipadrão (NEVER):** Importar `use-cases/`, `domain/*/infra/**`, `domain/*/core/**` ou a factory de outra feature numa action ou page; page importando `features/*/actions/**`.
- **Por quê:** A borda não sabe como o use case foi montado; trocar implementação ou mockar a tela não toca actions e pages.
- **Verificação:** lint (`no-restricted-imports`) em `features/*/actions/**` e `app/**/{page,layout}.tsx` (fase 0).
- **Status:** confirmada
- **Origem:** Planejamento da refatoração (12/2026); substitui `DIR-FE-001` no código novo, `DEC-003`

## [DIR-TRP-002] Pipeline único das Server Actions

- **Escopo:** `features/*/actions/**`
- **Invariante:** Toda Server Action segue a mesma sequência: obter a sessão → `safeParse` da entrada (quando houver) → chamar a factory → devolver `Promise<Result<T>>` com tipo explícito → `revalidatePath` nas escritas, conforme `DIR-FE-009`. Sem `try/catch`: o tratamento de erro já acontece no use case (`DIR-APP-002`, `DIR-APP-003`).
- **Gatilho (WHEN):** Ao criar ou alterar uma action de leitura ou escrita.
- **Ação obrigatória (THEN):** Em entrada inválida, devolver `failure` com a mensagem da primeira issue sem chamar a factory.
- **Antipadrão (NEVER):** `try/catch` local; `.parse(...)`; `failure(error.message)`; entrada não validada passada à factory; regra de negócio na action.
- **Por quê:** Leitura e escrita com o mesmo molde, sem vazamento de mensagem técnica.
- **Verificação:** `check:rules` portando as checagens de `DIR-FE-008` (`action-without-session`, `action-try-catch`, `action-parse`, `action-error-message`) para `features/*/actions/**` (fase 0).
- **Status:** confirmada
- **Origem:** work-tracker.api `DIR-HTTP-003`, adaptada; substitui `DIR-FE-008` no código novo (12/2026)

---

## [DIR-FE-002] Tratamento de sessão, falhas de carga e logging em Server Pages

- **Escopo:** `app/**/page.tsx` (incluindo subrotas, slots paralelos e `@modal/*`).
- **Invariante:** Ausência de sessão redireciona para `/login`; toda falha de carga em Server Page gera log; `notFound()` é reservado a recurso inexistente; dados secundários degradam com log, nunca com fallback para mock (ver `DIR-ARQ-012`).
- **Gatilho (WHEN):** Ao tratar falta de sessão ou retorno de falha (`Result`) em qualquer Server Page.
- **Ação obrigatória (THEN):** Chamar `redirect("/login")` quando não houver sessão. Recurso inexistente chega como `success(null)` na leitura por id (`DIR-APP-003`): chamar `notFound()` só nesse caso. Em qualquer `failure` do dado principal, inclusive em modal, registrar log de erro e renderizar `ErrorView`. Em falha de dado secundário (ex.: movimentos, ciclos, `options`), registrar log de erro e degradar de forma controlada (estado vazio ou aviso na seção) sem derrubar a página.
- **Antipadrão (NEVER):** Omitir checagem de sessão em rotas privadas; chamar `notFound()` para erro técnico/infra; silenciar falhas de carga (principais ou secundárias) sem log; fazer fallback para `infra/mock` (viola `DIR-ARQ-012`).
- **Por quê:** Evita mascarar falhas de banco/infra como 404, garante observabilidade uniforme em todas as rotas (complementando `DIR-ARQ-005`) e impede dados fictícios em produção.
- **Legado que viola:** `recurrences`, `cards`, `categories`, `installments` — ver a seção `DIR-FE-002` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** revisão — Sessão, `notFound()` e log de falha dependem do fluxo. Estado: revisão (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U02
- **Implementa:** `DIR-UX-005`

## [DIR-FE-003] Validação de params e searchParams com Zod safeParse em Server Pages

- **Escopo:** `app/**/page.tsx` (incluindo rotas dinâmicas `[id]`, slots paralelos e `@modal/*`).
- **Invariante:** Todo `params` e `searchParams` lido em Server Page é validado via Zod `safeParse` (estendendo `DIR-FE-008`), nunca com `.parse()` nem com conversões manuais isoladas.
- **Primitiva:** `IdParamSchema` e `PaginationSearchParamsSchema` em `lib/schemas/route-params.schema.ts`.
- **Gatilho (WHEN):** Ao ler `params` ou `searchParams` em qualquer Server Page.
- **Ação obrigatória (THEN):** Validar `params` com `safeParse` (usando `IdParamSchema` de `lib/schemas/route-params.schema.ts` quando aplicável) e chamar `notFound()` quando inválido. Validar `searchParams` (filtros, `page`, `pageSize`, `status`) com `safeParse` (usando `PaginationSearchParamsSchema` de `lib/schemas/route-params.schema.ts` para paginação) aplicando defaults seguros em caso de falha ou ausência.
- **Antipadrão (NEVER):** Usar `.parse()` (que lança exceção em URL manipulada); validar `id`, paginação ou filtros manualmente com `Number()`, `parseInt()`, `Number.isInteger()` ou `Math.floor()`; renderizar `ErrorView` (HTTP 200) para `params` de rota inválidos.
- **Por quê:** Evita erros 500 por URLs malformadas, garante semântica HTTP correta (404 para identificador inválido) e unifica a estratégia de validação com `DIR-FE-008`.
- **Legado que viola:** `recurrences`, `cards`, `categories`, `installments`, `operations`, `auth` — ver a seção `DIR-FE-003` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** check:rules + revisão — `DIR-FE-003/page-manual-params`. Estado: catraca (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U03
