# Fechamento da migração: inventário e propostas (etapa 1)

Levantado em 22/12/2026, depois do fechamento de `auth`. Nada foi alterado fora deste arquivo. A etapa 2 só começa com a aprovação dos itens marcados **Decidir**.

Verificado antes de escrever: `npm run check:rules` está limpo (allowlist em dia, vínculos entre regras ok).

## 1. O que sobrou em `modules/`

Só `modules/operations` (100 arquivos; `application/`, `infra/`, `models/`, `ui/`; 7 specs em `node:test`). Nenhuma outra pasta nem arquivo solto. Confirmado.

Quem ainda aponta para ele, fora dele mesmo:

| De | Para |
| --- | --- |
| `features/card-profile/commands/profile.ts`, `features/wallet-profile/commands/profile.ts` | `@/modules/operations/ui` (`operationHref`) |
| `app/(private)/layout.tsx` | `operations/ui/global-actions` |
| `app/(private)/operations/playground/page.tsx` | `operations/ui/playground/playground-view` |
| `app/(private)/@modal/(.)operations/new/page.tsx` | `models/operation-seed.schema`, `infra/factories/operation-options.factory`, `ui/views/operation-wizard-modal` |

Só as duas primeiras são arestas de "código novo" para o legado (`DIR-ARQ-023`); `app/` fica fora da checagem (`include` = `domain`, `features`, `lib/server`, `types`). Mais: `modules/operations/infra/factories/operation-options.factory.ts` é o único arquivo de `modules/` que importa `domain/*/infra/instances.ts`.

Menções a "modules" em `prisma/seed/**` e em `prisma/invariants/ledger-invariants.ts` são outra coisa (a pasta `prisma/seed/modules/`, um comentário) e não entram.

## 2. Allowlist

13 chaves, 21 referências.

| Classe | Refs | Quais |
| --- | ---: | --- |
| (a) `modules/operations` ou aresta de código novo para ele | 18 | todas as de `modules/operations/**` (16) + as 2 arestas de `new-code-imports-legacy` |
| (b) arquivo que não existe mais | 0 | todo arquivo listado existe |
| (c) pendência real fora de `modules/operations` | 3 | abaixo |
| Chave sem referência | 2 chaves | `DIR-FE-016/archived-literal`, `DIR-FE-018/client-viewport` (`refs: []`) |

**Pendências reais (c)** (só listadas, sem correção):

| Checagem | Arquivo | Regra e motivo |
| --- | --- | --- |
| `DIR-ARQ-002/format-date-deprecated` | `components/form/date-picker/date-range.tsx` | `DIR-ARQ-002`: componente global importa o `formatDate` deprecado (linhas 78 e 81). Mesma dívida do item "legado global" da `phase-0.md` (seção 7). |
| `DIR-FE-003/page-manual-params` | `app/(private)/cards/[id]/page.tsx` | `DIR-FE-003`: `CardProfileSearchParamsSchema.parse(...)` (linha 32) em vez de `safeParse`. É uma página de `cards`, módulo já migrado. |
| `DIR-FE-004/settimeout-outside-route-modal` | `hooks/use-scroll-collapse.ts` | `DIR-FE-004`: `setTimeout` (linha 85). É um temporizador de ociosidade do scroll, não fechamento de modal; provável falso positivo da heurística. Corrigir seria isentar o arquivo na checagem (como `use-debounce.ts`), não mudar o hook. |

Achado: o campo "Legado que viola" de três regras está desatualizado. `DIR-FE-003` diz `operations`, mas a violação real é `cards`; `DIR-FE-004` diz `operations`, mas há também `hooks/`; `DIR-ARQ-002` diz `lib`, mas as ocorrências estão em `components/` e `modules/operations`. `DIR-FE-013` diz `components`, e não há mais violação.

**Resultado previsto da etapa 2:** nenhuma referência sai (b = 0). Saem só as 2 chaves vazias (**Decidir**: `check:rules` não exige chave para checagem sem ocorrência, então podem sair sem efeito). 13 chaves viram 11; 21 referências ficam 21. As 3 pendências (c) ganham `reason` próprio, em entradas separadas das de `operations` só se o formato permitir; como o `reason` é por chave e não por referência, `DIR-ARQ-002`, `DIR-FE-003` e `DIR-FE-004` terão um `reason` que cita as duas origens (`operations` e a pendência). Isso é o que o formato atual permite sem entrada nova. **Decidir:** aceitar.

## 3. Escopos que ainda citam `modules/`

