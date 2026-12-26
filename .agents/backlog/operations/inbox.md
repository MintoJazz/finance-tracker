# Inbox de `operations`

Itens recebidos de outros trabalhos porque tocam `operations`. Regras e formato no `README.md`.

## OPS-001. Seletor de fatura

- **Origem:** "Tarefa seguinte: seletor de ciclos padrão", de `../refactor/modules/cycles.md` (migração de `cycles`); suspensa em 18/12/2026.
- **O que é:** o passo de escolha da fatura no assistente, hoje `modules/operations/ui/components/operation-wizard/steps/intents/card-invoice-step/card-invoice-picker.tsx`, sobre o contrato antigo `CycleOption`.
- **Por que toca `operations`:** a seleção de fatura só existe no assistente. O perfil do cartão só navega pelos ciclos, não escolhe nenhum.
- **Contexto:**
  - Plano original: um `CyclePicker` em `domain/cycles/ui`, de escolha única (fatura) ou múltipla (vencimentos), com `valueField` (`amount`/`remaining`), guardando os ciclos escolhidos para a soma valer entre anos, com entrada no catálogo da `DIR-FE-022`.
  - Revisto na conversa: pelo critério "é a mesma peça em outra tela?" (`DIR-FE-027`), a **seleção** é do assistente, e só as **peças de dentro** são de `cycles`: o navegador de anos (`HorizonNavigator`) e a linha de ciclo (título, situação, período, vencimento, valor), que já estão em `domain/cycles/ui`.
  - Trabalho previsto, a fazer só no redesenho:
    - o use case de opções de fatura (`modules/operations/application/use-cases/get-card-invoice-options.usecase.ts`) passa a projetar `CycleListItem`; saem `CycleOption`, `domain/cycles/models/cycle-option.schema.ts` e `domain/cycles/infra/mappers/cycle-option.mapper.ts` (com o spec);
    - a regra pura de fatura (em qual fatura cai uma data, pré-seleção, fatura fechada) vai para `domain/cycles/core`, com spec;
    - a linha de ciclo de `domain/cycles/ui` ganha seleção (prop ou espaço à direita) sem quebrar a lista;
    - o passo de fatura monta a seleção com `HorizonNavigator` e a linha de ciclo;
    - o modo múltiplo (vencimentos) nasce no passo que o usar.
  - Dúvidas em aberto: "Marcar atrasadas" age no ano visível ou em todos; o que mostrar para ciclos fora da vigência do contrato; "Atrasado" ou "Atrasada" (vocabulário do contexto ou fixo no tema).
  - Dívida ligada: `DIR-FE-019` (o picker busca faturas com `useEffect` no mount) e `DIR-FE-008` (validação manual em `get-card-invoice-options.action.ts`), em `../refactor/modules/operations.md`.
- **Relação com as perguntas:** Q-01, Q-07, Q-08.
- **Status:** resolvido na migração (26/12/2026): extensão `operation-choose-card-invoice`, com o navegador de anos e o `EntityPicker` (a linha de ciclo com seleção mudaria a aparência). O modo múltiplo fica para a segunda etapa.

## OPS-002. Passos de criar categoria duplicam o formulário de `categories`

- **Origem:** análise de 18/12/2026 (`architecture.md`, acoplamento 4).
- **O que é:** `category-creation-steps/` (`name-field`, `color-field`, `icon-field`, `desktop-form`) reimplementa o formulário de categoria e importa UI de `categories` por caminhos internos.
- **Por que toca `operations`:** são passos das intenções `CREATE_CATEGORY` e `CREATE_SUBCATEGORY`.
- **Contexto:** entradas `DIR-FE-020/deep-cross-module-ui` e `DIR-FE-010/schema-shape` na allowlist de `check:rules`. Com a tela de categorias desligada (`DEC-027`), a migração de `categories` leva os seletores de cor e de ícone para `domain/categories/ui` porque `recurrences` e `installments` também os usam; em `operations`, só o import muda (ajuste mecânico). O formulário de categoria da tela sai com ela, então a duplicação do nome e do formulário de desktop fica para o redesenho.
- **Relação com as perguntas:** Q-01, Q-07.
- **Status:** resolvido na migração (26/12/2026): categoria virou o passo base de classificação, com o mecanismo de `domain/categories`.

