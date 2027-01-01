# Diretrizes de Frontend: rotas

Nível: **App Router**: rotas de modal, slots paralelos, detecção de viewport e carga inicial pela Server Page. A borda do servidor (sessão, params, pipeline das actions) está em `backend/transport.md`.

## [DIR-FE-004] Rotas de modal centralizadas na raiz do módulo e fechamento via helper global

- **Escopo:** `features/*/view/**`, `features/*/hooks/**`, `app/(private)/<modulo>/@modal/**`, `components/**` (sheets/modais de rota) (hooks e views de modal).
- **Invariante:** Cada módulo concentra suas rotas interceptadas em um único slot `@modal` na raiz do módulo; abertura não importa helpers de outro módulo de domínio; fechamento usa obrigatoriamente um helper global de fechamento de modal (único local onde `setTimeout` é permitido para fallback de animação).
- **Primitiva:** Helper de abertura de modal `useModalHref` em `hooks/use-modal-href.ts` e helper de fechamento de modal `useRouteModal` em `hooks/use-route-modal.ts`.
- **Gatilho (WHEN):** Ao criar ou alterar rotas interceptadas de modal, navegação para abertura ou lógica de fechamento de modais/sheets de rota.
- **Ação obrigatória (THEN):** Declarar o slot `@modal` apenas na raiz do módulo (usando `(.)` para rotas irmãs e `(...)` para subrotas como `[id]/edit`). Abrir modais com `router.push` ou o helper global de abertura (`useModalHref`, `hooks/use-modal-href.ts`, que preserva a query da tela de fundo). Fechar modais exclusivamente por meio de `useRouteModal` (`hooks/use-route-modal.ts`), que coordena `onOpenChangeComplete`, fallback de `setTimeout` e `router.back()` (ou o endereço de `closeTo`, quando o histórico pode ter outro drawer antes, `DIR-FE-033`); modais de formulário que gravam usam `useRouteFormModal` (`hooks/use-route-form-modal.ts`), construído sobre ele.
- **Antipadrão (NEVER):** Duplicar `@modal` dentro de subrotas (`[id]/@modal`); importar helpers de modal de outro módulo de domínio; chamar `setTimeout` diretamente em hooks de modal fora do helper global; chamar `router.back()` seco cortando a animação.
- **Por quê:** Elimina duplicação de slots e `default.tsx` em subrotas, centraliza a mecânica frágil de fechamento com animação em um único ponto e evita acoplamento entre módulos de domínio.
- **Legado que viola:** _sem legado conhecido._
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** check:rules — `DIR-FE-004/settimeout-outside-route-modal`, `DIR-FE-004/modal-slot-in-subroute`. Estado: catraca (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U05

## [DIR-FE-005] Um default.tsx por slot paralelo declarado na raiz e sem layouts pass-through

- **Escopo:** `app/(private)/**/layout.tsx` e `default.tsx`.
- **Invariante:** Slots paralelos são declarados apenas no `layout.tsx` raiz do segmento, com um `default.tsx` por slot paralelo (incluindo o slot implícito `children` quando exigido pelo Next.js) e nenhum slot `@modal` ou `default.tsx` em subrotas; layouts de subrota só existem se tiverem responsabilidade real.
- **Pré-requisito (verificação Next.js 16):** Antes de ativar qualquer glob de CI ou remover `default.tsx` do slot implícito `children` ou fallbacks `@modal/page.tsx` e `@modal/[...catchAll]/page.tsx` (padrão documentado do Next.js para fechar modais interceptados ao navegar), conferir a documentação da versão instalada em `node_modules/next/dist/docs/`. Conferido em 22/12/2026 (Next 16, `01-app/03-api-reference/03-file-conventions/parallel-routes.md`, seção "Closing the modal"): `@modal/page.tsx` e `@modal/[...catchAll]/page.tsx` retornando `null` são o padrão documentado para fechar o modal interceptado na navegação suave (a UI do slot permanece visível quando a nova rota não o casa), e `default.tsx` é exigido para o slot nomeado e para o `children` implícito. Os dois arquivos de `(private)/@modal` ficam.
- **Gatilho (WHEN):** Ao criar ou alterar `layout.tsx`, slots paralelos ou `default.tsx` nas rotas de um módulo.
- **Ação obrigatória (THEN):** Declarar slots paralelos apenas no `layout.tsx` raiz do segmento e manter `default.tsx` apenas para os slots declarados na raiz (e `children`, se exigido pela versão em `node_modules/next/dist/docs/`). Criar `[id]/layout.tsx` apenas quando houver UI, provider ou lógica própria de layout (ex.: o `panel/layout.tsx` da `DIR-FE-033`, que desenha o painel e recebe a edição como filha).
- **Antipadrão (NEVER):** Criar `default.tsx` ou slot `@modal` em subrotas (`@modal/(.)[id]/default.tsx`, `[id]/@modal/default.tsx`) ou em segmentos sem nenhum slot paralelo; renderizar `{modal}` em subrotas (`[id]/layout.tsx`); manter `[id]/layout.tsx` pass-through apenas repassando `{children}`.
- **Por quê:** Alinha o uso de `default.tsx` às regras reais de Parallel Routes do App Router, evita boilerplate redundante em subrotas e mantém coerência com `DIR-FE-004`.
- **Legado que viola:** `(private)` — ver a seção `DIR-FE-005` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** média
- **Verificação:** pendente — Glob de `default.tsx`/layout pass-through só depois de ler `node_modules/next/dist/docs/`. Estado: pendente (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada (verificada no Next 16: seção "Verificação no Next 16" de `.agents/backlog/refactor/modules/wallets.md`)
- **Origem:** matriz UI, U06

## [DIR-FE-018] Detecção de viewport no servidor via getDeviceViewport + ViewContainer

- **Escopo:** `features/**`, `domain/*/ui/**`, `app/(private)/<modulo>/**/page.tsx`.
- **Invariante:** Views adaptativas (com variação desktop/mobile) resolvem o viewport no servidor com `getDeviceViewport` e renderizam via `ViewContainer`; rotas sem variação desktop/mobile (`archived`, `login`, `signup`) não exigem `ViewContainer`.
- **Gatilho (WHEN):** Ao criar ou alterar qualquer view ou componente com variação estrutural entre desktop e mobile.
- **Ação obrigatória (THEN):** Chamar `getDeviceViewport()` na Server Page e delegar a renderização ao `ViewContainer`.
- **Antipadrão (NEVER):** Usar `useMediaQuery` ou `useIsMobile()` no cliente para alternar renderização desktop/mobile (causa hydration mismatch/flash) ou renderizar desktop e mobile juntos escondendo com `hidden md:block`.
- **Por quê:** Evita flash de layout, erros de hidratação e montagem dupla de árvore React no cliente.
- **Legado que viola:** _sem legado conhecido._
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** check:rules — `DIR-FE-018/client-viewport`. Estado: catraca (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U04

## [DIR-FE-019] Carga inicial sempre via Server Page (sem useEffect de fetch no mount)

- **Escopo:** `features/**`, `domain/*/ui/**`, `app/(private)/<modulo>/**/page.tsx`.
- **Invariante:** Os dados iniciais de uma tela são carregados na Server Page e entregues via prop `data`; o cliente só chama Server Actions para páginas seguintes, filtros subsequentes ou mutações.
- **Gatilho (WHEN):** Ao implementar o carregamento inicial de dados de uma view ou modal.
- **Ação obrigatória (THEN):** Carregar os dados iniciais na Server Page (via Factory, conforme `DIR-TRP-001`) e passar por prop para a view.
- **Antipadrão (NEVER):** Buscar os dados iniciais dentro de `useEffect` no mount de Client Components.
- **Por quê:** Preserva SSR, elimina waterfalls de rede no cliente e evita estados de loading desnecessários na primeira renderização.
- **Legado que viola:** _sem legado conhecido._
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** revisão — Fetch no mount; heurística textual daria muito falso positivo. Estado: revisão (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U09

## [DIR-FE-033] Drawers laterais do desktop: moldura no layout do módulo e painel com rota própria

- **Escopo:** `app/(private)/<modulo>/**`, `features/*/view/desktop/**`, `components/side-drawer/**`
- **Invariante:** No módulo convertido, o `layout.tsx` raiz envolve `children` numa `SideDrawerFrame` e entrega a ela o slot `@modal`. Cada rota do slot desenha um `SideDrawer` na versão desktop e a gaveta de sempre no celular. O painel do item tem endereço próprio, `/<modulo>/[id]/panel`, separado da página `/<modulo>/[id]`, e fica no `layout.tsx` da rota interceptada; `panel/edit` e os ajustes são filhos dele, e por isso abrem aninhados. Aberto direto, `panel` redireciona para a página. `@modal/page.tsx` e `@modal/[...rest]/page.tsx` retornam `null`, para o drawer fechar ao navegar para a lista ou para uma página inteira.
- **Primitiva:** `SideDrawerFrame`, `SideDrawer`, `RouteSideDrawer`, `useItemPanel` (abrir o painel e marcar a linha), `useRowDrawer` (detalhe de uma linha do perfil, em estado), `useItemDrawerCloseTo` (para onde fecha uma edição ou ajuste) e `useUnsavedGuard` em `components/side-drawer`.
- **Grupo e cabeçalho:** `components/desktop-shell` guarda o que o menu, o cabeçalho e os drawers compartilham. `DesktopShellProvider` (no layout privado) usa a faixa de largura de `useBreakpoint` (`mobile`, `compact`, `medium`, `wide`) para decidir se o menu fica ao lado, escondido ou por cima e publica `--shell-menu` e `--shell-drawer`, que dão a largura do grupo (`ShellGroup`) e do cabeçalho. O `SideDrawer` se registra ali sozinho. No cabeçalho, a ação com `href` fica marcada quando ele é o endereço do drawer aberto; a que abre por estado informa `active` (e `count`, se houver) no comando. O título do conteúdo usa `usePageTitleRef`. No celular (`DIR-UX-015`), o nome da tela é o `PageTitleMobile`, no layout privado, que some quando a página tem um `ProfileCardBanner`; as ações registradas com `featured` viram pílulas na `ActionIsland`, e as demais vão para a gaveta dela.
- **Gatilho (WHEN):** Ao converter um módulo para o layout com drawers laterais ou criar uma rota nele.
- **Ação obrigatória (THEN):** Abrir o painel com `useItemPanel`, que usa `push` a partir da lista e `replace` quando já há outro drawer. Fechar o drawer para a tela de fundo com `closeTo` (lista ou página), para o slot se esconder mesmo depois de uma troca; só o aninhado usa `router.back()` e volta para o painel. Gravar busca, filtros e página no endereço da lista (`basePath` em `useUrlFilters`, `useOverviewFilters` e `usePaginationQueryParams`), nunca no do drawer, e abrir as rotas com `useModalHref`. Não navegar para o endereço do drawer já aberto (o Next recarrega a rota e esvazia a tela ao lado): a moldura ignora esse clique nos links, e navegação por código passa antes por `useIsRepeatedNavigation`. Passar `hasUnsavedChanges` nos formulários (o `WizardSideDrawer` já faz isso nos de passos) e usar `useUnsavedGuard` em navegação feita por código. Limitar a largura do conteúdo na view (`max-w-[816px]`, 768px sem as margens).
- **Antipadrão (NEVER):** Interceptar `/<modulo>/[id]` para o painel (captura as rotas irmãs, como `create`, muda o toque no celular e impede abrir a página por navegação suave); gravar filtro no `pathname` atual; `SideDrawer` fora da moldura; `Dialog` de criar ou editar em módulo convertido.
- **Por quê:** O slot ao lado da lista mantém a tela montada enquanto os drawers abrem, e o aninhamento segue a árvore de rotas, sem estado extra.
- **Implementa:** `DIR-UX-014`
- **Sem rota:** a linha do perfil (lançamento, ciclo, parcela) não tem endereço: `useRowDrawer`, no block da lista, guarda qual está aberta e a troca com as rotas de editar e ajustar. O `planner` guarda os drawers em estado, porque a seleção que abre a simulação também é estado; usa a mesma `SideDrawerFrame`, sem slot, e aninha pela árvore de React.
- **Por cima de qualquer tela:** a operação mora no slot `@modal` da raiz privada, fora da moldura dos módulos. O `SideDrawerHost`, no layout privado, leva a moldura da tela até ela, e a view usa `SideDrawerOverlay` em volta do `SideDrawer`: o que estava aberto fica atrás, inerte e com o que foi digitado. O layout da tela passa `OPERATION_PATHS` em `keepOpenPaths`, para abrir a operação não perguntar nem fechar o drawer de trás; fechar a operação só pergunta sobre ela.
- **Legado que viola:** _sem legado conhecido._
- **Regime:** código novo obrigatório
- **Relevância:** alta
- **Verificação:** revisão. Estado: revisão (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Conversão de carteiras (12/2026), `DEC-037`, `DEC-044`