Proposta geral: trocar "e, enquanto existirem, `modules/…`" por "e `modules/operations/**` (legado congelado, `DEC-023`)". Trocar o escopo detalhado por camada (`modules/*/ui/**`, `modules/*/application/…`) por esse caminho único, porque o módulo que sobra é um só.

| Regra | Arquivo:linha | Hoje | Proposta |
| --- | --- | --- | --- |
| `DIR-ARQ-017` | `architecture.md:7-13` | escopo inclui `modules/**`; "`modules/` é legado em migração"; verificação "glob bloqueando arquivos novos em `modules/**` (fase 0)" | `modules/` contém só `operations` (`DEC-023`); verificação aponta a checagem do item 6 (**Decidir**) |
| `DIR-ARQ-018` | `architecture.md:20` | "Exceção até o módulo consumidor migrar: `modules/*/infra/factories/**`" | "Exceção: `modules/operations/infra/factories/**` (`DEC-023`), até o redesenho" |
| `DIR-ARQ-023` | `architecture.md:77-87` | convivência durante a migração | reescrita (item 5) |
| `DIR-ARQ-024` | `architecture.md:96,98` | antipadrão e verificação citam `modules/B` | manter: a checagem continua valendo para `operations`; trocar `modules/B` por `modules/operations` |
| `DIR-ARQ-002` | `architecture.md:106,112` | "enquanto existirem, `modules/*/models/`, `application/`, `infra/mappers/`, `ui/`"; "Legado que viola: `lib`" | `modules/operations/**`; "Legado que viola": `components` e `operations` |
| `DIR-ARQ-013` | `backend/core.md:59,63` | escopo com 5 caminhos de `modules/*`; exemplo "Módulo consumidor (`modules/recurrences`, `modules/installments`, …)" | `modules/operations/**`; exemplo com `features/card-profile` e `domain/cycles` |
| `DIR-ARQ-015` | `backend/core.md:76,97` | escopo `modules/*`; "importa o tipo de `@/modules/<x>/models`" | `modules/operations/**`; `@/domain/<x>/models` |
| `DIR-ARQ-016` | `backend/core.md:111` | escopo `modules/*` | `modules/operations/**` |
| `DIR-ARQ-001` | `backend/infra.md:57` | escopo `modules/*` | `modules/operations/**` |
| `DIR-ARQ-010` | `backend/infra.md:70` | idem | idem |
| `DIR-ARQ-011` | `backend/infra.md:84` | `modules/*/infra/repositories/` | `modules/operations/infra/repositories/` (ou só o domínio, se não existir; hoje não há SQL cru ali) |
| `DIR-ARQ-012` | `backend/infra.md:98,101` | escopo `modules/*`; exceção "`infra/factories/` pode importar de `infra/mock/`" | `modules/operations/**`; exceção: ver item 4 |
| `DIR-ARQ-014` | `backend/infra.md:112` | escopo `modules/*` | `modules/operations/**` |
| `DIR-FE-016`, `017`, `021`, `022`, `023`, `024` | `frontend/components.md:7,23,40,56,77,114` | "enquanto existirem, `modules/*/ui/**`" | `modules/operations/ui/**` |
| `DIR-FE-022` | `frontend/components.md:57` | "via fachada pública do módulo dono (`DIR-FE-020`)" | `domain/*/ui` (`DIR-FE-027`); a fachada de `DIR-FE-020` só valia dentro de `modules/` |
| `DIR-FE-007`, `009`, `011`, `015` | `frontend/data.md:7,23,38,54` | idem | `modules/operations/ui/**` |
| `DIR-FE-010`, `012` | `frontend/forms.md:7,22` | idem | idem |
| `DIR-FE-004`, `018`, `019` | `frontend/routing.md:7,39,54` | idem | idem |
| `DIR-FE-005` | `frontend/routing.md:25-30` | cita `categories/default.tsx`, que não existe mais (`DEC-027`) | tirar a citação; "Legado que viola: `operations`, `(private)`" confirmar com o código |
| `DIR-FE-027` | `frontend/structure.md:34` | "Telas ainda em `modules/**` contam como uso, porque viram features ao migrar" | "Telas de `modules/operations` não contam como uso: não migram como feature (`DEC-023`)" |
| `DIR-FE-031` | `frontend/structure.md:84` | cita `@/modules/**` | manter (continua válido para `operations`) |
| `DIR-TEST-001` | `testing.md:3` | "specs de `modules/**` seguem `DIR-ARQ-008`/`009` até o módulo migrar" | "specs de `modules/operations/**` seguem `DIR-ARQ-008`/`009` até o redesenho" |
| `verification.md` | `:131,169` | `DIR-ARQ-017` "arquivo novo em `modules/**`"; nota de `DIR-DB-041` | acompanha o item 6; nota de `DIR-DB-041` ("escrita ainda não implementada em `modules/`") reescrita para `operations` |
| `DIR-DB-*` e `DIR-DOM-*` | `database/derived-state.md:88`, `business/domain.md:476` | "`modules/claims` ainda não existe"; "Origem: `modules/installments/…`" | `modules/claims` é prosa de limitação, não escopo: manter. A origem de `DIR-DOM` é histórica: manter, nota "(migrado para `domain/installments`)" |

