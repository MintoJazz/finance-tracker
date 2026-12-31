# Diretrizes de Frontend: estrutura

Nível: **onde cada peça de UI mora** no código novo (`features/*` e `domain/*/ui`). As regras de rota, dados, formulários e componentes canônicos estão nos demais arquivos de `frontend/`. O comportamento visível que elas garantem está em `business/ux.md`.

## [DIR-FE-025] Camadas de UI da feature

- **Escopo:** `features/*/{view,blocks,components,hooks,commands,schemas}/**`
- **Invariante:** A UI de uma feature se organiza em `view/` (a tela), `blocks/` (seções com interação própria), `components/` (peças só por props), `hooks/` (dados e comportamento do cliente), `commands/` (descritores de ação de menu) e `schemas/` (schemas por operação). Uma feature tem **no máximo uma view**, direto em `view/`: a mesma tela em duas rotas (página e modal interceptado) é a mesma view, e outra tela é outra feature. As pastas são criadas sob demanda. O sentido de dependência é `view → blocks → components`, nunca o contrário. A referência completa está em "Referência: anatomia de uma feature de tela", no fim deste arquivo.
- **Gatilho (WHEN):** Ao criar qualquer arquivo de UI numa feature.
- **Ação obrigatória (THEN):** Colocar a peça na camada definida pelo critério de `DIR-FE-026`.
- **Antipadrão (NEVER):** Pasta `views/` (plural) ou subpasta com o nome da tela dentro de `view/`; duas views na mesma feature; `components/` importando `blocks/` ou `view/`; `blocks/` importando `view/`; criar a estrutura inteira de pastas vazias; pasta `menu-actions/` (o nome no código novo é `commands/`, para não colidir com `actions/`).
- **Por quê:** Cada peça tem um lugar previsível, e a feature pequena (um modal de formulário) não carrega cerimônia.
- **Verificação:** `check:rules` (`DIR-FE-025/views-folder`, `DIR-FE-025/layer-direction`).
- **Status:** confirmada
- **Origem:** Planejamento da refatoração (12/2026), `DEC-008`; `view/` no singular desde `DEC-017`


## [DIR-FE-026] Critério entre view, block e component

- **Escopo:** `features/*/{view,blocks,components}/**`, `domain/*/ui/{blocks,components}/**`
- **Invariante:** **view**: monta a página de cada viewport; só posiciona blocks e diálogos globais e registra comandos (`useGlobalActions`), sem estado e sem JSX de detalhe (títulos de seção, buscas, filtros, listas). **block**: uma seção da tela com interação própria; guarda o estado de interface da seção (item selecionado, gaveta aberta, aba ativa), compõe components e recebe dados e callbacks por props, na fatia que o hook da view entrega (`DIR-FE-032`); quando o layout da seção muda entre desktop e mobile, tem `desktop.tsx` e `mobile.tsx` na própria pasta. **component**: peça visual só por props, no máximo com estado visual trivial. Em `domain/*/ui` vale o mesmo critério, sempre sem action e sem hook de dados.
- **Gatilho (WHEN):** Ao decidir onde fica uma peça de UI, ou ao revisar uma view que cresceu.
- **Ação obrigatória (THEN):** Aplicar o teste, nesta ordem: (1) é a página inteira de um viewport? → view; (2) é uma seção com interação própria (abre, seleciona, alterna algo)? → block; (3) só recebe valores e callbacks? → component; (4) duas ou mais features usam? → `domain/<entidade>/ui/`, na mesma categoria (`DIR-FE-027`).
- **Antipadrão (NEVER):** View com `useState`/`useReducer` ou montando uma seção inline; block buscando dados, chamando action ou usando o hook da view (ele chama os callbacks que recebe); component chamando action ou hook de dados; classificar pelo tamanho em vez da capacidade.
- **Por quê:** A view vira um sumário legível da tela, cada seção fica autocontida e a fronteira entre os três níveis fica objetiva e verificável.
- **Verificação:** `check:rules` (`DIR-FE-032/state-in-view`, `DIR-FE-026/component-with-data`); seção montada inline em revisão.
- **Status:** confirmada
- **Origem:** Planejamento da refatoração (12/2026); revisada depois do piloto (`DEC-017`)


## [DIR-FE-027] Peças compartilhadas em `domain/*/ui`

