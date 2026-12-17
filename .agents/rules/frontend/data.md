# Diretrizes de Frontend: dados no cliente

Nível: **dados na UI**: filtros na URL, paginação, revalidação, `Result` no cliente e fluxo de arquivar/restaurar.

## [DIR-FE-007] Filtros na URL e paginação/scroll infinito no servidor

- **Escopo:** `features/*/{view,blocks,hooks}/**` e, enquanto existirem, `modules/<modulo>/ui/views/**` e `modules/<modulo>/ui/hooks/**` (listas, filtros e paginação).
- **Invariante:** Filtros vivem na URL como fonte de verdade; filtragem e paginação acontecem no servidor (desktop via URL, mobile via Server Action no scroll infinito), respeitando a exceção de horizonte/estado derivado da `DIR-ARQ-001`.
- **Gatilho (WHEN):** Ao implementar listas filtráveis, paginação desktop ou scroll infinito mobile em um módulo.
- **Ação obrigatória (THEN):** Sincronizar filtros na URL e validá-los via `safeParse` (`DIR-FE-003` / `DIR-FE-008`). No desktop, paginar via parâmetros de URL recarregando a Server Page. No mobile, receber a primeira página da Server Page e carregar as páginas seguintes via Server Action de leitura. Apenas listas enquadradas na exceção de horizonte/estado derivado (`DIR-ARQ-001`) podem fatiar localmente no cliente.
- **Antipadrão (NEVER):** Filtrar no cliente importando helpers de `infra/mock` (viola `DIR-ARQ-012`); fazer `slice` local no mobile fora da exceção da `DIR-ARQ-001`; manter filtros de lista apenas em estado local sem refletir na URL.
- **Por quê:** Garante consistência com `DIR-ARQ-001`, evita duplicar lógica de filtro entre backend e frontend e preserva estado de busca ao recarregar ou compartilhar a URL.
- **Legado que viola:** `recurrences`, `cards`, `installments`, `categories`, `cycles`, `movements` — ver a seção `DIR-FE-007` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** revisão — Filtros na URL e paginação no servidor. Estado: revisão (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U09, U10
- **Implementa:** `DIR-UX-007`

## [DIR-FE-009] Escopo de revalidatePath e invalidação entre módulos

- **Escopo:** `features/*/actions/**` e, enquanto existirem, `modules/<modulo>/ui/actions/**` (actions de escrita).
- **Invariante:** Actions de escrita revalidam as rotas específicas afetadas do próprio módulo (reservando `"layout"` apenas quando a mutação impacta o layout compartilhado ou múltiplas subrotas simultaneamente) e só revalidam rotas de outro módulo quando a escrita altera dado exibido lá, com justificativa explícita.
- **Gatilho (WHEN):** Ao chamar `revalidatePath` em qualquer Server Action de escrita.
- **Ação obrigatória (THEN):** Revalidar as rotas concretas do próprio módulo afetadas pela mutação (ex.: `/<modulo>` e `/<modulo>/${id}`). Usar `"layout"` apenas quando necessário para múltiplas subrotas/layout compartilhado, com o comentário `// revalidate-layout: <motivo>` na linha imediatamente anterior (lido por `npm run check:rules`). Se a escrita alterar contadores ou vínculos exibidos em outro módulo (ex.: `/categories`), revalidar a rota externa com comentário curto explicando a dependência.
- **Antipadrão (NEVER):** Aplicar `revalidatePath("/<modulo>", "layout")` por reflexo em toda escrita; revalidar rotas de outros módulos sem justificativa explícita; omitir `revalidatePath` em escritas que alteram dados exibidos em SSR.
- **Por quê:** Evita invalidação excessiva de cache em toda a árvore do módulo sem deixar telas dependentes de outros módulos com dados obsoletos.
- **Legado que viola:** `recurrences`, `cards`, `categories`, `installments`, `operations`, `auth` — ver a seção `DIR-FE-009` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** média
- **Verificação:** check:rules + revisão — `DIR-FE-009/revalidate-layout`; invalidação entre módulos em revisão. Estado: catraca (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U12

## [DIR-FE-011] Preservação do Result Pattern no cliente e consistência de toasts

- **Escopo:** `features/**`, `domain/*/ui/**`, `hooks/**` (chamadas de Server Actions no cliente e feedback de toast); e, enquanto existirem, `modules/<modulo>/ui/**`.
- **Invariante:** Falhas de domínio retornadas via `Result` (`!result.success`) nunca são convertidas em exceção (`throw`); o cliente trata `result.success` diretamente com toast e reserva `catch` para falhas inesperadas, mantendo prioridade consistente de toast em fluxos equivalentes.
- **Gatilho (WHEN):** Ao consumir o retorno de uma Server Action em componentes ou hooks client-side.
- **Ação obrigatória (THEN):** Verificar `result.success` diretamente: em sucesso, exibir toast de sucesso; em falha (`!result.success`), exibir toast de erro com `result.error`. No bloco `catch` (exceção inesperada de rede/runtime), registrar `console.error` e exibir toast genérico (`"Erro inesperado"`). Manter convenção uniforme de `priority` (ex.: `priority: "high"` em ações críticas/confirmações) entre fluxos equivalentes.
- **Antipadrão (NEVER):** Converter `!result.success` em `throw new Error(result.error)` dentro de hooks ou handlers (ou exigir contrato `Promise<void>` que force o caller a lançar exceção); omitir `catch` com `console.error` + toast genérico; vazar `error.message` no `catch`; omitir `priority` padronizada em fluxos equivalentes.
- **Por quê:** Mantém o Result Pattern íntegro de ponta a ponta (backend → action → cliente), evita que erros esperados de domínio caiam no `catch` como `"Erro inesperado"` e garante feedback visual uniforme.
- **Legado que viola:** `recurrences`, `cards`, `categories`, `auth`, `operations`, `installments`, `storage` — ver a seção `DIR-FE-011` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** check:rules + revisão — `DIR-FE-011/throw-result-error`; `catch` e prioridade de toast em revisão. Estado: catraca (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U15
- **Implementa:** `DIR-UX-006`

## [DIR-FE-015] Fluxo de arquivar/restaurar por estado local, com confirmação e via revalidatePath

- **Escopo:** `features/**`, `domain/*/ui/**`, `hooks/use-confirm-action.ts` (views, listas de arquivados e hooks de arquivamento/restauração); e, enquanto existirem, `modules/<modulo>/ui/**`. Diálogos de arquivar/restaurar usam `useConfirmAction`.
- **Invariante:** Diálogos de arquivar/restaurar abrem por estado local (nunca por query param), exigem confirmação consistente em todas as superfícies (incluindo listas de arquivados) e atualizam a UI via `revalidatePath` da Server Action, sem `router.refresh()` manual.
- **Gatilho (WHEN):** Ao implementar ou alterar fluxos de arquivar, restaurar ou toggles de status (como ativar/desativar) em qualquer superfície do módulo.
- **Ação obrigatória (THEN):** Controlar a abertura de diálogos de confirmação por estado local. Exigir confirmação tanto para arquivar quanto para restaurar em overview, perfil e lista de arquivados; reservar execução direta (sem confirmação, com toast) apenas para toggles rápidos não-destrutivos (como ativar/desativar). Garantir que a Server Action revalide as rotas afetadas (`DIR-FE-009`) em vez de chamar `router.refresh()` no cliente.
- **Antipadrão (NEVER):** Abrir diálogos de confirmação via `?archive=`/`?restore=` na URL; restaurar sem confirmação na lista de arquivados; chamar `router.refresh()` manualmente após escrita para compensar `revalidatePath` incompleto; manter hooks de modal mortos/sem uso.
- **Por quê:** Evita poluir URL e histórico do navegador com diálogos transitórios, previne ações acidentais em listas de arquivados e elimina refreshes manuais redundantes no cliente.
- **Legado que viola:** `recurrences`, `cards`, `categories`, `installments`, `operations` — ver a seção `DIR-FE-015` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** média
- **Verificação:** check:rules + revisão — `DIR-FE-015/router-refresh`, `DIR-FE-015/archive-query-param`; confirmação em revisão. Estado: catraca (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U05, U20
- **Implementa:** `DIR-UX-001`
