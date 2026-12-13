# Diretrizes de Frontend: estrutura

Nível: **onde cada peça de UI mora** no código novo (`features/*` e `domain/*/ui`). As regras de rota, dados, formulários e componentes canônicos estão nos demais arquivos de `frontend/`. O comportamento visível que elas garantem está em `business/ux.md`.

## [DIR-FE-025] Camadas de UI da feature

- **Escopo:** `features/*/{views,blocks,components,hooks,commands,schemas}/**`
- **Invariante:** A UI de uma feature se organiza em `views/` (telas adaptativas), `blocks/` (blocos compostos com comportamento), `components/` (peças só por props), `hooks/` (estado e dados do cliente), `commands/` (descritores de ação de menu) e `schemas/` (schemas por operação). As pastas são criadas sob demanda: uma feature só tem as que usa. O sentido de dependência é `views → blocks → components`, nunca o contrário.
- **Gatilho (WHEN):** Ao criar qualquer arquivo de UI numa feature.
- **Ação obrigatória (THEN):** Colocar a peça na camada definida pelo critério de `DIR-FE-026`.
- **Antipadrão (NEVER):** Criar a estrutura inteira de pastas vazias; `components/` importando `blocks/` ou `views/`; pasta `menu-actions/` (o nome no código novo é `commands/`, para não colidir com `actions/`).
- **Por quê:** Cada peça tem um lugar previsível, e a feature pequena (um modal de confirmação) não carrega cerimônia.
- **Verificação:** revisão; lint de sentido entre camadas (fase 0).
- **Status:** confirmada
- **Origem:** Planejamento da refatoração (12/2026), `DEC-008`

## [DIR-FE-026] Critério entre component, block e view

- **Escopo:** `features/*/{views,blocks,components}/**`, `domain/*/ui/{blocks,components}/**`
- **Invariante:** **component**: só props, no máximo estado visual trivial (aberto/fechado), sem hook de dados nem action. **block**: compõe components e tem comportamento próprio; na feature pode consumir hook ou contexto e disparar ação; no domain continua só por props. **view**: a tela adaptativa com `AdaptiveConfig`, que orquestra blocks pelo hook da própria view.
- **Gatilho (WHEN):** Ao decidir onde fica uma peça de UI.
- **Ação obrigatória (THEN):** Aplicar o critério pela capacidade da peça (tem estado? busca dado? dispara ação?), não pelo tamanho.
- **Antipadrão (NEVER):** Component chamando action ou hook de dados; block do domain buscando dado; view sem `AdaptiveConfig`.
- **Por quê:** A fronteira mais discutida em projetos com três níveis fica objetiva e verificável.
- **Verificação:** revisão; grep por imports de `actions/` e hooks de dados em `components/` (fase 0).
- **Status:** confirmada
- **Origem:** Planejamento da refatoração (12/2026)

## [DIR-FE-027] Peças compartilhadas em `domain/*/ui`

- **Escopo:** `domain/*/ui/**`
- **Invariante:** Uma peça de UI vai para `domain/<entidade>/ui/` quando é usada por duas ou mais features e funciona só por props (sem action, sem hook de dados, sem acesso a rota). Usada por uma feature só, fica dentro dela. `domain/*/ui/` também guarda `themes/` (rótulos, cores e ícones de status, `DIR-FE-016`).
- **Gatilho (WHEN):** Quando uma segunda feature precisa de uma peça que está numa feature.
- **Ação obrigatória (THEN):** Promover a peça para `domain/<entidade>/ui/{components,blocks}` e importá-la de lá nas duas features. Ex.: `WalletForm` (usado por `create-wallet` e `update-wallet`), `StatementTable` (usado por telas de carteira, cartão e ciclo).
- **Antipadrão (NEVER):** Duplicar a peça nas duas features; importar a peça de dentro de outra feature; promover para `domain/` algo que chama action ou busca dado; promover para `components/` global algo com vocabulário de domínio (`DIR-FE-031`).
- **Por quê:** Reuso sem dependência entre features e sem vazar domínio para os globais.
- **Verificação:** lint bloqueando imports de `features/*` dentro de outra feature e de `actions`/`lib/server` em `domain/*/ui/**` (fase 0).
- **Status:** confirmada
- **Origem:** Planejamento da refatoração (12/2026)

## [DIR-FE-028] Composição entre features na UI por rota