Estes não precisam de mudança: `database/seeding.md` (a pasta `prisma/seed/modules/` é outra coisa).

## 4. Exceções abertas na migração (`DEC-014` a `DEC-027`)

Resultado: nenhuma decisão do intervalo está sem registro na regra que ela relaxa, **exceto `DEC-023`**, que ainda não consta em `DIR-ARQ-023` nem em `legacy/modules.md`. Nenhuma exceção deve ser retirada.

| Decisão | Efeito nas regras | Escrita na regra? | Proposta |
| --- | --- | --- | --- |
| `DEC-014` acesso ao espaço = leitura do domínio `space` | `DIR-APP-003` (`application.md:32`), `DIR-ARQ-020` | sim | Já é a regra geral. Nada a fazer. |
| `DEC-015` operação só de confirmação: action pública | `DIR-FE-028`, `DIR-ARQ-020`, checagem `cross-feature-import` | sim, nas duas e na checagem | **Manter como exceção** (delimitada a operação sem UI própria). |
| `DEC-016` restaurar na gaveta | `DIR-FE-023` | sim | Já é a regra geral. |
| `DEC-017` uma view, estado no block, fatias | `DIR-FE-025/026/027/029/032` | sim | Já é a regra geral. |
| `DEC-018` dado derivado de outro domínio | `DIR-ARQ-024` | sim | Já é a regra geral. |
| `DEC-019` agregação de ciclos lê o razão | exceção em `DIR-ARQ-024` | sim | **Manter como exceção.** Complementada por `DEC-028` (que não amplia a exceção). |
| `DEC-020` peças de ciclo antes do 2º uso; legado importa `core`; playground apagada | (1) exceção em `DIR-FE-027`, com gate no catálogo de `DIR-FE-022`; (2) `DIR-ARQ-023` | (1) sim; (2) sim; (3) é fato | (1) **manter como exceção**. (2) vale só para `operations`: segue em `DIR-ARQ-023` reescrita. (3) nada. |
| `DEC-021` vínculos de conta | — | substituída pela `DEC-022` | Nada. |
| `DEC-022` `ui/references/` | `DIR-ARQ-018`, `DIR-FE-027`, checagem | sim | **Manter como exceção** (a fronteira visível é o próprio mecanismo). |
| `DEC-023` `operations` fora da pipeline | `DIR-ARQ-023`, `legacy/modules.md` | **não** | Escrever (etapa 2): remissão em `DIR-ARQ-023`, em `DIR-ARQ-017` e no cabeçalho de `legacy/modules.md`. |
| `DEC-024` regra de baixa | `DIR-DB-050`, `DIR-DB-051` | sim | Não é exceção. |
| `DEC-025` `agreements` é domínio base | `DIR-ARQ-018`, checagem `cross-domain-import` | sim | **Manter como exceção.** Já está na regra geral de dependência. |
| `DEC-026` peça sem variante por consumidor | `DIR-FE-027`, `DIR-CORE-003` | sim | Já é a regra geral. |
| `DEC-027` tela de `categories` desligada | nenhuma regra relaxada | n/a | Só limpeza: `DIR-FE-005` ainda cita `categories/default.tsx` (item 3). |

Exceções que não vieram de `DEC` e entram na mesma conta:

- **`DIR-ARQ-018`/`023`: `modules/*/infra/factories/**` importa `domain/*/infra/instances.ts`.** Só `operation-options.factory.ts` usa. **Manter**, restrita a `modules/operations/infra/factories/**`, até o redesenho.
- **`DIR-ARQ-012`: "`infra/factories/` pode importar de `infra/mock/` na validação de interface".** Não existe nenhuma pasta `infra/mock` fora de `operations`, e a checagem `mock-import` não isenta factory (só `**/infra/mock/**`). A exceção está escrita, mas nada a usa nem a sustenta. **Retirar** do texto da regra; o workflow `define-screen-contract.md` (que manda a factory entregar o mock) passa a dizer que o mock fica em `features/<f>/` ou em stories, sem importar de `infra/mock/` em código de produção. **Decidir:** retirar, ou reescrever como `features/*/factory.ts` e isentá-la na checagem.