- **Escopo:** `domain/*/ui/**`
- **Invariante:** Uma peça de UI vai para `domain/<entidade>/ui/` quando é usada por duas ou mais features e funciona só por props (sem action, sem hook de dados, sem acesso a rota). Usada por uma feature só, fica dentro dela. Telas que viram a mesma feature contam como uma. `domain/*/ui/` se organiza em `components/`, `blocks/`, `references/` (peças que outros domínios podem importar, `DIR-ARQ-018`), `themes/` (rótulos, cores e ícones de status, `DIR-FE-016`) e `messages.ts` (textos de confirmação e de toast usados por duas ou mais features). Exceção: uma peça pode ir para `domain/*/ui` antes do segundo uso quando entra no catálogo de peças padrão da `DIR-FE-022`, registrada lá no mesmo commit (`DEC-020`). 'Vai ser útil em outras telas' sem entrada no catálogo não basta. A peça compartilhada recebe o **conteúdo** por props (textos, schema, campos) e não tem prop `variant`/`scope`/`kind` que nomeie quem a usa; cada feature compõe o conteúdo na própria view (`DEC-026`).
- **Gatilho (WHEN):** Quando uma segunda feature precisa de uma peça que está numa feature, ou quando duas features da mesma entidade têm peças com a mesma estrutura.
- **Ação obrigatória (THEN):** Promover a peça para `domain/<entidade>/ui/` e importá-la de lá nas duas features. Peças quase iguais (mesma composição, diferindo só em dados, comandos, estado vazio ou invólucro) viram **uma** peça parametrizada por props. Ex.: `WalletForm` (`create-wallet` e `update-wallet`); `WalletMobileList`, uma só lista mobile com linha e gaveta para `wallets-overview` e `archived-wallets`, recebendo `actions`, `context` e `empty`.
- **Antipadrão (NEVER):** Duplicar a peça nas duas features, inclusive em versão "quase igual"; importar a peça de dentro de outra feature; promover para `domain/` algo que chama action ou busca dado; promover para `components/` global algo com vocabulário de domínio (`DIR-FE-031`).
- **Por quê:** Reuso sem dependência entre features e sem vazar domínio para os globais; cópias quase iguais divergem com o tempo.
- **Verificação:** `check:rules` (`DIR-FE-028/cross-feature-import`, `DIR-ARQ-022/domain-ui-imports-server`); duplicação entre features na revisão do mapa da etapa 1 e da etapa 6.
- **Status:** confirmada
- **Origem:** Planejamento da refatoração (12/2026); `messages.ts` e peças quase iguais desde `DEC-017`


## [DIR-FE-028] Composição entre features na UI por rota

- **Escopo:** `features/*/**`, `app/(private)/**/@modal/**`
- **Invariante:** Uma feature nunca importa UI (view, blocks, components, hooks) de outra feature. Operação com formulário ou view própria (criar, editar) é aberta pela rota dela, interceptada no slot `@modal` (`DIR-FE-004`), e a página da rota monta a view da feature dona; a composição acontece em `app/`. Operação só de confirmação (arquivar, restaurar, ativar/desativar) não tem UI própria: a tela chama a Server Action pública da feature dona (`features/<op>/actions/`) a partir do hook ou dos `commands/`, com o diálogo de confirmação genérico (`components/confirm-dialog/`, `DEC-015`) aberto por estado local (`DIR-FE-015`). **Operação e extensões** (`DEC-030`): cada intenção de uma operação é uma feature `features/operation-<intenção>/`, que não roda sozinha e não importa a anfitriã (`features/record-operation`) nem outra extensão; o `wizard.tsx` da rota da operação é o único arquivo que importa extensões e as entrega à anfitriã por props.
- **Gatilho (WHEN):** Quando uma tela oferece uma ação que pertence a outra feature.
- **Ação obrigatória (THEN):** Com formulário: expor a ação no `commands/` com `href` (via `useModalHref`) para a rota da operação, declarada na raiz do segmento, cuja página chama a factory da feature dona e renderiza a view dela. Só confirmação: importar a action de `features/<op>/actions/` no hook ou em `commands/` da tela e chamá-la depois da confirmação, tratando o `Result` (`DIR-FE-011`).
- **Antipadrão (NEVER):** Renderizar a view de outra feature como filho (`<CreateWalletModalView {...ctx} />` dentro de outra tela); fachada `index.ts` de feature para UI; criar view ou rota para uma operação que é só confirmação; abrir confirmação pela URL (`DIR-FE-015`); importar action de outra feature em `components/`.
- **Por quê:** O acoplamento entre features vira uma URL ou a assinatura de uma Server Action, nunca um import de UI; a operação funciona igual de qualquer tela, e confirmações transitórias não entram no histórico do navegador.
- **Verificação:** `check:rules` (`DIR-FE-028/cross-feature-import`), liberando só `factory.ts` → `factory.ts` e `{view,blocks,hooks,commands}` → `actions/` de outra feature; e `DIR-FE-028/operation-extension-import`.
- **Status:** confirmada
- **Origem:** Planejamento da refatoração (12/2026); substitui `DIR-FE-020` e `DEC-001` no código novo, `DEC-012`, `DEC-015`