- **Escopo:** `features/*/**`, `app/(private)/**/@modal/**`
- **Invariante:** Uma feature nunca importa UI (views, blocks, components, hooks) de outra feature. Operação com formulário ou view própria (criar, editar) é aberta pela rota dela, interceptada no slot `@modal` (`DIR-FE-004`), e a página da rota monta a view da feature dona; a composição acontece em `app/`. Operação só de confirmação (arquivar, restaurar, ativar/desativar) não tem UI própria: a tela chama a Server Action pública da feature dona (`features/<op>/actions/`) a partir do hook ou dos `commands/`, com o diálogo de confirmação genérico aberto por estado local (`DIR-FE-015`).
- **Gatilho (WHEN):** Quando uma tela oferece uma ação que pertence a outra feature.
- **Ação obrigatória (THEN):** Com formulário: expor a ação no `commands/` com `href` (via `useModalHref`) para a rota da operação, declarada na raiz do segmento, cuja página chama a factory da feature dona e renderiza a view dela. Só confirmação: importar a action de `features/<op>/actions/` no hook ou em `commands/` da tela e chamá-la depois da confirmação, tratando o `Result` (`DIR-FE-011`).
- **Antipadrão (NEVER):** Renderizar a view de outra feature como filho (`<CreateWalletModalView {...ctx} />` dentro de outra tela); fachada `index.ts` de feature para UI; criar view ou rota para uma operação que é só confirmação; abrir confirmação pela URL (`DIR-FE-015`); importar action de outra feature em `components/`.
- **Por quê:** O acoplamento entre features vira uma URL ou a assinatura de uma Server Action, nunca um import de UI; a operação funciona igual de qualquer tela, e confirmações transitórias não entram no histórico do navegador.
- **Verificação:** `check:rules` (`DIR-FE-028/cross-feature-import`), liberando só `factory.ts` → `factory.ts` e `{views,blocks,hooks,commands}` → `actions/` de outra feature.
- **Status:** confirmada
- **Origem:** Planejamento da refatoração (12/2026); substitui `DIR-FE-020` e `DEC-001` no código novo, `DEC-012`, `DEC-015`

## [DIR-FE-029] Views adaptativas: hook base comum e delta por viewport

- **Escopo:** `features/*/views/**`, `features/*/hooks/**`
- **Invariante:** Toda pasta em `views/` é uma view adaptativa com `index.ts`, `types.ts`, `desktop/`, `mobile/` e `AdaptiveConfig` (`{hook, View}`). O que é comum às duas versões (dados do perfil, filtros, contextos de ação, mensagens) fica num hook base em `hooks/`; `desktop/hook.ts` e `mobile/hook.ts` chamam o hook base e acrescentam só a diferença real (paginação × rolagem infinita, estado de gaveta). Blocos visuais idênticos nas duas versões viram blocks ou components compartilhados.
- **Gatilho (WHEN):** Ao criar uma view adaptativa ou alterar uma das versões.
- **Ação obrigatória (THEN):** `export function useXMobile(input) { const base = useX(input); ...delta; return { ...base, ...delta }; }`.
- **Antipadrão (NEVER):** Copiar o hook inteiro entre desktop e mobile; `shared.ts` em `views/`; o mesmo bloco de JSX repetido nas duas versões; detectar viewport no cliente (`DIR-FE-018`).
- **Por quê:** A diferença de comportamento entre desktop e mobile é mantida sem duplicar o que é igual; cópias divergem com o tempo (ex.: uma versão lendo `currentBalance` e a outra `amount`).
- **Verificação:** `check:rules` portando `DIR-FE-006/views-shared-ts` para `features/**` (fase 0); duplicação em revisão.
- **Status:** confirmada
- **Origem:** Planejamento da refatoração (12/2026); substitui `DIR-FE-006` no código novo

## [DIR-FE-030] `commands/` por superfície, com contexto montado no hook

- **Escopo:** `features/*/commands/**`
- **Invariante:** Ações de menu ficam em `commands/`, um arquivo por superfície (`overview.ts`, `list.ts`, `profile.ts`, e extras só para sub-entidades reais) mais `types.ts`. O contexto com callbacks é montado no hook da view. Ações que pertencem a outra feature são descritas com `href` para a rota dela, quando têm formulário, ou com um callback que chama a action pública dela, montado no hook, quando são só confirmação (`DIR-FE-028`).
- **Gatilho (WHEN):** Ao criar ou alterar ações de menu de uma superfície.
- **Ação obrigatória (THEN):** Declarar cada superfície no seu arquivo e manter ações simétricas coerentes (ex.: `restore` onde a lista suporta restauração).
- **Antipadrão (NEVER):** Listas de ações inline em componentes de tabela ou card; montar contexto em `shared.ts`; misturar sub-entidades num arquivo só.
- **Por quê:** Descoberta previsível entre features e menus que compõem ações de várias operações sem importar a UI delas.
- **Verificação:** revisão.
- **Status:** confirmada
- **Origem:** Planejamento da refatoração (12/2026); substitui `DIR-FE-014` no código novo

## [DIR-FE-031] Globais agnósticos de domínio

- **Escopo:** `components/**`, `hooks/**`
- **Invariante:** Componentes e hooks globais nunca importam `@/domain/**`, `@/features/**` nem `@/modules/**`, e não carregam vocabulário, rótulos ou defaults de entidades.
- **Gatilho (WHEN):** Ao criar ou alterar qualquer arquivo em `components/` ou `hooks/`.
- **Ação obrigatória (THEN):** Receber dados, rótulos e callbacks por props ou composição em `app/` ou na feature.
- **Antipadrão (NEVER):** Importar domínio ou feature em global; defaults como `entityName = "Carteira"`.
- **Por quê:** Evita dependência circular entre infraestrutura global e domínio e vazamento de vocabulário entre telas.
- **Verificação:** `check:rules` portando `DIR-FE-013/global-imports-module` para `@/domain` e `@/features` (fase 0).
- **Status:** confirmada
- **Origem:** Planejamento da refatoração (12/2026); substitui `DIR-FE-013` no código novo
