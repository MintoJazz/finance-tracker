# Diretrizes de Frontend: componentes

Nível: **apresentação**: temas de status, formatação, componentes canônicos, lista mobile e gaveta. Onde cada componente mora está em `frontend/structure.md`.

## [DIR-FE-016] Centralização de temas e rótulos de status

- **Escopo:** `domain/*/ui/themes/**`, `features/**` e componentes que exibem badges/estados de domínio; e, enquanto existirem, `modules/<modulo>/ui/themes/**`.
- **Invariante:** O estado genérico de arquivamento usa componente/estilo global; qualquer módulo com status próprios de domínio (ou sub-entidades, como ciclos) centraliza rótulos, classes de cor e ícones em arquivos dentro de `ui/themes/`, sem cores de status inline.
- **Gatilho (WHEN):** Ao exibir badges, rótulos ou cores de status/estado (incluindo arquivamento ou estados de sub-entidades) em qualquer view ou componente.
- **Ação obrigatória (THEN):** Reutilizar o componente/estilo global para estado arquivado (`ArchivedBadge`, `components/archived/archived-badge.tsx`). Para módulos com 2 ou mais status de domínio (ou sub-entidades com estados próprios), declarar os mapas de rótulos, cores e ícones em `ui/themes/` (nome de arquivo livre conforme a granularidade do módulo) e consumi-los via badge/componente dedicado.
- **Antipadrão (NEVER):** Repetir rótulos de arquivamento (`"Arquivada"`, `"Arquivado"`, `"Categoria arquivada"`) inline com estilos divergentes entre superfícies; aplicar classes de cor de status inline (ex.: `text-rose-*` em ciclos) fora de `ui/themes/`; espalhar ícones de status fora dos mapas de tema.
- **Por quê:** Garante consistência visual entre todas as superfícies sem engessar a divisão de arquivos dentro de `ui/themes/` nem criar boilerplate em módulos que só diferenciam ativo × arquivado.
- **Legado que viola:** `categories`, `installments` — ver a seção `DIR-FE-016` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** baixa
- **Verificação:** check:rules + revisão — `DIR-FE-016/archived-literal`; cores de status em revisão. Estado: catraca (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U21
- **Implementa:** `DIR-UX-004`

## [DIR-FE-017] Formatação via helpers globais e extração de estado derivado

- **Escopo:** `features/**`, `domain/*/ui/**` e, enquanto existirem, `modules/<modulo>/ui/**` (views, componentes e helpers de formatação/estado).
- **Invariante:** Dinheiro e datas usam sempre os formatadores globais (`AmountSpan`/`formatMoney`, e `formatCivilDate`/`formatInstant` conforme `DIR-ARQ-002`), nunca `Intl` ou `date-fns` diretamente em views/componentes; formatações de regra de negócio e cálculos de estado derivado vivem em funções puras dedicadas.
- **Primitiva:** `formatCivilDate` e `formatInstant` em `lib/formatters.ts`.
- **Gatilho (WHEN):** Ao formatar valores monetários, datas ou calcular estados derivados para exibição na UI.
- **Ação obrigatória (THEN):** Usar `AmountSpan`/`formatMoney` para valores monetários e `formatCivilDate`/`formatInstant` de `lib/formatters.ts` alinhados a `DIR-ARQ-002`. Extrair formatações específicas de domínio (ex.: `formatRecurrenceDue`) e cálculos de estado derivado (ex.: `getRecurrenceStatus`) para funções puras fora do JSX.
- **Antipadrão (NEVER):** Chamar `Intl.NumberFormat`/`Intl.DateTimeFormat` ou `date-fns` (`format` + `ptBR`) diretamente em views/componentes; embutir condicionais de estado derivado inline no JSX.
- **Por quê:** Garante locale, fuso e formatação consistentes em toda a aplicação, reforça `DIR-ARQ-002` na camada de UI e facilita testar regras de estado derivado isoladamente.
- **Legado que viola:** `recurrences`, `categories`, `installments`, `cards` — ver a seção `DIR-FE-017` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** média
- **Verificação:** check:rules + revisão — `DIR-FE-017/date-fns-in-ui`; estado derivado em revisão. Estado: catraca (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U22
- **Implementa:** `DIR-UX-009`

## [DIR-FE-021] Componentes canônicos orientados a contrato de apresentação (sem `scope` nem `switch` de contexto)

- **Escopo:** `domain/*/ui/{components,themes}/**` e, enquanto existirem, `modules/*/ui/components/**` e `modules/*/ui/themes/**` (componentes compartilhados entre módulos).
- **Invariante:** Componentes canônicos reutilizados entre contextos consomem um contrato semântico fechado (projetado no backend conforme `DIR-ARQ-013`), traduzido em aparência por mapas fixos em `ui/themes/` que leem só valores semânticos, e não recebem `scope` nem ramificam por tipo de entidade ou contexto (`if (scope === ...)` / `switch` por contexto). _(Regime: código novo obrigatório, legado em catraca.)_
- **Gatilho (WHEN):** Ao criar, estender ou consumir um componente canônico compartilhado entre diferentes contextos de domínio (ex.: carteira, cartão, recorrência, parcelamento).
- **Ação obrigatória (THEN):** Renderizar a partir do contrato semântico (ex.: `MovementListItem`: `kind`, `typeLabel`, `effect`, `favorable`, `links`), traduzindo-o em sinal, cor, ícone, prefixo e rota por mapas fixos sem ramo por contexto. Suportar novos contextos criando um novo mapper/produtor no backend (`DIR-ARQ-013`), sem editar o componente nem temas centrais. Quando um contexto exigir variação estrutural real, estender o componente por composição ou props opcionais agnósticas de entidade.
- **Antipadrão (NEVER):** Passar `scope` (`"WALLET" | "CARD" | ...`) ou tipo de entidade para o componente/tema decidir rótulos, sinais, ícones ou links; abrir `switch`/`if` por contexto em `ui/themes/` ou `presentation.ts` a cada nova entidade.
- **Por quê:** Mantém o componente canônico aberto para novos contextos sem exigir refatoração contínua a cada entidade nova, garantindo o princípio aberto-fechado na UI.
- **Legado que viola:** nenhum conhecido — ver a seção `DIR-FE-021` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** revisão — Ausência de `scope` e condicionais de contexto em componentes canônicos. Estado: revisão.
- **Status:** confirmada
- **Origem:** Piloto de contrato (`installment-profile`) e análise de `movements` / `cycles` (12/2026)
- **Implementa:** `DIR-UX-004`, `DIR-UX-010`

## [DIR-FE-022] Catálogo obrigatório de componentes canônicos de domínio

- **Escopo:** `features/**`, `domain/*/ui/**`, `app/(private)/**/page.tsx`; e, enquanto existirem, `modules/*/ui/**`.
- **Invariante:** Superfícies que exibem listas padronizadas de domínio reutilizam obrigatoriamente o componente canônico via fachada pública do módulo dono (`DIR-FE-020`), alimentado pelo respectivo contrato de apresentação (`DIR-ARQ-013` / `DIR-FE-021`). _(Regime: código novo obrigatório, legado em catraca.)_
- **Catálogo atual:**
  - **Lista de movimentações / extrato:** componentes canônicos `StatementTable`/`StatementList` (`domain/movements/ui/components/`) ← contrato `MovementListItem` (`domain/movements/models`). Seção completa (busca, filtros, estornadas e lista): `domain/movements/ui/blocks/statement-section/`.
  - **Lista de ciclos / parcelas / faturas:** componentes canônicos `CycleTable`/`CycleList` (`domain/cycles/ui/components/`) ← contrato `CycleListItem` (`domain/cycles/models`). Navegação por bloco de tempo: `HorizonNavigatorDesktop`/`HorizonNavigatorMobile` (`domain/cycles/ui/blocks/horizon-navigator/`) ← `MacroHorizonInfo`. Extrato de um ciclo: `domain/cycles/ui/blocks/cycle-statement/`, que compõe o navegador entre ciclos `CycleNavigatorDesktop`/`CycleNavigatorMobile` (`domain/cycles/ui/components/cycle-navigator/`) e o resumo `CycleSummaryDesktop`/`CycleSummaryMobile` (`domain/cycles/ui/components/cycle-summary/`).
  - **Linha de lista mobile e gaveta do item (qualquer entidade):** `MobileListRow` e `EntityDrawer` + `DrawerHeader` — ver `DIR-FE-023`.
  - _(Extensível: novos padrões de UI consolidados entram nesta tabela.)_
- **Gatilho (WHEN):** Ao desenhar o contrato ou implementar qualquer tela que exiba extrato/movimentações ou lista de ciclos/parcelas/faturas.
- **Ação obrigatória (THEN):** Projetar a consulta do backend para o contrato canônico correspondente (`DIR-ARQ-013`) e renderizar o componente canônico via fachada pública (`DIR-FE-020`). No mobile, a linha canônica é enxuta e o toque abre a gaveta canônica do item (`DIR-UX-011`; ex.: `CycleItemActionsDrawer`, `StatementItemDrawer`); quem consome passa as ações, nunca monta outro cabeçalho. A linha e a gaveta seguem `DIR-FE-023`.
- **Antipadrão (NEVER):** Criar uma lista paralela específica do módulo para movimentações ou ciclos (ex.: `recurrence-cycle-list`) duplicando anatomia, estados e formatação.
- **Por quê:** Garante consistência visual e comportamental em todo o produto e evita que cada tela reimplemente listas de domínio do zero.
- **Implementa:** `DIR-UX-011`
- **Legado que viola:** nenhum conhecido.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** revisão — Uso do componente canônico conforme catálogo. Estado: revisão.
- **Status:** confirmada
- **Origem:** Piloto de contrato (`installment-profile`) e consolidação de padrões de UI (12/2026)

## [DIR-FE-023] Lista mobile com `MobileListRow`, gaveta com `EntityDrawer`/`DrawerHeader` e mapa linha × painel junto da linha

- **Escopo:** `features/**`, `domain/*/ui/**` e, enquanto existirem, `modules/*/ui/**` (listas mobile de domínio e a gaveta aberta pelo toque no item).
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
- **Ação obrigatória (THEN):** Escrever ou atualizar o mapa linha × painel antes da linha; montar a linha com `MobileListRow` e a gaveta por composição com `EntityDrawer` e `DrawerHeader`; conferir que tudo o que está em `Só no painel` aparece em `Details` ou `Summary`, e o que está em `Vínculo` aparece em `Links`. Ações e detalhes vêm do módulo; a anatomia, não. Listas de arquivados seguem a mesma regra: restaurar é ação da gaveta, com confirmação (`DIR-FE-015`), nunca botão na linha (`DEC-016`).
- **Antipadrão (NEVER):** Linha com `ListItem`/`ListItemFooter` (`@/components/list-item`) ou layout próprio; cabeçalho de gaveta montado à mão, variante de cabeçalho por entidade, prop de alinhamento ou cabeçalho alinhado à esquerda; `ActionsDrawer` direto para item de lista (sem resumo e detalhes); `Summary` repetindo o valor do cabeçalho; linha sem o mapa linha × painel; separar ações destrutivas à mão.
- **Por quê:** Todas as listas ficam iguais na mão do usuário, a altura da linha não cresce, e a decisão do que foi para o painel fica registrada e revisável em vez de implícita no JSX.
- **Implementa:** `DIR-UX-011`, `DIR-UX-012`
- **Legado que viola:** `cards`, `recurrences` (listas de arquivados), `categories` (árvore de categorias) — ver a seção `DIR-FE-023` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** alta
- **Verificação:** check:rules — `DIR-FE-023/list-item-row` (import de `@/components/list-item` em UI de módulo) `DIR-FE-023/row-without-map` (arquivo que usa `<MobileListRow` sem o comentário `Linha × painel`) e `DIR-FE-023/actions-drawer-in-module` (`ActionsDrawer` importada em UI de módulo); a distribuição em si, em revisão. Estado: catraca (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** padrão de lista mobile e painel do item (12/2026)

## [DIR-FE-024] Vínculos na gaveta: `EntityDrawer.Link` só desenha, o módulo de origem monta

- **Escopo:** `features/**`, `domain/*/ui/**` (gavetas de item), `components/entity-drawer/`, `lib/routes.ts`; e, enquanto existirem, `modules/*/ui/**`.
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
- **Verificação:** revisão — Montagem dos vínculos e origem do `href`. Estado: revisão (checagem de caminho escrito à mão entra com o refactor; mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** padrão de vínculos entre entidades (12/2026)
