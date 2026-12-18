# Prompt: migrar um módulo pela pipeline

> Modelo reutilizável. Para usar, troque `<módulo>` pelo nome do módulo (ex.: `wallets`) e copie a partir de "Tarefa". O piloto é `wallets`: para ele, inclua também a seção "Só no piloto".
>
> Para o piloto, a primeira linha fica: **Tarefa: migrar o módulo `wallets` (piloto) pela pipeline da refatoração.**

---

# Tarefa: migrar o módulo `<módulo>` pela pipeline da refatoração

## Contexto
O projeto está migrando de `modules/` para `domain/` + `features/`, um módulo por vez. A fundação (fase 0) está pronta: `lib/server/` (`runWithSpaceAccess`, `makeRunInTransaction`, sessão, `DbClient`), `types/transaction.types.ts`, `lib/domain-error.ts`, `domain/space` (`findSpaceAccess`), Vitest e as checagens de fronteira no `check:rules`.

Leia antes de começar, nesta ordem:
1. `.agents/backlog/refactor/plan.md` (estratégia, pipeline, convivência com o legado).
2. `.agents/backlog/refactor/modules/<módulo>.md` (destino previsto, dívida legada, notas). **Este arquivo é a sua lista de trabalho.**
3. `.agents/rules/README.md` (índice, qual conjunto vale para cada caminho e a tabela de equivalência de caminhos).
4. `.agents/rules/architecture.md`, `backend/`, `frontend/`, `testing.md` e `database/seeding.md`. Em `frontend/structure.md`, leia também a seção final "Referência: anatomia de uma feature de tela": toda UI nova segue esse molde.
5. `.agents/backlog/decisions.md` (`DEC-002` em diante).
6. O código atual em `modules/<módulo>/`, as rotas em `app/(private)/<módulo>/` e quem importa `@/modules/<módulo>` fora dele.

## Escopo
- **Dentro:** tudo em `modules/<módulo>/`, as rotas do módulo em `app/`, os casos de seed do módulo e os imports de outros lugares que apontam para ele (passam a apontar para as portas novas).
- **Fora:** migrar outro módulo; mudar regra de negócio; mudar comportamento visível além do que os itens de "Dívida legada a fechar" exigem; corrigir o lint pré-existente fora dos arquivos tocados.
- Quando o código novo precisar de algo que ainda está em outro módulo legado, registre a aresta na allowlist de `check:rules` (`DIR-ARQ-023`) e anote no arquivo do módulo. Não migre o outro módulo para resolver.
- **`operations` está congelado** (`DEC-023`, `.agents/backlog/operations/README.md`). Em `modules/operations/**`, só ajuste mecânico exigido por esta migração (troca de import, ligação na factory legada), registrado no arquivo do módulo. Não mude o que `operations` consome (contratos, actions, queries); se for inevitável, mantenha o contrato antigo vivo. Qualquer outra necessidade que toque `operations` (passo do assistente, peça que só ele usaria, leitura de opções, regra que ele aplica) vira item em `.agents/backlog/operations/inbox.md`, no formato do `README.md` de lá, e não é implementada.

## Como trabalhar
- **Uma etapa por vez, um ou mais commits por etapa.** Movimentos puros de arquivo (`git mv`, sem mudar conteúdo) em commits próprios, separados dos commits que mudam código, para preservar histórico e `blame`.
- Ao fim de cada etapa: `npm run typecheck`, `npm run check:rules` e `npm test` verdes, e a etapa marcada em `modules/<módulo>.md`.
- Ao fechar um item de "Dívida legada a fechar", marque-o e remova a entrada correspondente de `scripts/check-rules/allowlist.json`, se houver. A allowlist só encolhe.
- Siga a regra, não o código vizinho: `modules/` é legado.
- Ao encontrar uma decisão que as regras não cobrem, pare e pergunte, em vez de inventar convenção.

## Etapas

