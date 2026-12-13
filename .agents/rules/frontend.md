# Diretrizes de Frontend (UI & App Router)

Nível: **implementação da UI e das server actions**. O comportamento visível que cada regra garante está em `ux.md`, apontado por `Implementa:`.

Referências cruzadas com `architecture.md` (não duplicadas aqui):

- `DIR-ARQ-001` — Paginação no servidor (com exceção para horizonte/estado derivado)
- `DIR-ARQ-002` — Datas civis (`YYYY-MM-DD` / `formatCivilDate`) vs instantes (`Date` / `formatInstant`)
- `DIR-ARQ-003` — `DomainError` em policies/UoW vs `failure`
- `DIR-ARQ-004` — Erros inesperados genéricos (não vazar `error.message`)
- `DIR-ARQ-005` — Log de acesso negado com `partyId` e `contextId`
- `DIR-ARQ-006` — Retorno explícito `Promise<Result<T>>`
- `DIR-ARQ-012` — Isolamento de `infra/mock`
- `DIR-ARQ-013` — Projeção de leitura por contexto no backend (View Model para componentes canônicos)
- `DIR-ARQ-014` — Separação semântica de CQRS (Commands de domínio × Queries × Repository)

---

### [DIR-FE-001] Server Pages consomem Use Case via Factory, não Server Actions

