# Prompt: corrigir a hierarquia de UI do `wallets`

> Copie a partir de "Tarefa". Executa a seção "Correção da UI depois do piloto" de `modules/wallets.md`. Não muda servidor nem comportamento visível.

---

# Tarefa: corrigir a hierarquia de UI das features de carteira

## Contexto
O piloto `wallets` terminou, mas a UI não seguiu a hierarquia `view → blocks → components`: as views montam seções inteiras (o extrato do perfil está inline, com estado próprio), o estado de interface está espalhado entre view e hook, a lista mobile foi duplicada entre `wallets-overview` e `archived-wallets`, e cada feature usa `views/<nome>/` em vez de `view/`. As regras foram revisadas (`DEC-017`).

Leia antes de começar:
1. `.agents/rules/frontend/structure.md` inteiro, com atenção a `DIR-FE-025`, `026`, `027`, `029`, `032` e à seção final "Referência: anatomia de uma feature de tela". **Ela é o molde.**
2. `.agents/backlog/decisions.md`, `DEC-017`.
3. A seção "Correção da UI depois do piloto" de `.agents/backlog/refactor/modules/wallets.md` (sua lista de trabalho) e o "Mapa de destino" do mesmo arquivo.
4. O código atual em `features/{wallets-overview,wallet-profile,archived-wallets,create-wallet,update-wallet}/` e `domain/wallets/ui/`.

## Fora do escopo
- Servidor (`factory.ts`, `use-cases/`, `actions/`, `domain/wallets/{models,core,infra}`).
- Comportamento ou aparência das telas: a correção é estrutural. Classes CSS, textos e interações continuam iguais.
- Migrar a UI de `movements`: os imports de `@/modules/movements/ui` continuam, agora dentro dos blocks.

## Tarefas, em commits separados

### 1. Checagens primeiro
Em `scripts/check-rules/boundaries.ts`, com casos em `boundaries.spec.ts` no padrão existente, e linhas atualizadas em `.agents/rules/verification.md`:
- `DIR-FE-025/views-folder`: qualquer arquivo em `features/*/views/**`, ou subpasta de `features/*/view/` que não seja `desktop/` ou `mobile/`.
- `DIR-FE-025/layer-direction`: `features/*/components/**` importando `blocks/` ou `view/`; `features/*/blocks/**` importando `view/` (mesma feature ou de `domain/*/ui`).
- `DIR-FE-026/component-with-data`: `features/*/components/**` ou `domain/*/ui/components/**` importando `actions/`, `features/*/hooks/**` ou `lib/server/`.
- `DIR-FE-032/state-in-view`: `useState` ou `useReducer` em `features/*/view/**/*.tsx`.
- Renomeie `DIR-FE-029/views-shared-ts` para `view-shared-ts` (glob `features/*/view/**/shared.ts`) e troque `views` por `view` no glob `UI` de `checks.ts` e na regex de `DIR-FE-028/cross-feature-import`.

Rode `npm run check:rules`: as violações atuais do `wallets` devem aparecer. **Não as coloque na allowlist**; as tarefas seguintes as eliminam.

### 2. `views/<nome>/` → `view/`
`git mv` (commit só de movimento) de `features/<f>/views/<nome>/` para `features/<f>/view/` nas cinco features; depois, em outro commit, ajuste os imports, incluindo as páginas em `app/`.

### 3. Lista mobile no domain (`DIR-FE-027`)
Una `wallets-overview/blocks/wallet-list.tsx` e `archived-wallets/blocks/archived-wallets-list.tsx` em `domain/wallets/ui/blocks/wallet-mobile-list.tsx`, recebendo `items`, `actions`, `context` e `empty` (e o invólucro, se as duas telas o usarem de forma diferente). O estado do item aberto fica dentro dela. As duas features passam a só fornecer comandos, contexto e estado vazio.

### 4. `wallet-profile` no molde da referência
- `blocks/profile-card/index.tsx` (o card atual) e `blocks/statement/{desktop.tsx,mobile.tsx,types.ts}` com toda a seção de extrato que hoje está nas views: cabeçalho com contador, toggle de estornadas, busca, filtros, lista ou tabela, gaveta do item e gaveta de filtros.
- `components/statement-header.tsx`, `components/reversed-toggle.tsx`, `components/filter-button.tsx` com as peças hoje inline.
- `activeItem` (hoje na view mobile) e `isFilterDrawerOpen` (hoje no hook mobile) passam para `blocks/statement/mobile.tsx`.
- `hooks/use-wallet-profile.ts` e os `hook.ts` de viewport devolvem fatias: `profile`, `statement` (tipada em `blocks/statement/types.ts`), `commandContext`, `archiveContext`, `restoreContext`. O delta de cada viewport fica só com a paginação ou a rolagem infinita.
- As duas views ficam só com `useGlobalActions`, `WalletProfileCard`, o block do extrato e os diálogos de confirmação.

### 5. Demais features
Aplique o teste da `DIR-FE-026` em `wallets-overview` (a busca, a tabela e o contador estão montados inline na view desktop; confira a mobile), `archived-wallets`, `create-wallet` e `update-wallet`, e corrija o que não passar. `hook.ts` de viewport só onde houver diferença de dados (`DIR-FE-029`).

### 6. Registro e validação
- Marque os itens da seção de correção em `modules/wallets.md` e registre ali a árvore final de UI de cada feature, no formato da anatomia de referência.
- `npm run typecheck`, `npm run check:rules` (sem entrada nova na allowlist), `npm test`, `npm run build`, `npm run lint` (sem erro novo).
- Confira as telas de carteira em desktop e mobile com `npm run db:seed:reset` e `npm run dev`: visão geral, busca, perfil (filtros, estornadas, rolagem/paginação, gaveta do item), arquivados (restaurar pela gaveta), criar e editar. Nada pode ter mudado visualmente.
- Atualize o status em `tracker.md` e em `modules/wallets.md` quando terminar.

## Resumo final
Árvore final de cada feature, checagens criadas, qualquer peça que não coube no molde (com o motivo) e qualquer diferença visual encontrada.