### 1. Inventário, mapa de destino e casos de seed  ⟶ **CHECKPOINT**
Produza, e salve numa seção "Mapa de destino" em `modules/<módulo>.md`:
- **Arquivo por arquivo** de `modules/<módulo>/` e das rotas do módulo: destino (`domain/<entidade>/...` ou `features/<feature>/...`, com a camada) ou "apagar" (com o motivo).
- **Features**, classificadas como: tela; operação com formulário (rota `@modal`, `DIR-FE-028`); operação só de confirmação (sem UI, `DEC-015`); capacidade (`DIR-APP-006`). Nomes em kebab-case (`DIR-ARQ-017`).
- **Árvore de UI de cada feature com tela ou formulário**, no formato da anatomia de referência (`frontend/structure.md`): o que vai em `view/`, cada block (com a seção da tela que ele cobre e o estado de interface que guarda), cada component, os hooks (base e, se houver diferença de dados entre viewports, o delta) e a fatia que cada block recebe. Classifique cada peça pelo teste da `DIR-FE-026` e diga qual pergunta decidiu.
- **Peças de UI promovidas para `domain/<entidade>/ui/`** pelo critério de `DIR-FE-027` (usada por 2 ou mais features e só por props).
- **Comparação entre features da mesma entidade:** liste os blocks e components de todas as features lado a lado e aponte pares com a mesma composição (mesma lista, mesmo card, mesmo formulário com outro invólucro). Cada par vira uma peça parametrizada no domain, ou fica registrado aqui o motivo para não virar.
- **Regras puras** que vão para `domain/<entidade>/core/` (`DIR-CORE-003`) e o que, num use case grande, deveria virar `core/`.
- **Arestas com outros módulos:** o que o módulo usa de outros (vira aresta temporária na allowlist ou dependência de domain já migrado) e quem usa o módulo (consumidores que vão trocar de import).
- **Dados de outro domínio** (tabela obrigatória, `DIR-ARQ-024`; sem nenhum, registre "nenhum"):

  | Valor exibido | Domínio dono | Onde é lido | Onde é ligado (factory) | Precisa entrar na consulta do consumidor? (prova no código) |
  | --- | --- | --- | --- | --- |
  | ex.: saldo da carteira | `movements` | `domain/movements/infra` | `features/wallets-overview/factory.ts` | não: a listagem pagina por nome e soma só os ids da página |

  Se alguma linha tiver "sim" na última coluna, a etapa para no checkpoint com uma decisão a tomar (`decisions.md`).
- **Casos de seed:** módulo(s) de seed do módulo, os estados de tela que cobrem (vazio, arquivado, casos de borda) e as fixtures do perfil `test` para os specs de queries (`DIR-SEED-004`, `DIR-TEST-003`).
- **Dívida legada:** em qual etapa cada item será fechado.
- **Preparação para `operations`:** o que `modules/operations` usa deste módulo e o ajuste mecânico que a migração exige lá; se a escrita do domínio roda dentro de uma transação aberta por outro (`bind*Repository(tx)`); quais peças de escolha e de formulário que o dono já usa ficam em `domain/<entidade>/ui`; quais regras puras uma operação vai precisar ficam em `domain/<entidade>/core`; e os itens que esta migração registra em `.agents/backlog/operations/inbox.md`.
- **Dúvidas:** tudo que as regras não decidem.

**Pare aqui e espere aprovação do mapa antes de mover qualquer arquivo.**

### 2. Rede de segurança
- Specs de caracterização dos use cases de escrita e das queries do módulo, **na forma atual** (no padrão legado, `node:test`), cobrindo os caminhos que a migração vai tocar. As asserções devem sobreviver à migração; só o `setup()` muda depois.
- Specs de integração das queries com as fixtures do perfil `test` (sem `if (!found) return;`).
- Implemente os casos de seed do módulo planejados na etapa 1 e confirme `npm run db:seed:reset`, `npm run check:seed` e `npm run check:db`.
- Resolva aqui os bugs do módulo listados nas notas (comportamento divergente, dados inconsistentes), com spec que prove a correção.

### 3. Domain
- `git mv` de `models/` e `infra/` para `domain/<entidade>/`; depois, em commits separados:
  - schemas só com Zod e `z.infer` (`DIR-CORE-001`), compondo com `lib/schemas/` (`DIR-CORE-002`);
  - regras puras para `core/` com specs em Vitest (`DIR-CORE-003`, `DIR-CORE-004`, `DIR-TEST-002`);
  - repositórios e queries com class fields e `DbClient` no construtor (`DIR-INFRA-001`, `DIR-INFRA-002`);
  - `infra/instances.ts` com as instâncias e os `bind<Entidade>Repository(client)` (`DIR-INFRA-003`);
  - remover interfaces 1:1 e mappers triviais (`DIR-ARQ-019`, `DIR-INFRA-004`).
- O legado ainda em `modules/<módulo>/` passa a importar do domain enquanto as etapas seguintes não terminam.

### 4. Aplicação
- Um use case por arquivo em `features/<feature>/use-cases/`, como `make<Verbo><Entidade>(deps)` com `Deps` escritas à mão com tipos de `domain/*/models` (`DIR-APP-001`), taxonomia de verbos e `Result` explícito (`DIR-APP-002`).
- Acesso ao espaço via `runWithSpaceAccess` com `findSpaceAccess` nas `Deps` (`DIR-APP-003`, `DEC-014`); escrita multi-tabela via `runInTransaction` (`DIR-APP-004`).
- Uma `factory.ts` por feature, com `import "server-only"` na primeira linha, compondo os `make*` a partir de `instances.ts` (`DIR-APP-005`). Capacidades de outras features só pela factory delas (`DIR-ARQ-020`).
- Specs dos use cases em Vitest com fakes inline, portando as asserções da etapa 2 (`DIR-TEST-001`).