## OPS-003. `EntityPicker` genérico

- **Origem:** análise de 18/12/2026.
- **O que é:** `modules/operations/ui/components/entity-picker/index.tsx` é um seletor com busca e lista, aparentemente sem vocabulário de domínio, base dos seletores de conta, categoria e subcategoria.
- **Por que toca `operations`:** é usado só pelo assistente hoje.
- **Contexto:** candidato a `components/` global se for genérico de verdade. Só sai de `operations` antes do redesenho se outra tela precisar dele.
- **Relação com as perguntas:** Q-07.
- **Status:** resolvido (21/12/2026, migração de `recurrences`): a base foi para `components/entity-picker`; os pickers de categoria e subcategoria, para `domain/categories/ui`; o de conta segue em `operations`, que só mudou os imports.

## OPS-004. Leituras de conta e factory legada

- **Origem:** migrações de `wallets`, `movements` e `cards`.
- **O que é:** `OperationOptionsFactory` liga `makeWalletQueries(balanceAmountQueries.sumByBalance)`, `CardPrismaQueries`, `cycleQueries` e o acesso ao espaço legado.
- **Por que toca `operations`:** cada migração de um domínio que o assistente lê obriga um ajuste mecânico nessa factory.
- **Contexto:** ajuste mecânico permitido pelo congelamento (`README.md`, regra 1). Registre cada ajuste no arquivo do módulo que o causou.
- **Relação com as perguntas:** Q-05, Q-08.
- **Status:** resolvido na migração (26/12/2026): `features/record-operation/factory.ts`.

## OPS-005. Abertura da operação a partir de outras telas

- **Origem:** migração de `wallets` (`features/wallet-profile/commands/profile.ts` importa `operationHref`).
- **O que é:** as telas abrem a operação com `operationHref` (de `@/modules/operations/ui`), com seed na URL.
- **Por que toca `operations`:** é a porta de entrada universal; a aresta `features/*` → `modules/operations` fica na allowlist até a migração.
- **Contexto:** a lista completa de telas que abrem a operação é tarefa da fase B.
- **Relação com as perguntas:** Q-10.
- **Status:** resolvido na migração (26/12/2026): `operationHref` em `domain/operations/ui`.

## OPS-006. Baixa automática de repasse e reembolso (modo `AUTO`)

- **Origem:** `DEC-024` e `DIR-DB-051`, 18/12/2026.
- **O que é:** quando o devedor paga uma cobrança cuja regra de baixa está em `AUTO`, a baixa do lado credor (`CLAIM_RECEIPT`) é gravada na mesma transação, cada lado com a própria `Entry` no próprio contexto.
- **Por que toca `operations`:** pagar a cobrança é uma operação; a escrita automática acontece dentro dela.
- **Contexto:** a regra mora em `domain/agreements` (`DIR-DB-050`). Depende do ponto b da `DEC-024` (em qual contexto mora a regra entre contextos), do contrato de escrita dos domínios dentro da transação da operação e de planos com nós em mais de um espaço. No mesmo contexto (cartão padrão), não há escrita: o vínculo é derivado (`DIR-DB-046`) e não toca `operations`. Base para a discussão: `../refactor/settlement-rule-cross-context.md`.
- **Relação com as perguntas:** Q-05, Q-06, Q-13.
- **Status:** aguardando.

## OPS-007. Criação de categoria duplicada no handler de operações

- **Origem:** migração de `categories` (21/12/2026).
- **O que é:** `CreateCategoryBalanceHandler` monta o pai, valida e grava o `Balance` por conta própria, repetindo `create` de `domain/categories/infra`.
- **Por que toca `operations`:** é o executor da ação `CREATE_CATEGORY_BALANCE`.
- **Contexto:** hoje só a regra é compartilhada (`domain/categories/core`). No redesenho, gravar por `bindCategoryRepository(tx).create`, ligado pela factory.
- **Relação com as perguntas:** Q-01.
- **Status:** resolvido na migração (26/12/2026): sem o nó `CREATE_CATEGORY_BALANCE`; a classificação é resolvida por `resolveSubcategoryId` na transação.