## 5. Regras sem uso

| Regra | Hoje | Proposta |
| --- | --- | --- |
| `DIR-ARQ-023` (convivência) | "durante a migração"; catraca de arestas | Reescrita: vale só para `modules/operations` (`DEC-023`); a aresta código novo → `operations` continua sob catraca e some quando o redesenho migrar. Título passa a "Fronteira com o legado (`modules/operations`)"; **ID mantido**. |
| `legacy/modules.md` (arquivo) | "apagado quando o último módulo migrar" | Cabeçalho: vale só para `modules/operations/**`, congelado (`DEC-023`); apagado depois do redesenho. |
| `DIR-ARQ-003` | sem checagem, specs parciais | **Vale só para `modules/operations`** |
| `DIR-ARQ-004`, `005`, `006` | com checagem | **Vale só para `modules/operations`** (`005` ainda tem 3 ocorrências) |
| `DIR-ARQ-007` | já absorvida | **Histórica** (já está riscada) |
| `DIR-ARQ-008`, `009` | com checagem | **Vale só para `modules/operations`** (`009/early-return-in-queries-spec` não tem mais arquivo para checar) |
| `DIR-FE-001` | com checagem | **Vale só para `modules/operations`** (nenhuma page importa `ui/actions` de módulo hoje) |
| `DIR-FE-006` | com checagem | **Histórica**: nenhum `ui/views/**/shared.ts` e `operations` tem uma só view; a regra de `DIR-FE-029` cobre o resto |
| `DIR-FE-008` | com checagem | **Vale só para `modules/operations`** (2 ocorrências) |
| `DIR-FE-013` | com checagem | **Vale só para `modules/operations`** na parte `@/modules`; o vocabulário de domínio nos globais é a `DIR-FE-031` |
| `DIR-FE-014` | revisão | **Histórica**: `operations` não tem `menu-actions/` |
| `DIR-FE-020` | com checagem | **Histórica**: com um só módulo, "import profundo de `ui/` de outro módulo" não pode acontecer; o que sobra (código novo → `operations`) é `DIR-ARQ-023` |

"Histórica" mantém o texto e o ID e muda só o `Status` e o mapa de verificação (nada some, como pedido). A tabela do topo de `legacy/modules.md` ("substituída por") fica, porque diz onde a regra equivalente mora.

## 6. Checagens do `check:rules`

Rodei cada checagem contra a árvore atual (arquivos varridos, ocorrências):

**Passam a olhar só `modules/operations`** (hoje usam `modules/*` ou `modules`):

- `checks.ts`: `USE_CASES` e as checagens `DIR-ARQ-004`, `005`, `006`, `008` (2), `009` (2); `DIR-FE-006`; `DIR-FE-008` (4). Todas só varrem `modules/*/…` (1 a 7 arquivos, todos de `operations`).
- `UI` (constante, usada por `DIR-FE-004`, `010`, `011`, `015` (2), `018`, `020`, `023` (3)): trocar `modules/*/ui` por `modules/operations/ui`.
- Globs `{app,components,hooks,lib,modules,domain,features}` de `DIR-ARQ-002`, `011`, `012`: `modules` vira `modules/operations`. A exclusão `{modules,domain}/*/infra/repositories/**` de `DIR-ARQ-011` vira `{modules/operations,domain/*}/infra/repositories/**`.
- `DIR-FE-009/revalidate-layout` (`{modules/*/ui,features/*}/actions`) e `DIR-FE-016`, `017` (listas de `modules/*/ui`).
- `boundaries.ts`: `DIR-ARQ-021/client-imports-server` (`{…,modules}`) e `DIR-ARQ-024/instances-cross-domain` (alvo `^modules\/`, mantido: continua sendo "domínio importa legado").
- Mantidas como estão: `DIR-ARQ-023/new-code-imports-legacy` (`^modules\/` = `operations`, 2 ocorrências, ver item 2) e `DIR-FE-013/global-imports-module`.

Efeito: a lista fica explícita sobre qual módulo é o legado. Não muda nenhum resultado hoje (todas as ocorrências já são de `operations`); a diferença é que uma pasta nova em `modules/` deixa de ser coberta em silêncio.