## [DIR-FE-029] View adaptativa: hook base e delta só quando há diferença real

- **Escopo:** `features/*/view/**`, `features/*/hooks/**`
- **Invariante:** `view/` tem `index.ts` (`AdaptiveConfig` com `{hook, View}`), `types.ts`, `desktop/index.tsx` e `mobile/index.tsx`. O que é comum às duas versões (dados, filtros, contextos de comando, confirmações) fica num hook base em `hooks/`. Quando há diferença real de **dados** entre viewports (paginação × rolagem infinita), `desktop/hook.ts` e `mobile/hook.ts` chamam o hook base e acrescentam só esse delta; sem diferença, o `AdaptiveConfig` usa o hook base direto. Estado de interface (gaveta aberta, item selecionado) não é delta de hook: mora no block (`DIR-FE-032`).
- **Gatilho (WHEN):** Ao criar uma view ou alterar uma das versões.
- **Ação obrigatória (THEN):** `export function useXMobile(input) { const base = useX(input); const page = useInfinite(...); return { ...base, statement: { ...base.statement, ...page } }; }`.
- **Antipadrão (NEVER):** `hook.ts` que só repassa o hook base; estado de gaveta ou seleção no hook; copiar o hook inteiro entre desktop e mobile; `shared.ts` em `view/`; o mesmo bloco de JSX nas duas versões (vira block ou component); detectar viewport no cliente (`DIR-FE-018`).
- **Por quê:** A diferença entre desktop e mobile é mantida sem duplicar o que é igual; cópias divergem com o tempo (ex.: uma versão lendo `currentBalance` e a outra `amount`).
- **Verificação:** `check:rules` (`DIR-FE-029/view-shared-ts`); duplicação e `hook.ts` de repasse em revisão.
- **Status:** confirmada
- **Origem:** Planejamento da refatoração (12/2026); substitui `DIR-FE-006` no código novo; revisada depois do piloto (`DEC-017`)


## [DIR-FE-030] `commands/` por superfície, com contexto montado no hook

- **Escopo:** `features/*/commands/**`
- **Invariante:** Ações de menu ficam em `commands/`, um arquivo por superfície (`overview.ts`, `list.ts`, `profile.ts`, e extras só para sub-entidades reais) mais `types.ts`. O contexto com callbacks é montado no hook da view e entregue à view como uma das fatias (`DIR-FE-032`). Ações que pertencem a outra feature são descritas com `href` para a rota dela, quando têm formulário, ou com um callback que chama a action pública dela, montado no hook, quando são só confirmação (`DIR-FE-028`).
- **Gatilho (WHEN):** Ao criar ou alterar ações de menu de uma superfície.
- **Ação obrigatória (THEN):** Declarar cada superfície no seu arquivo e manter ações simétricas coerentes (ex.: `restore` onde a lista suporta restauração).
- **Antipadrão (NEVER):** Listas de ações inline em componentes de tabela ou card; montar contexto em `shared.ts`; misturar sub-entidades num arquivo só.
- **Por quê:** Descoberta previsível entre features e menus que compõem ações de várias operações sem importar a UI delas.
- **Verificação:** revisão.
- **Status:** confirmada
- **Origem:** Planejamento da refatoração (12/2026); substitui `DIR-FE-014` no código novo

## [DIR-FE-031] Globais agnósticos de domínio

- **Escopo:** `components/**`, `hooks/**`
- **Invariante:** Componentes e hooks globais nunca importam `@/domain/**` nem `@/features/**`, e não carregam vocabulário, rótulos ou defaults de entidades.
- **Gatilho (WHEN):** Ao criar ou alterar qualquer arquivo em `components/` ou `hooks/`.
- **Ação obrigatória (THEN):** Receber dados, rótulos e callbacks por props ou composição em `app/` ou na feature.
- **Antipadrão (NEVER):** Importar domínio ou feature em global; defaults como `entityName = "Carteira"`.
- **Por quê:** Evita dependência circular entre infraestrutura global e domínio e vazamento de vocabulário entre telas.
- **Verificação:** `check:rules` (`DIR-FE-031/global-imports-domain`).
- **Status:** confirmada
- **Origem:** Planejamento da refatoração (12/2026); substitui `DIR-FE-013` no código novo

## [DIR-FE-032] Fluxo de dados da UI: hook → view → block