- **Escopo:** `app/**/page.tsx` (incluindo rotas dinâmicas `[id]`, slots paralelos `@master`/`@modal/*`, layouts e Server Components de página).
- **Invariante:** Toda Server Page busca dados diretamente da camada de aplicação (Use Case ou Query via Factory), nunca via Server Action (`ui/actions`).
- **Gatilho (WHEN):** Ao criar ou alterar qualquer `page.tsx` (ou Server Component de página/layout) que carregue dados no servidor.
- **Ação obrigatória (THEN):** Validar sessão e parâmetros no servidor e invocar o Use Case/Query via Factory do módulo. Manter Server Actions de leitura restritas a chamadas originadas em Client Components.
- **Antipadrão (NEVER):** Importar ou chamar funções de `modules/*/ui/actions/*` dentro de `app/**/page.tsx`, `app/**/layout.tsx` ou Server Components de carga inicial.
- **Por quê:** Evita expor endpoints `POST` (`"use server"`) para leituras puramente de SSR, elimina dois caminhos de leitura no servidor para o mesmo dado e mantém clara a fronteira entre Server Components e camada de transporte de UI.
- **Legado que viola:** `wallets`, `recurrences`, `cards`, `categories`, `installments` — ver `.agents/backlog/legacy-frontend.md#dir-fe-001`. _(Aviso: `categories` exige criar o use case primeiro.)_
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** check:rules — `DIR-FE-001/page-imports-action`. Estado: catraca (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U01

### [DIR-FE-002] Tratamento de sessão, falhas de carga e logging em Server Pages

- **Escopo:** `app/**/page.tsx` (incluindo subrotas, slots paralelos e `@modal/*`).
- **Invariante:** Ausência de sessão redireciona para `/login`; toda falha de carga em Server Page gera log; `notFound()` é reservado a recurso inexistente; dados secundários degradam com log, nunca com fallback para mock (ver `DIR-ARQ-012`).
- **Gatilho (WHEN):** Ao tratar falta de sessão ou retorno de falha (`Result`) em qualquer Server Page.
- **Ação obrigatória (THEN):** Chamar `redirect("/login")` quando não houver sessão. Em falha do dado principal, chamar `notFound()` apenas quando o erro indicar recurso inexistente; para qualquer outra falha, registrar log de erro e renderizar `ErrorView`. Em falha de dado secundário (ex.: movimentos, ciclos, `options`), registrar log de erro e degradar de forma controlada (estado vazio ou aviso na seção) sem derrubar a página.
- **Antipadrão (NEVER):** Omitir checagem de sessão em rotas privadas; chamar `notFound()` para erro técnico/infra; silenciar falhas de carga (principais ou secundárias) sem log; fazer fallback para `infra/mock` (viola `DIR-ARQ-012`).
- **Por quê:** Evita mascarar falhas de banco/infra como 404, garante observabilidade uniforme em todas as rotas (complementando `DIR-ARQ-005`) e impede dados fictícios em produção.
- **Legado que viola:** `wallets`, `recurrences`, `cards`, `categories`, `installments` — ver `.agents/backlog/legacy-frontend.md#dir-fe-002`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** revisão — Sessão, `notFound()` e log de falha dependem do fluxo. Estado: revisão (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U02
- **Implementa:** `DIR-UX-005`

### [DIR-FE-003] Validação de params e searchParams com Zod safeParse em Server Pages

- **Escopo:** `app/**/page.tsx` (incluindo rotas dinâmicas `[id]`, slots paralelos e `@modal/*`).
- **Invariante:** Todo `params` e `searchParams` lido em Server Page é validado via Zod `safeParse` (estendendo `DIR-FE-008`), nunca com `.parse()` nem com conversões manuais isoladas.
- **Primitiva:** `IdParamSchema` e `PaginationSearchParamsSchema` em `lib/schemas/route-params.schema.ts`.
- **Gatilho (WHEN):** Ao ler `params` ou `searchParams` em qualquer Server Page.
- **Ação obrigatória (THEN):** Validar `params` com `safeParse` (usando `IdParamSchema` de `lib/schemas/route-params.schema.ts` quando aplicável) e chamar `notFound()` quando inválido. Validar `searchParams` (filtros, `page`, `pageSize`, `status`) com `safeParse` (usando `PaginationSearchParamsSchema` de `lib/schemas/route-params.schema.ts` para paginação) aplicando defaults seguros em caso de falha ou ausência.
- **Antipadrão (NEVER):** Usar `.parse()` (que lança exceção em URL manipulada); validar `id`, paginação ou filtros manualmente com `Number()`, `parseInt()`, `Number.isInteger()` ou `Math.floor()`; renderizar `ErrorView` (HTTP 200) para `params` de rota inválidos.
- **Por quê:** Evita erros 500 por URLs malformadas, garante semântica HTTP correta (404 para identificador inválido) e unifica a estratégia de validação com `DIR-FE-008`.
- **Legado que viola:** `wallets`, `recurrences`, `cards`, `categories`, `installments`, `operations`, `auth` — ver `.agents/backlog/legacy-frontend.md#dir-fe-003`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** check:rules + revisão — `DIR-FE-003/page-manual-params`. Estado: catraca (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U03

### [DIR-FE-004] Rotas de modal centralizadas na raiz do módulo e fechamento via helper global

- **Escopo:** `app/(private)/<modulo>/@modal/**`, `modules/<modulo>/ui/**` (hooks e views de modal) e `components/**` (sheets/modais de rota).
- **Invariante:** Cada módulo concentra suas rotas interceptadas em um único slot `@modal` na raiz do módulo; abertura não importa helpers de outro módulo de domínio; fechamento usa obrigatoriamente um helper global de fechamento de modal (único local onde `setTimeout` é permitido para fallback de animação).
- **Primitiva:** Helper de abertura de modal (`<caminho: pendente de verificação>`) e helper de fechamento de modal `useRouteModal` em `hooks/use-route-modal.ts`.
- **Gatilho (WHEN):** Ao criar ou alterar rotas interceptadas de modal, navegação para abertura ou lógica de fechamento de modais/sheets de rota.
- **Ação obrigatória (THEN):** Declarar o slot `@modal` apenas na raiz do módulo (usando `(.)` para rotas irmãs e `(...)` para subrotas como `[id]/edit`). Abrir modais com `router.push` ou o helper global de abertura (`useModalHref`, `hooks/use-modal-href.ts`, que preserva a query da tela de fundo). Fechar modais exclusivamente por meio de `useRouteModal` (`hooks/use-route-modal.ts`), que coordena `onOpenChangeComplete`, fallback de `setTimeout` e `router.back()`; modais de formulário que gravam usam `useRouteFormModal` (`hooks/use-route-form-modal.ts`), construído sobre ele.
- **Antipadrão (NEVER):** Duplicar `@modal` dentro de subrotas (`[id]/@modal`); importar helpers de modal de outro módulo de domínio (ex.: `useModalHref`/`useAdjustModal` de `agreements`); chamar `setTimeout` diretamente em hooks de modal fora do helper global; chamar `router.back()` seco cortando a animação.
- **Por quê:** Elimina duplicação de slots e `default.tsx` em subrotas, centraliza a mecânica frágil de fechamento com animação em um único ponto e evita acoplamento entre módulos de domínio.
- **Legado que viola:** `wallets`, `cards`, `recurrences`, `installments`, `categories`, `operations` — ver `.agents/backlog/legacy-frontend.md#dir-fe-004`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** check:rules — `DIR-FE-004/settimeout-outside-route-modal`, `DIR-FE-004/modal-slot-in-subroute`. Estado: catraca (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U05

### [DIR-FE-005] Um default.tsx por slot paralelo declarado na raiz e sem layouts pass-through

- **Escopo:** `app/(private)/**/layout.tsx` e `default.tsx`.
- **Invariante:** Slots paralelos são declarados apenas no `layout.tsx` raiz do segmento, com um `default.tsx` por slot paralelo (incluindo o slot implícito `children` quando exigido pelo Next.js) e nenhum slot `@modal` ou `default.tsx` em subrotas; layouts de subrota só existem se tiverem responsabilidade real.
- **Pré-requisito (verificação Next.js 16):** Antes de ativar qualquer glob de CI ou remover `default.tsx` do slot implícito `children` (`categories/default.tsx`) ou fallbacks `@modal/page.tsx` e `@modal/[...catchAll]/page.tsx` (padrão documentado do Next.js para fechar modais interceptados ao navegar), conferir a documentação da versão instalada em `node_modules/next/dist/docs/`.
- **Gatilho (WHEN):** Ao criar ou alterar `layout.tsx`, slots paralelos ou `default.tsx` nas rotas de um módulo.
- **Ação obrigatória (THEN):** Declarar slots paralelos apenas no `layout.tsx` raiz do segmento e manter `default.tsx` apenas para os slots declarados na raiz (e `children`, se exigido pela versão em `node_modules/next/dist/docs/`). Criar `[id]/layout.tsx` apenas quando houver UI, provider ou lógica própria de layout.
- **Antipadrão (NEVER):** Criar `default.tsx` ou slot `@modal` em subrotas (`@modal/(.)[id]/default.tsx`, `[id]/@modal/default.tsx`) ou em segmentos sem nenhum slot paralelo; renderizar `{modal}` em subrotas (`[id]/layout.tsx`); manter `[id]/layout.tsx` pass-through apenas repassando `{children}`.
- **Por quê:** Alinha o uso de `default.tsx` às regras reais de Parallel Routes do App Router, evita boilerplate redundante em subrotas e mantém coerência com `DIR-FE-004`.
- **Legado que viola:** `wallets`, `cards`, `recurrences`, `operations`, `categories`, `(private)` — ver `.agents/backlog/legacy-frontend.md#dir-fe-005`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** média
- **Verificação:** pendente — Glob de `default.tsx`/layout pass-through só depois de ler `node_modules/next/dist/docs/`. Estado: pendente (mapa em `.agents/backlog/tooling.md`).
- **Status:** pendente de verificação (Next 16)
- **Origem:** matriz UI, U06

### [DIR-FE-006] Estrutura de views com AdaptiveConfig e lógica comum em hooks/

- **Escopo:** `modules/<modulo>/ui/views/**` e `modules/<modulo>/ui/components/**`.
- **Invariante:** Toda pasta em `views/` é uma view adaptativa com `AdaptiveConfig` (`{hook, View}`), e lógica compartilhada entre desktop e mobile vive em `hooks/` (nunca em `shared.ts`); peças controladas apenas por prop ficam em `components/`.
- **Gatilho (WHEN):** Ao criar ou organizar views adaptativas, hooks de viewport ou diálogos auxiliares de um módulo.
- **Ação obrigatória (THEN):** Estruturar toda pasta em `views/` com `index.ts`, `types.ts`, `desktop/`, `mobile/` e `AdaptiveConfig` (`hook.ts` na raiz quando o hook for único, ou `desktop/hook.ts` + `mobile/hook.ts` quando variar por viewport). Colocar lógica compartilhada entre viewports em `hooks/`. Mover dialogs ou componentes que apenas recebem contexto por prop (sem `AdaptiveConfig`) para `components/`.
- **Antipadrão (NEVER):** Criar `shared.ts` dentro de `views/`; colocar em `views/` componentes sem `AdaptiveConfig` controlados apenas por props ou arquivos soltos fora de pastas de view.
- **Por quê:** Mantém previsibilidade total ao abrir `views/`, evita que `shared.ts` vire arquivo-lixeira e separa claramente views adaptativas de componentes controlados.
- **Legado que viola:** `recurrences`, `installments`, `auth`, `categories` — ver `.agents/backlog/legacy-frontend.md#dir-fe-006`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** média
- **Verificação:** check:rules + revisão — `DIR-FE-006/views-shared-ts`; estrutura `desktop/`+`mobile/` em revisão. Estado: catraca (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U07, U08

### [DIR-FE-007] Filtros na URL e paginação/scroll infinito no servidor

- **Escopo:** `modules/<modulo>/ui/views/**` e `modules/<modulo>/ui/hooks/**` (listas, filtros e paginação).
- **Invariante:** Filtros vivem na URL como fonte de verdade; filtragem e paginação acontecem no servidor (desktop via URL, mobile via Server Action no scroll infinito), respeitando a exceção de horizonte/estado derivado da `DIR-ARQ-001`.
- **Gatilho (WHEN):** Ao implementar listas filtráveis, paginação desktop ou scroll infinito mobile em um módulo.
- **Ação obrigatória (THEN):** Sincronizar filtros na URL e validá-los via `safeParse` (`DIR-FE-003` / `DIR-FE-008`). No desktop, paginar via parâmetros de URL recarregando a Server Page. No mobile, receber a primeira página da Server Page e carregar as páginas seguintes via Server Action de leitura. Apenas listas enquadradas na exceção de horizonte/estado derivado (`DIR-ARQ-001`) podem fatiar localmente no cliente.
- **Antipadrão (NEVER):** Filtrar no cliente importando helpers de `infra/mock` (viola `DIR-ARQ-012`); fazer `slice` local no mobile fora da exceção da `DIR-ARQ-001`; manter filtros de lista apenas em estado local sem refletir na URL.
- **Por quê:** Garante consistência com `DIR-ARQ-001`, evita duplicar lógica de filtro entre backend e frontend e preserva estado de busca ao recarregar ou compartilhar a URL.
- **Legado que viola:** `wallets`, `recurrences`, `cards`, `installments`, `categories`, `cycles`, `movements` — ver `.agents/backlog/legacy-frontend.md#dir-fe-007`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** revisão — Filtros na URL e paginação no servidor. Estado: revisão (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U09, U10
- **Implementa:** `DIR-UX-007`

### [DIR-FE-008] Pipeline único em Server Actions, sem try/catch local

- **Escopo:** `modules/<modulo>/ui/actions/**`.
- **Invariante:** Toda Server Action (leitura ou escrita) segue `getSession` → `safeParse` quando recebe entrada → Factory → `Promise<Result<T>>` (`DIR-ARQ-006`), sem `try/catch` local; chamar Factory de outro módulo só é permitido para domínios transversais com contrato explícito de escopo.
- **Gatilho (WHEN):** Ao criar ou alterar qualquer Server Action de leitura ou escrita em `ui/actions/`.
- **Ação obrigatória (THEN):** Validar sessão, validar parâmetros de entrada (filtros, paginação e payload) com `Schema.safeParse` usando schema Zod declarado em `models/` e devolver `failure(parsed.error.issues[0]?.message ?? "Filtros inválidos")` em caso de erro, invocar a Factory do módulo (ou de módulo transversal com contrato explícito, como `AgreementFactory` com `scope`) e declarar retorno explícito `Promise<Result<T>>` (`DIR-ARQ-006`). Deixar o encapsulamento de falhas e mensagens genéricas para a camada de aplicação (`DIR-ARQ-003` / `DIR-ARQ-004`).
- **Antipadrão (NEVER):** Passar filtros crus para o use case confiando apenas no TypeScript; usar `.parse(...)` com `try/catch` expondo `error.message` bruto do Zod; omitir `safeParse` (quando há parâmetros) ou tipo de retorno explícito em actions de leitura; envolver a chamada do Use Case em `try/catch` na action; retornar `failure(error.message)` (viola `DIR-ARQ-004`); chamar Factory de outro módulo de domínio sem contrato transversal.
- **Atenção (sessão):** o `proxy.ts` (`AuthMiddlewareGuard`) deixa passar todo `POST`, então nenhuma Server Action é protegida por ele; `getSession` na própria action é a única barreira de autenticação.
- **Por quê:** Elimina assimetria entre leitura e escrita, evita vazamento de mensagens técnicas (`DIR-ARQ-004`) e impede acoplamento silencioso entre módulos na camada de UI.
- **Legado que viola:** `wallets`, `recurrences`, `auth`, `cards`, `categories`, `cycles`, `installments`, `operations`, `storage` — ver `.agents/backlog/legacy-frontend.md#dir-fe-008` e `.agents/backlog/legacy-backend.md#dir-arq-007` (validação de filtros, absorvida).
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** check:rules + revisão — `DIR-FE-008/action-without-session`, `DIR-FE-008/action-try-catch`, `DIR-FE-008/action-parse`, `DIR-FE-008/action-error-message`. Estado: catraca (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U11, U13; absorve `DIR-ARQ-007` (Auditoria B14)

### [DIR-FE-009] Escopo de revalidatePath e invalidação entre módulos

- **Escopo:** `modules/<modulo>/ui/actions/**` (actions de escrita).
- **Invariante:** Actions de escrita revalidam as rotas específicas afetadas do próprio módulo (reservando `"layout"` apenas quando a mutação impacta o layout compartilhado ou múltiplas subrotas simultaneamente) e só revalidam rotas de outro módulo quando a escrita altera dado exibido lá, com justificativa explícita.
- **Gatilho (WHEN):** Ao chamar `revalidatePath` em qualquer Server Action de escrita.
- **Ação obrigatória (THEN):** Revalidar as rotas concretas do próprio módulo afetadas pela mutação (ex.: `/<modulo>` e `/<modulo>/${id}`). Usar `"layout"` apenas quando necessário para múltiplas subrotas/layout compartilhado, com o comentário `// revalidate-layout: <motivo>` na linha imediatamente anterior (lido por `npm run check:rules`). Se a escrita alterar contadores ou vínculos exibidos em outro módulo (ex.: `/categories`), revalidar a rota externa com comentário curto explicando a dependência.
- **Antipadrão (NEVER):** Aplicar `revalidatePath("/<modulo>", "layout")` por reflexo em toda escrita; revalidar rotas de outros módulos sem justificativa explícita; omitir `revalidatePath` em escritas que alteram dados exibidos em SSR.
- **Por quê:** Evita invalidação excessiva de cache em toda a árvore do módulo sem deixar telas dependentes de outros módulos com dados obsoletos.
- **Legado que viola:** `wallets`, `recurrences`, `cards`, `categories`, `installments`, `operations`, `auth` — ver `.agents/backlog/legacy-frontend.md#dir-fe-009`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** média
- **Verificação:** check:rules + revisão — `DIR-FE-009/revalidate-layout`; invalidação entre módulos em revisão. Estado: catraca (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U12

### [DIR-FE-010] Schemas dedicados por operação e Wizards com useFormContext e sub-schema por step

- **Escopo:** `modules/<modulo>/ui/**` (formulários, wizards e hooks de form) e schemas de entrada associados.
- **Invariante:** Cada operação de formulário (`Create`, `Update`, `Adjust`) usa seu próprio schema Zod; wizards multi-step compartilham estado via `FormProvider`/`useFormContext` e validam cada etapa com sub-schema (`.pick()`), nunca acessando `.shape.<campo>` diretamente.
- **Gatilho (WHEN):** Ao criar ou alterar formulários React Hook Form ou wizards multi-step em um módulo.
- **Ação obrigatória (THEN):** Declarar schema dedicado por operação (podendo derivar de um schema base via `.pick()`, `.omit()` ou `.extend()`). Em wizards, envolver as etapas em `FormProvider`, consumir via `useFormContext` e validar cada step com sub-schema explícito.
- **Antipadrão (NEVER):** Reutilizar `Create*Schema` ou schema genérico único em formulários de edição; acessar `schema.shape.<campo>` para validar campos individuais em wizards.
- **Por quê:** Evita acoplamento acidental entre criação e edição quando os campos divergem e impede quebras em tempo de execução quando schemas passam a usar `.refine()` ou `.superRefine()`.
- **Legado que viola:** `wallets`, `cards`, `categories`, `operations` — ver `.agents/backlog/legacy-frontend.md#dir-fe-010`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** média
- **Verificação:** check:rules + revisão — `DIR-FE-010/schema-shape`. Estado: catraca (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U14

### [DIR-FE-011] Preservação do Result Pattern no cliente e consistência de toasts

- **Escopo:** `modules/<modulo>/ui/**` e `hooks/**` (chamadas de Server Actions no cliente e feedback de toast).
- **Invariante:** Falhas de domínio retornadas via `Result` (`!result.success`) nunca são convertidas em exceção (`throw`); o cliente trata `result.success` diretamente com toast e reserva `catch` para falhas inesperadas, mantendo prioridade consistente de toast em fluxos equivalentes.
- **Gatilho (WHEN):** Ao consumir o retorno de uma Server Action em componentes ou hooks client-side.
- **Ação obrigatória (THEN):** Verificar `result.success` diretamente: em sucesso, exibir toast de sucesso; em falha (`!result.success`), exibir toast de erro com `result.error`. No bloco `catch` (exceção inesperada de rede/runtime), registrar `console.error` e exibir toast genérico (`"Erro inesperado"`). Manter convenção uniforme de `priority` (ex.: `priority: "high"` em ações críticas/confirmações) entre fluxos equivalentes.
- **Antipadrão (NEVER):** Converter `!result.success` em `throw new Error(result.error)` dentro de hooks ou handlers (ou exigir contrato `Promise<void>` que force o caller a lançar exceção); omitir `catch` com `console.error` + toast genérico; vazar `error.message` no `catch`; omitir `priority` padronizada em fluxos equivalentes.
- **Por quê:** Mantém o Result Pattern íntegro de ponta a ponta (backend → action → cliente), evita que erros esperados de domínio caiam no `catch` como `"Erro inesperado"` e garante feedback visual uniforme.
- **Legado que viola:** `wallets`, `recurrences`, `cards`, `categories`, `auth`, `operations`, `installments`, `storage` — ver `.agents/backlog/legacy-frontend.md#dir-fe-011`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** check:rules + revisão — `DIR-FE-011/throw-result-error`; `catch` e prioridade de toast em revisão. Estado: catraca (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U15
- **Implementa:** `DIR-UX-006`

### [DIR-FE-012] Estados de submitting em forms/wizards e Skeleton em carregamentos assíncronos

- **Escopo:** `modules/<modulo>/ui/**` e `components/form/**` (formulários, wizards e views com carregamento assíncrono/Suspense).
- **Invariante:** Todo botão de submit (incluindo o passo final de wizards) desabilita e exibe `Loader2` lendo `isSubmitting` do próprio hook (`useWizard` ou `formState.isSubmitting`); carregamentos assíncronos client-side ou via `Suspense`/`loading.tsx` exibem Skeleton dedicado.
- **Gatilho (WHEN):** Ao implementar formulários, wizards multi-step ou estados de carregamento visíveis em views.
- **Ação obrigatória (THEN):** Consumir `isSubmitting` diretamente de `useWizard` ou `formState.isSubmitting` para bloquear o botão e exibir `Loader2`. Criar e renderizar um Skeleton dedicado (ex.: `ProfileSkeleton`) sempre que houver carregamento assíncrono no cliente ou boundary de `Suspense`/`loading.tsx`.
- **Antipadrão (NEVER):** Deixar forms ou wizards sem controle de `isSubmitting`/`Loader2` (ou dependendo de prop opcional fácil de esquecer); exibir tela vazia, empty state ou spinner genérico solto no lugar de Skeleton em carregamentos de view/perfil.
- **Por quê:** Previne duplo submit em operações de escrita e mantém feedback visual consistente sem saltos de layout.
- **Legado que viola:** `recurrences`, `wallets`, `cards`, `categories`, `installments` — ver `.agents/backlog/legacy-frontend.md#dir-fe-012`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** média
- **Verificação:** revisão — Estado de envio e Skeleton. Estado: revisão (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U16
- **Implementa:** `DIR-UX-002`, `DIR-UX-003`

### [DIR-FE-013] Globais agnósticos de domínio (sem @/modules nem vocabulário de entidade)

- **Escopo:** `components/**` e `hooks/**` (globais).
- **Invariante:** Componentes e hooks globais nunca importam `@/modules/**` nem carregam vocabulário, rótulos ou defaults de entidades de domínio.
- **Gatilho (WHEN):** Ao criar ou alterar qualquer componente em `components/**` ou hook em `hooks/**`.
- **Ação obrigatória (THEN):** Manter `components/**` e `hooks/**` globais livres de imports `@/modules/**` e de nomes/textos padrão de entidades específicas, recebendo dados, rótulos e callbacks via props ou composição no nível de `app/`.
- **Antipadrão (NEVER):** Importar `@/modules/**` dentro de `components/**` ou `hooks/**` globais; usar nomes ou defaults de domínio em globais (ex.: `walletName`, `entityName = "Carteira"`, `"Nova Operação"`).
- **Por quê:** Evita dependências circulares entre infraestrutura global e módulos de domínio e impede vazamento de vocabulário de uma entidade para outras telas.
- **Legado que viola:** `components` — ver `.agents/backlog/legacy-frontend.md#dir-fe-013`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** check:rules + revisão — `DIR-FE-013/global-imports-module`; vocabulário de domínio em revisão. Estado: catraca (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U17, U18

### [DIR-FE-014] Organização de menu-actions por superfície e montagem de contexto em hooks

- **Escopo:** `modules/<modulo>/ui/menu-actions/**` e hooks das views consumidoras.
- **Invariante:** Ações de menu são organizadas em `menu-actions/` com um arquivo por superfície (`overview.ts`, `list.ts`, `profile.ts` e arquivos extras apenas para sub-entidades reais, como `cycles.ts`) mais `types.ts`; o objeto de contexto com callbacks é montado no hook da view (`hook.ts` ou `hooks/`), nunca em `shared.ts`.
- **Gatilho (WHEN):** Ao criar ou alterar ações de menu de contexto (listas, overview, perfil ou sub-entidades) de um módulo.
- **Ação obrigatória (THEN):** Declarar cada superfície de menu em seu próprio arquivo dentro de `menu-actions/` e centralizar os tipos de contexto/callbacks em `types.ts`. Montar o contexto de ações dentro do hook da view (`DIR-FE-006`). Manter ações simétricas coerentes com o fluxo da superfície (ex.: `restore` presente quando a lista suporta restauração).
- **Antipadrão (NEVER):** Definir listas de ações de menu inline dentro de componentes de tabela/card; montar o contexto de ações em `shared.ts` (viola `DIR-FE-006`); misturar ações de sub-entidades distintas em um único arquivo monolítico.
- **Por quê:** Mantém descoberta previsível entre módulos, acomoda sub-entidades sem inchar `profile.ts` e evita que `shared.ts` vire ponto paralelo de lógica de view.
- **Legado que viola:** `wallets`, `recurrences`, `installments`, `cards`, `categories` — ver `.agents/backlog/legacy-frontend.md#dir-fe-014`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** baixa
- **Verificação:** revisão — Organização de menu-actions. Estado: revisão (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U19

### [DIR-FE-015] Fluxo de arquivar/restaurar por estado local, com confirmação e via revalidatePath

- **Escopo:** `modules/<modulo>/ui/**` e `hooks/use-confirm-action.ts` (views, listas de arquivados e hooks de arquivamento/restauração). Diálogos de arquivar/restaurar usam `useConfirmAction`.
- **Invariante:** Diálogos de arquivar/restaurar abrem por estado local (nunca por query param), exigem confirmação consistente em todas as superfícies (incluindo listas de arquivados) e atualizam a UI via `revalidatePath` da Server Action, sem `router.refresh()` manual.
- **Gatilho (WHEN):** Ao implementar ou alterar fluxos de arquivar, restaurar ou toggles de status (como ativar/desativar) em qualquer superfície do módulo.
- **Ação obrigatória (THEN):** Controlar a abertura de diálogos de confirmação por estado local. Exigir confirmação tanto para arquivar quanto para restaurar em overview, perfil e lista de arquivados; reservar execução direta (sem confirmação, com toast) apenas para toggles rápidos não-destrutivos (como ativar/desativar). Garantir que a Server Action revalide as rotas afetadas (`DIR-FE-009`) em vez de chamar `router.refresh()` no cliente.
- **Antipadrão (NEVER):** Abrir diálogos de confirmação via `?archive=`/`?restore=` na URL; restaurar sem confirmação na lista de arquivados; chamar `router.refresh()` manualmente após escrita para compensar `revalidatePath` incompleto; manter hooks de modal mortos/sem uso.
- **Por quê:** Evita poluir URL e histórico do navegador com diálogos transitórios, previne ações acidentais em listas de arquivados e elimina refreshes manuais redundantes no cliente.
- **Legado que viola:** `wallets`, `recurrences`, `cards`, `categories`, `installments`, `operations` — ver `.agents/backlog/legacy-frontend.md#dir-fe-015`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** média
- **Verificação:** check:rules + revisão — `DIR-FE-015/router-refresh`, `DIR-FE-015/archive-query-param`; confirmação em revisão. Estado: catraca (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U05, U20
- **Implementa:** `DIR-UX-001`

### [DIR-FE-016] Centralização de temas e rótulos de status

- **Escopo:** `modules/<modulo>/ui/themes/**` e componentes que exibem badges/estados de domínio.
- **Invariante:** O estado genérico de arquivamento usa componente/estilo global; qualquer módulo com status próprios de domínio (ou sub-entidades, como ciclos) centraliza rótulos, classes de cor e ícones em arquivos dentro de `ui/themes/`, sem cores de status inline.
- **Gatilho (WHEN):** Ao exibir badges, rótulos ou cores de status/estado (incluindo arquivamento ou estados de sub-entidades) em qualquer view ou componente.
- **Ação obrigatória (THEN):** Reutilizar o componente/estilo global para estado arquivado (`ArchivedBadge`, `components/archived/archived-badge.tsx`). Para módulos com 2 ou mais status de domínio (ou sub-entidades com estados próprios), declarar os mapas de rótulos, cores e ícones em `ui/themes/` (nome de arquivo livre conforme a granularidade do módulo) e consumi-los via badge/componente dedicado.
- **Antipadrão (NEVER):** Repetir rótulos de arquivamento (`"Arquivada"`, `"Arquivado"`, `"Categoria arquivada"`) inline com estilos divergentes entre superfícies; aplicar classes de cor de status inline (ex.: `text-rose-*` em ciclos) fora de `ui/themes/`; espalhar ícones de status fora dos mapas de tema.
- **Por quê:** Garante consistência visual entre todas as superfícies sem engessar a divisão de arquivos dentro de `ui/themes/` nem criar boilerplate em módulos que só diferenciam ativo × arquivado.
- **Legado que viola:** `categories`, `installments` — ver `.agents/backlog/legacy-frontend.md#dir-fe-016`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** baixa
- **Verificação:** check:rules + revisão — `DIR-FE-016/archived-literal`; cores de status em revisão. Estado: catraca (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U21
- **Implementa:** `DIR-UX-004`

### [DIR-FE-017] Formatação via helpers globais e extração de estado derivado

- **Escopo:** `modules/<modulo>/ui/**` (views, componentes e helpers de formatação/estado).
- **Invariante:** Dinheiro e datas usam sempre os formatadores globais (`AmountSpan`/`formatMoney`, e `formatCivilDate`/`formatInstant` conforme `DIR-ARQ-002`), nunca `Intl` ou `date-fns` diretamente em views/componentes; formatações de regra de negócio e cálculos de estado derivado vivem em funções puras dedicadas.
- **Primitiva:** `formatCivilDate` e `formatInstant` em `lib/formatters.ts`.
- **Gatilho (WHEN):** Ao formatar valores monetários, datas ou calcular estados derivados para exibição na UI.
- **Ação obrigatória (THEN):** Usar `AmountSpan`/`formatMoney` para valores monetários e `formatCivilDate`/`formatInstant` de `lib/formatters.ts` alinhados a `DIR-ARQ-002`. Extrair formatações específicas de domínio (ex.: `formatRecurrenceDue`) e cálculos de estado derivado (ex.: `getRecurrenceStatus`) para funções puras fora do JSX.
- **Antipadrão (NEVER):** Chamar `Intl.NumberFormat`/`Intl.DateTimeFormat` ou `date-fns` (`format` + `ptBR`) diretamente em views/componentes; embutir condicionais de estado derivado inline no JSX.
- **Por quê:** Garante locale, fuso e formatação consistentes em toda a aplicação, reforça `DIR-ARQ-002` na camada de UI e facilita testar regras de estado derivado isoladamente.
- **Legado que viola:** `wallets`, `recurrences`, `categories`, `installments`, `movements`, `cards` — ver `.agents/backlog/legacy-frontend.md#dir-fe-017`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** média
- **Verificação:** check:rules + revisão — `DIR-FE-017/date-fns-in-ui`; estado derivado em revisão. Estado: catraca (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U22
- **Implementa:** `DIR-UX-009`

### [DIR-FE-018] Detecção de viewport no servidor via getDeviceViewport + ViewContainer

- **Escopo:** `app/(private)/<modulo>/**/page.tsx` e `modules/<modulo>/ui/**`.
- **Invariante:** Views adaptativas (com variação desktop/mobile) resolvem o viewport no servidor com `getDeviceViewport` e renderizam via `ViewContainer`; rotas sem variação desktop/mobile (`archived`, `login`, `signup`) não exigem `ViewContainer`.
- **Gatilho (WHEN):** Ao criar ou alterar qualquer view ou componente com variação estrutural entre desktop e mobile.
- **Ação obrigatória (THEN):** Chamar `getDeviceViewport()` na Server Page e delegar a renderização ao `ViewContainer`.
- **Antipadrão (NEVER):** Usar `useMediaQuery` ou `useIsMobile()` no cliente para alternar renderização desktop/mobile (causa hydration mismatch/flash) ou renderizar desktop e mobile juntos escondendo com `hidden md:block`.
- **Por quê:** Evita flash de layout, erros de hidratação e montagem dupla de árvore React no cliente.
- **Legado que viola:** `categories` — ver `.agents/backlog/legacy-frontend.md#dir-fe-018`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** check:rules — `DIR-FE-018/client-viewport`. Estado: catraca (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U04

### [DIR-FE-019] Carga inicial sempre via Server Page (sem useEffect de fetch no mount)

- **Escopo:** `app/(private)/<modulo>/**/page.tsx` e `modules/<modulo>/ui/**`.
- **Invariante:** Os dados iniciais de uma tela são carregados na Server Page e entregues via prop `data`; o cliente só chama Server Actions para páginas seguintes, filtros subsequentes ou mutações.
- **Gatilho (WHEN):** Ao implementar o carregamento inicial de dados de uma view ou modal.
- **Ação obrigatória (THEN):** Carregar os dados iniciais na Server Page (via Factory, conforme `DIR-FE-001`) e passar por prop para a view.
- **Antipadrão (NEVER):** Buscar os dados iniciais dentro de `useEffect` no mount de Client Components.
- **Por quê:** Preserva SSR, elimina waterfalls de rede no cliente e evita estados de loading desnecessários na primeira renderização.
- **Legado que viola:** `categories`, `movements`, `cycles`, `operations` — ver `.agents/backlog/legacy-frontend.md#dir-fe-019`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** revisão — Fetch no mount; heurística textual daria muito falso positivo. Estado: revisão (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U09

### [DIR-FE-020] Fronteira entre módulos em ui/ via fachada pública ou composição em app/

- **Escopo:** `modules/<modulo>/ui/**`.
- **Invariante:** Um módulo não faz imports profundos de arquivos internos de `ui/` de outro módulo de domínio; reutilização entre módulos ocorre apenas via fachada pública (`index.ts`) do módulo ou por composição na `app/**/page.tsx`.
- **Decisão:** `DEC-001` (`.agents/backlog/decisions.md`): fachada pública em `modules/<modulo>/ui/index.ts`, importada como `@/modules/<modulo>/ui`.
- **Gatilho (WHEN):** Ao precisar reutilizar componentes, hooks ou utilitários de outro módulo de domínio dentro de `modules/<modulo>/ui/**`.
- **Ação obrigatória (THEN):** Promover utilitários genéricos para global, importar apenas da fachada pública (`index.ts`) do módulo fornecedor ou compor os módulos na `app/**/page.tsx`.
- **Antipadrão (NEVER):** Fazer imports profundos de arquivos internos de outro módulo (`@/modules/<outro>/ui/...`).
- **Por quê:** Impede acoplamento interno entre módulos de domínio e permite evoluir a estrutura interna de um módulo sem quebrar outros.
- **Legado que viola:** `recurrences`, `cards`, `installments`, `movements`, `operations`, `auth` — ver `.agents/backlog/legacy-frontend.md#dir-fe-020`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** check:rules — `DIR-FE-020/deep-cross-module-ui`. Estado: catraca (mapa em `.agents/backlog/tooling.md`).
- **Status:** ativa (decidida em `DEC-001`)
- **Origem:** matriz UI, U17, U18 (desmembrada da antiga DIR-FE-013)

### [DIR-FE-021] Componentes canônicos orientados a contrato de apresentação (sem `scope` nem `switch` de contexto)

- **Escopo:** `modules/*/ui/components/**` e `modules/*/ui/themes/**` (componentes compartilhados entre módulos).
- **Invariante:** Componentes canônicos reutilizados entre contextos consomem um contrato semântico fechado (projetado no backend conforme `DIR-ARQ-013`), traduzido em aparência por mapas fixos em `ui/themes/` que leem só valores semânticos, e não recebem `scope` nem ramificam por tipo de entidade ou contexto (`if (scope === ...)` / `switch` por contexto). _(Regime: código novo obrigatório, legado em catraca.)_
- **Gatilho (WHEN):** Ao criar, estender ou consumir um componente canônico compartilhado entre diferentes contextos de domínio (ex.: carteira, cartão, recorrência, parcelamento).
- **Ação obrigatória (THEN):** Renderizar a partir do contrato semântico (ex.: `MovementListItem`: `kind`, `typeLabel`, `effect`, `favorable`, `links`), traduzindo-o em sinal, cor, ícone, prefixo e rota por mapas fixos sem ramo por contexto. Suportar novos contextos criando um novo mapper/produtor no backend (`DIR-ARQ-013`), sem editar o componente nem temas centrais. Quando um contexto exigir variação estrutural real, estender o componente por composição ou props opcionais agnósticas de entidade.
- **Antipadrão (NEVER):** Passar `scope` (`"WALLET" | "CARD" | ...`) ou tipo de entidade para o componente/tema decidir rótulos, sinais, ícones ou links; abrir `switch`/`if` por contexto em `ui/themes/` ou `presentation.ts` a cada nova entidade.
- **Por quê:** Mantém o componente canônico aberto para novos contextos sem exigir refatoração contínua a cada entidade nova, garantindo o princípio aberto-fechado na UI.
- **Legado que viola:** nenhum conhecido — ver `.agents/backlog/legacy-frontend.md#dir-fe-021`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** revisão — Ausência de `scope` e condicionais de contexto em componentes canônicos. Estado: revisão.
- **Status:** confirmada
- **Origem:** Piloto de contrato (`installment-profile`) e análise de `movements` / `cycles` (12/2026)
- **Implementa:** `DIR-UX-004`, `DIR-UX-010`

### [DIR-FE-022] Catálogo obrigatório de componentes canônicos de domínio

- **Escopo:** `app/(private)/**/page.tsx` e `modules/*/ui/**`.
- **Invariante:** Superfícies que exibem listas padronizadas de domínio reutilizam obrigatoriamente o componente canônico via fachada pública do módulo dono (`DIR-FE-020`), alimentado pelo respectivo contrato de apresentação (`DIR-ARQ-013` / `DIR-FE-021`). _(Regime: código novo obrigatório, legado em catraca.)_
- **Catálogo atual:**
  - **Lista de movimentações / extrato:** componente canônico de `movements` (`@/modules/movements/ui`) ← contrato `MovementListItem` (`@/modules/movements/models`).
  - **Lista de ciclos / parcelas / faturas:** componente canônico de `cycles` (`@/modules/cycles/ui`) ← contrato `CycleListItem` (`@/modules/cycles/models`). Navegação por bloco de tempo: `HorizonNavigatorDesktop`/`HorizonNavigatorMobile`, do mesmo módulo ← `MacroHorizonInfo`.
  - **Linha de lista mobile e gaveta do item (qualquer entidade):** `MobileListRow` e `EntityDrawer` + `DrawerHeader` — ver `DIR-FE-023`.
  - _(Extensível: novos padrões de UI consolidados entram nesta tabela.)_
- **Gatilho (WHEN):** Ao desenhar o contrato ou implementar qualquer tela que exiba extrato/movimentações ou lista de ciclos/parcelas/faturas.
- **Ação obrigatória (THEN):** Projetar a consulta do backend para o contrato canônico correspondente (`DIR-ARQ-013`) e renderizar o componente canônico via fachada pública (`DIR-FE-020`). No mobile, a linha canônica é enxuta e o toque abre a gaveta canônica do item (`DIR-UX-011`; ex.: `CycleItemActionsDrawer`, `StatementItemActionsDrawer`); quem consome passa as ações, nunca monta outro cabeçalho. A linha e a gaveta seguem `DIR-FE-023`.
- **Antipadrão (NEVER):** Criar uma lista paralela específica do módulo para movimentações ou ciclos (ex.: `recurrence-cycle-list`) duplicando anatomia, estados e formatação.
- **Por quê:** Garante consistência visual e comportamental em todo o produto e evita que cada tela reimplemente listas de domínio do zero.
- **Implementa:** `DIR-UX-011`
- **Legado que viola:** nenhum conhecido.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** revisão — Uso do componente canônico conforme catálogo. Estado: revisão.
- **Status:** confirmada
- **Origem:** Piloto de contrato (`installment-profile`) e consolidação de padrões de UI (12/2026)

### [DIR-FE-023] Lista mobile com `MobileListRow`, gaveta com `EntityDrawer`/`DrawerHeader` e mapa linha × painel junto da linha

- **Escopo:** `modules/*/ui/**` (listas mobile de domínio e a gaveta aberta pelo toque no item).
- **Invariante:** Toda lista mobile de domínio monta cada linha com `MobileListRow` dentro de `MobileList` (`@/components/mobile-list`) e abre o item com `EntityDrawer`, cujo cabeçalho é sempre o `DrawerHeader` centralizado (`@/components/entity-drawer`), montados por composição. O componente de linha de cada módulo traz, no comentário de topo, o **mapa linha × painel** da `DIR-UX-012`: o destino de cada informação do item.
- **Primitivas:**
  - `MobileListRow`: `media` (avatar de 32px, `size-8`), `title`, `meta`, `value` (um só), `caption` (situação ou legenda), `progress` (barra de 2px na borda), `dimmed` (item fora de uso). Agrupamento: `MobileListSection` entre as linhas, com os grupos feitos no cliente por `groupAdjacent` (`lib/group-adjacent.ts`) sobre a ordem do servidor.
  - `EntityDrawer` (compound): `EntityDrawer` (raiz: `open`, `onOpenChange`, `trigger`) → `DrawerHeader` → `EntityDrawer.Summary` (opcional; só o complemento do valor do cabeçalho, nunca o repete: usado × limite, pago × em aberto; ex.: `ProgressSummary`) → `EntityDrawer.Details` com `EntityDrawer.Detail label` → `EntityDrawer.Links` com `EntityDrawer.Link` (`DIR-FE-024`) → `EntityDrawer.Actions` → `EntityDrawer.DangerActions`. `Actions` e `DangerActions` recebem o mesmo catálogo e `context`: a primeira mostra as ações comuns, a segunda só as `variant: "destructive"`, numa caixa à parte. Seções alinhadas à esquerda, em caixas com borda.
  - `DrawerHeader` (compound, único para todas as entidades, sempre centralizado): `DrawerHeader.Leading` (a mesma imagem da linha, em 48px: `size-12`, raio de 12px, ícone de 24px; tamanhos `xl` nos avatares de módulo e `2xl` no `BalanceAvatar`), `DrawerHeader.Title` (15px, até duas linhas equilibradas), `DrawerHeader.Value` (texto já formatado; `tone`: `success` receita/saldo positivo, `danger` despesa, `neutral`, `muted` fora de uso; 20px, desce para 18px quando longo, nunca quebra nem corta), `DrawerHeader.Meta` com `DrawerHeader.Context` (sem "· " inicial) e `DrawerHeader.Badge` opcional, depois do contexto. Nenhuma ação dentro do cabeçalho.
  - Situação compacta: `StatusPill` (`@/components/status-pill`); o módulo mapeia o seu vocabulário para `StatusTone` no próprio tema (ex.: `RECURRENCE_STATUS_THEMES[status].tone`). Exceção em texto: `STATUS_TEXT_TONE_CLASSES`.
  - Formas curtas: `formatMoneyShort`, `formatRelativeInstant`, `formatCivilDateLabel` (`lib/formatters.ts`, `DIR-FE-017`).
- **Formato do mapa** (comentário de topo do componente de linha, uma entrada por destino usado):

  ```ts
  /**
   * Linha × painel (DIR-UX-012)
   * - Meta: vencimento ("Vence dia 15")
   * - Legenda: situação; sem situação, a categoria
   * - Imagem/cor: ícone e cor da categoria; cor do valor pela direção
   * - Só exceção: frequência diferente de mensal
   * - Só no painel: frequência, próximo vencimento
   * - Vínculo: categoria
   */
  ```

  Destinos válidos: `Meta`, `Legenda`, `Valor`, `Imagem/cor`, `Cabeçalho do grupo`, `Só exceção`, `Barra`, `Forma curta`, `Só no painel`, `Vínculo`.
- **Gatilho (WHEN):** Ao criar uma lista mobile de domínio, acrescentar uma informação ao item ou mudar o que a linha ou a gaveta mostram.
- **Ação obrigatória (THEN):** Escrever ou atualizar o mapa linha × painel antes da linha; montar a linha com `MobileListRow` e a gaveta por composição com `EntityDrawer` e `DrawerHeader`; conferir que tudo o que está em `Só no painel` aparece em `Details` ou `Summary`, e o que está em `Vínculo` aparece em `Links`. Ações e detalhes vêm do módulo; a anatomia, não.
- **Antipadrão (NEVER):** Linha com `ListItem`/`ListItemFooter` (`@/components/list-item`) ou layout próprio; cabeçalho de gaveta montado à mão, variante de cabeçalho por entidade, prop de alinhamento ou cabeçalho alinhado à esquerda; `ActionsDrawer` direto para item de lista (sem resumo e detalhes); `Summary` repetindo o valor do cabeçalho; linha sem o mapa linha × painel; separar ações destrutivas à mão.
- **Por quê:** Todas as listas ficam iguais na mão do usuário, a altura da linha não cresce, e a decisão do que foi para o painel fica registrada e revisável em vez de implícita no JSX.
- **Implementa:** `DIR-UX-011`, `DIR-UX-012`
- **Legado que viola:** `cards`, `wallets`, `recurrences` (listas de arquivados), `categories` (árvore de categorias) — ver `.agents/backlog/legacy-frontend.md#dir-fe-023`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** check:rules — `DIR-FE-023/list-item-row` (import de `@/components/list-item` em UI de módulo) `DIR-FE-023/row-without-map` (arquivo que usa `<MobileListRow` sem o comentário `Linha × painel`) e `DIR-FE-023/actions-drawer-in-module` (`ActionsDrawer` importada em UI de módulo); a distribuição em si, em revisão. Estado: catraca (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** padrão de lista mobile e painel do item (12/2026)

### [DIR-FE-024] Vínculos na gaveta: `EntityDrawer.Link` só desenha, o módulo de origem monta

- **Escopo:** `modules/*/ui/**` (gavetas de item), `components/entity-drawer/`, `lib/routes.ts`.
- **Invariante:** O bloco de vínculos é montado pela gaveta do módulo de origem, a partir das referências do item (`DIR-ARQ-016`), com `EntityDrawer.Links` e `EntityDrawer.Link`. O componente global só desenha: não conhece entidade, relação nem rota.
- **Quem decide o quê:**

  | Parte | Decide |
  | --- | --- |
  | Mapper da origem | com quem o item se liga (a `EntityOption`) e, em `links`, o rótulo da relação |
  | Gaveta do módulo de origem | quais referências viram vínculo, o `href` e, em campo nomeado, o rótulo |
  | `EntityDrawer.Link` | a aparência |

- **Primitivas:**
  - `EntityDrawer.Link`: `media`, `label` (relação, 11px, secundário), `name` (12.5px, peso 500, até duas linhas) e `href`; desenha a seta. A linha inteira é um `Link` do Next, com no mínimo 44px de altura e estados de hover e toque. `EntityDrawer.Links` sem filhos não desenha o bloco.
  - `EntityAvatar` (`@/components/entity-avatar`): imagem de 32px feita só com `name`, `icon` e `color`, isto é, com a `EntityOption`; sem ícone nem cor, as iniciais. O vínculo não importa o avatar do módulo de destino.
  - `lib/routes.ts`: um arquivo só, com uma função pura de uma linha por página de entidade (`walletHref(id)`, `cardHref(id, period?)`, `recurrenceHref(id)`, `installmentHref(id)`, `categoryHref(id)`). É a lista de endereços do app: não importa nada e não diz quem se liga a quem. Fica fora das fachadas (`DIR-FE-020`) porque elas carregam os componentes junto: os módulos já importam a de `movements`, e `movements` importar as deles só pela rota fecharia um ciclo.
- **Exemplo:**

  ```tsx
  // campo nomeado (gaveta da recorrência)
  {item.category && (
    <EntityDrawer.Link
      media={<EntityAvatar {...item.category} />}
      label="Categoria"
      name={item.category.name}
      href={categoryHref(item.category.id)}
    />
  )}
  ```

  Em `links` (lançamento, ciclo), a gaveta percorre a lista e obtém o `href` do mapa fixo tipo → função de `lib/routes.ts`, no tema de `movements` (`resolveLinkHref`), dono do contrato do vínculo; as outras gavetas usam o `AccountLinks` da fachada `movements/ui`, sem mapa próprio. Tipo sem página (hoje, reserva) vai para `EntityDrawer.Detail`, com o mesmo rótulo.
- **Gatilho (WHEN):** Ao criar ou alterar a gaveta de um item que referencia outra entidade, ou ao escrever o caminho da página de uma entidade.
- **Ação obrigatória (THEN):** Montar um `EntityDrawer.Link` por referência com página; marcar a informação como `Vínculo` no mapa linha × painel (`DIR-FE-023`); obter o caminho de `lib/routes.ts`.
- **Antipadrão (NEVER):** `Link` dentro de `EntityDrawer.Detail`; registro central que diga quais vínculos cada entidade tem; `EntityDrawer.Link` que receba a entidade ou decida rota ou rótulo; pilha de gavetas; caminho de página de entidade escrito à mão (`/wallets/${id}`); consulta ao abrir a gaveta para completar o vínculo.
- **Por quê:** Uma relação nova muda só o módulo de origem; uma rota alterada muda uma linha; nenhum módulo depende da UI do destino.
- **Implementa:** `DIR-UX-013`
- **Legado que viola:** _sem legado conhecido._
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** revisão — Montagem dos vínculos e origem do `href`. Estado: revisão (checagem de caminho escrito à mão entra com o refactor; mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** padrão de vínculos entre entidades (12/2026)