**Ficam sem nada para checar** (a checagem não tem arquivo ou não pode mais ocorrer):

| Checagem | Situação |
| --- | --- |
| `DIR-ARQ-009/early-return-in-queries-spec` | 0 arquivos (não há `*queries.spec.ts` em `modules/`) |
| `DIR-FE-006/views-shared-ts` | 0 arquivos |
| `DIR-FE-020/deep-cross-module-ui` | com um só módulo não pode ocorrer; hoje 0 ocorrências. Leva junto `hasDeepCrossModuleUiImport` e `moduleOf` (e os `describe` dos dois em `checks.spec.ts`) |

Proposta: **retirar as três** (a regra correspondente vira "histórica", item 5, e o ID continua no mapa de verificação com estado "histórica"). Se preferir, mantenho `DIR-ARQ-009/early-return-in-queries-spec` e `DIR-FE-006/views-shared-ts` como guarda barata, que é o que as checagens de `domain/` e `features/` já fazem para a estrutura nova (`DIR-FE-029/view-shared-ts` tem 0 arquivos e fica). **Decidir.**

**Checagem nova, a decidir:** `DIR-ARQ-017/new-file-in-modules` (`include: modules/**`, exclui `modules/operations/**`, sempre viola). Fecha a lacuna "pendente" do mapa de verificação em `DIR-ARQ-017`, sem entrada na allowlist, porque hoje não há arquivo fora de `operations`. É checagem nova, então só entra se aprovada.

Specs: `checks.spec.ts` (`moduleOf`, `hasDeepCrossModuleUiImport`) e `boundaries.spec.ts` acompanham as mudanças acima.

## 7. Documentos de orientação (etapa 2)

- **`AGENTS.md`:** "Em refatoração" e "Estrutura do código" passam a descrever o projeto atual; `modules/operations` aparece como única área legada, com remissão a `.agents/backlog/operations/`. As linhas "Legado (`modules/**`)", "Aviso sobre legado" e "Referência de estrutura" são reescritas no mesmo sentido. A matriz de níveis mantém `legacy/modules.md`, agora "só `operations`". Os marcadores gerados pelo Next.js não são tocados.
- **`.agents/rules/README.md`:** a linha de `legacy/modules.md` ("até a migração terminar"), a matriz de escopo (linhas `modules/**`, `app/**`) e a tabela de equivalência de caminhos (vira uma nota histórica curta) deixam de falar em convivência.
- **Workflows:** `define-screen-contract.md` e `connect-mock-to-backend.md` ainda descrevem `modules/<m>/infra/factories`, `application/interfaces/`, `make…().execute(input)`, UoW e `node:test`. Reescritos para `features/<f>/factory.ts`, `use-cases/make*`, `domain/*/infra/instances.ts`, `runInTransaction`, Vitest e `DIR-APP-*`/`DIR-TRP-*`/`DIR-FE-025+`. O passo "mock em `infra/mock/`" depende da decisão do item 4 (`DIR-ARQ-012`).
- **Backlog:** `refactor/plan.md` (seção "Convivência" vira histórico), `tracker.md` (linha "Migração concluída em 22/12/2026"), `phase-0.md` (marcar o item dos workflows) e `backlog/README.md` (`refactor/` histórico, `operations/` trilha ativa). `operations/README.md` já está coerente; só o ponteiro para `AGENTS.md` entra.

## O que precisa de decisão

1. Remover as 2 chaves vazias da allowlist (`DIR-FE-016/archived-literal`, `DIR-FE-018/client-viewport`) e aceitar que nenhuma referência sai por (b = 0)?
2. Retirar as 3 checagens sem objeto (item 6) ou mantê-las como guarda?
3. Criar `DIR-ARQ-017/new-file-in-modules`?
4. `DIR-ARQ-012`: retirar a exceção de `infra/mock` na factory, ou reescrevê-la para `features/*/factory.ts` e isentá-la na checagem?
5. Aceitar as propostas de status do item 5 (`só operations` × `histórica`)?

## Etapa 2: aplicada (22/12/2026)

Decisões: 1 sim; 2 manter as três checagens; 3 criar `DIR-ARQ-017/new-file-in-modules`; 4 retirar a exceção de `infra/mock`; 5 aceitos os status do item 5. Allowlist: 13 → 11 chaves, 21 referências mantidas. Validação: `check:rules`, specs de `scripts/check-rules/` (133) e `typecheck` passam.