- **Escopo:** `features/*/{view,blocks,hooks}/**`
- **Invariante:** Dados e comportamento da tela vêm só do hook da view. O hook devolve as props **agrupadas por seção** (`{ profile, statement, commandContext, archiveContext }`), e a view repassa cada fatia ao block correspondente, sem transformar. O estado puramente de interface (item aberto, gaveta de filtros aberta, aba ativa) mora no block que o usa, nunca no hook nem na view.
- **Gatilho (WHEN):** Ao criar ou alterar o hook de uma view ou um block.
- **Ação obrigatória (THEN):** Tipar a fatia de cada block em `blocks/<bloco>/types.ts` e compor o retorno do hook com essas fatias; o tipo de props da view (`view/types.ts`) é a soma das fatias.
- **Antipadrão (NEVER):** Hook devolvendo dezenas de props soltas que a view distribui; `useState`/`useReducer` na view; block chamando o hook da view ou buscando dados; estado de gaveta ou seleção no hook.
- **Por quê:** A view vira composição legível, cada block é autocontido, e o hook concentra dados e comportamento sem carregar estado visual.
- **Verificação:** `check:rules` (`DIR-FE-032/state-in-view`); fatias em revisão.
- **Status:** confirmada
- **Origem:** Revisão do piloto `wallets` (12/2026), `DEC-017`

---

## Referência: anatomia de uma feature de tela

Modelo para toda feature de tela, a partir do `wallet-profile`. Não é uma regra: as regras são as acima; aqui está como elas ficam juntas.

```
features/wallet-profile/
├── factory.ts, use-cases/, schemas/         servidor
├── view/                                    A TELA: só composição
│   ├── index.ts                             AdaptiveConfig { hook, View }
│   ├── types.ts                             soma das fatias
│   ├── desktop/{hook.ts, index.tsx}         hook = base + paginação
│   └── mobile/{hook.ts, index.tsx}          hook = base + rolagem infinita
├── blocks/                                  SEÇÕES com interação própria
│   ├── profile-card/index.tsx               card do perfil no mobile (toggle de ocultar saldo)
│   ├── profile-header/desktop.tsx           cabeçalho do conteúdo no desktop (`ProfileHeader`)
│   └── statement/                           extrato
│       ├── desktop.tsx                      filtros em etiquetas + tabela + drawer do item
│       ├── mobile.tsx                       lista + gaveta do item + gaveta de filtros
│       └── types.ts                         a fatia que o extrato recebe
├── components/                              PEÇAS só por props
│   ├── statement-header.tsx                 título + contador + espaço para ação
│   ├── reversed-toggle.tsx
│   ├── filter-button.tsx
│   └── profile-skeleton.tsx
├── hooks/use-wallet-profile.ts              base: dados, filtros, comandos, confirmações
└── commands/{profile.ts, types.ts}
```

A view só compõe:

```tsx
export default function WalletProfileViewMobile({ profile, statement, commandContext, archiveContext, restoreContext }: WalletProfileMobileProps) {
    useGlobalActions(WALLET_PROFILE_COMMANDS, { context: commandContext });
    return (
        <div className="flex w-full flex-col gap-4 pb-12">
            <WalletProfileCard profile={profile} variant="mobile" />
            <WalletStatementMobile statement={statement} />
            <ConfirmDialogMobile copy={ARCHIVE_WALLET_DIALOG} {...archiveContext} />
            <ConfirmDialogMobile copy={RESTORE_WALLET_DIALOG} {...restoreContext} />
        </div>
    );
}
```

O block guarda o estado de interface e compõe as peças:

```tsx
export function WalletStatementMobile({ statement }: { statement: StatementMobileSlice }) {
    const [activeItem, setActiveItem] = useState<MovementListItem | null>(null);
    const [filtersOpen, setFiltersOpen] = useState(false);
    return (
        <section className="flex flex-col gap-2.5 pt-1">
            <StatementHeader total={statement.total} action={<ReversedToggle ... />} />
            {/* busca, lista, gaveta do item e gaveta de filtros, todas alimentadas por `statement` */}
        </section>
    );
}
```

O que for usado por duas ou mais features da entidade sobe para o domain, nas mesmas categorias:

```
domain/wallets/ui/
├── blocks/{wallet-mobile-list.tsx, wallet-drawer.tsx, wallet-wizard/}
├── components/{wallet-row.tsx, wallet-form/}
├── themes/balance.ts
└── messages.ts
```

Features de operação só de confirmação não têm UI; features de operação com formulário têm só `view/` (e o hook em `hooks/`, usado direto pelo `AdaptiveConfig` quando não há delta).