### 5. Transporte
- Actions em `features/<feature>/actions/`, no pipeline de `DIR-TRP-002` (sessão → `safeParse` → factory → `Result`, sem `try/catch`), com `revalidatePath` conforme `DIR-FE-009`.
- Server Pages chamando só a factory da feature da tela (`DIR-TRP-001`), com sessão e falhas conforme `DIR-FE-002` e params conforme `DIR-FE-003`.

### 6. UI
- Antes de mexer em `@modal` ou `default.tsx`, confira a documentação em `node_modules/next/dist/docs/` (`DIR-FE-005`) e registre o resultado.
- Siga a árvore de UI aprovada no mapa e a anatomia de referência de `frontend/structure.md`:
  - `view/` (singular, uma por feature) só compõe: blocks, diálogos globais e `useGlobalActions`, sem `useState` e sem montar seções inline (`DIR-FE-025`, `DIR-FE-026`);
  - cada seção da tela com interação própria é um block, que guarda o estado de interface dela e recebe a sua fatia por props; quando o layout da seção muda por viewport, o block tem `desktop.tsx` e `mobile.tsx` (`DIR-FE-026`, `DIR-FE-032`);
  - o hook base fica em `hooks/` e devolve as props agrupadas por seção; `desktop/hook.ts` e `mobile/hook.ts` só existem se houver diferença de dados entre viewports (`DIR-FE-029`, `DIR-FE-032`);
  - components só por props; peças usadas por duas ou mais features, inclusive as quase iguais, sobem parametrizadas para `domain/<entidade>/ui/` (`DIR-FE-027`).
- **Autorrevisão antes de fechar a etapa:** para cada feature, abra `view/desktop/index.tsx` e `view/mobile/index.tsx` e confirme que só há composição; abra cada block e confirme que nenhum busca dados; compare os blocks entre as features da entidade. Registre o resultado no arquivo do módulo.
- Formulários de outra feature por rota `@modal` (`useModalHref`, `useRouteModal`/`useRouteFormModal`); confirmações chamando a action pública da feature dona com o diálogo genérico por estado local (`DIR-FE-028`, `DIR-FE-015`, `DEC-015`).
- Listas mobile com `MobileListRow`/`EntityDrawer` e mapa linha × painel; restaurar na gaveta (`DIR-FE-023`, `DEC-016`); temas de status em `domain/<entidade>/ui/themes/` (`DIR-FE-016`).
- Demais regras de `frontend/` (dados, formulários, componentes) para todo arquivo tocado.

### 7. Fechamento
- Troque todos os imports de `@/modules/<módulo>` no resto do projeto pelas portas novas (factory, `domain/*/models`, `domain/*/ui`, actions públicas).
- Apague `modules/<módulo>/`.
- Remova da allowlist todas as entradas do módulo e as arestas temporárias que dependiam dele.
- Tire `<módulo>` da linha "Legado que viola" de cada regra em `.agents/rules/` onde ele aparecer.
- Confirme que toda a seção "Dívida legada a fechar" de `modules/<módulo>.md` está marcada.

### 8. Validação
- `npm run typecheck`, `npm run check:rules`, `npm test`, `npm run test:integration`, `npm run build` e `npm run lint` (sem erro novo).
- `npm run db:seed:reset`, `npm run check:seed`, `npm run check:db`.
- Liste as telas e rotas do módulo e confira cada uma à mão em desktop e mobile com os dados do seed: carregamento, listas, filtros, formulários, confirmações, arquivados, estados vazios e de erro.
- Registre no arquivo do módulo a árvore final de UI de cada feature, para comparar com a árvore aprovada no mapa.
- Atualize `.agents/backlog/refactor/tracker.md`.

## Só no piloto (`wallets`)
Ao terminar, escreva a seção "Retrospectiva" em `modules/wallets.md`, como pede `plan.md`:
- arquivos tocados por uma mudança típica, antes e depois (escolha duas ou três mudanças reais como exemplo);
- vezes em que surgiu a dúvida "onde isso mora?" e como foi resolvida;
- regras que faltaram, sobraram ou geraram atrito, com o ID;
- ajustes propostos nas regras.

**Não altere as regras com base na retrospectiva:** proponha os ajustes no resumo final e espere aprovação antes de começar o próximo módulo.

## Resumo final
- O que foi migrado (features, domain), o que foi apagado e o que mudou de comportamento (só o que a dívida exigia).
- Arestas temporárias que ficaram na allowlist e de qual módulo elas dependem.
- Desvios do mapa aprovado na etapa 1, com o motivo.
- Dúvidas que ficaram em aberto.
