# Diretrizes de Infraestrutura

Nível: **acesso a dados** de cada domínio, em `domain/<entidade>/infra/`: repositórios, queries, mappers e instâncias.

## [DIR-INFRA-001] Queries (leitura) separadas de Repository (escrita)

- **Escopo:** `domain/*/infra/repositories/*-prisma.{queries,repository}.ts`
- **Invariante:** Todo domínio separa `*-prisma.queries.ts` (leituras de tela, listagens paginadas, filtros, agregações) de `*-prisma.repository.ts` (mutações e leituras mínimas de estado necessárias para escrever).
- **Gatilho (WHEN):** Ao criar ou estender uma operação de acesso a banco.
- **Ação obrigatória (THEN):** Leitura de tela ou relatório em `*.queries.ts`; escrita (`create`, `update`, `archive`, `insert`, busca por ID para mutação) em `*.repository.ts`.
- **Antipadrão (NEVER):** Listagem paginada ou agregação no repository; `create`/`update`/`delete`/`upsert` em queries.
- **Por quê:** CQRS leve e uniforme: as leituras ficam livres para otimizar (`select`, views SQL) sem poluir a escrita. A separação semântica entre comandos está em `DIR-ARQ-014`.
- **Verificação:** grep em `check:rules` bloqueando `.create`, `.update`, `.delete` e `.upsert` em `*.queries.ts` (fase 0).
- **Status:** confirmada
- **Origem:** work-tracker.api `DIR-INFRA-001` (12/2026)

## [DIR-INFRA-002] Repositórios e queries como classes com _class fields_ e cliente injetável

- **Escopo:** `domain/*/infra/repositories/*-prisma.{repository,queries}.ts`
- **Invariante:** Repositórios e queries são classes centralizadoras por domínio, com métodos públicos e auxiliares declarados como propriedades _arrow function_ (`method = async (...) => {}`), e recebem o cliente de banco no construtor, com o singleton como padrão (`constructor(private readonly db: DbClient = prisma)`).
- **Gatilho (WHEN):** Ao criar uma classe de repositório ou queries, ou adicionar um método.
- **Ação obrigatória (THEN):** Declarar métodos com sintaxe de _class field_, auxiliares como `private`, `select` enxuto, e aceitar o cliente no construtor para permitir a versão ligada à transação (`DIR-APP-004`).
- **Antipadrão (NEVER):** Métodos de protótipo (`async method() {}`) em classes cujos métodos são extraídos na factory; importar o `prisma` global dentro dos métodos em vez de usar `this.db`.
- **Por quê:** O `this` fica preso à instância quando a factory passa o método solto para o use case, e a mesma classe serve dentro e fora de transação.
- **Verificação:** revisão; grep em `check:rules` por métodos de protótipo nesses arquivos (fase 0).
- **Status:** confirmada
- **Origem:** work-tracker.api `DIR-INFRA-002`, adaptada (12/2026)

## [DIR-INFRA-003] `instances.ts` como único ponto de instanciação

- **Escopo:** `domain/*/infra/instances.ts`
- **Invariante:** Cada domínio tem um `infra/instances.ts` que cria uma única vez as instâncias de repositório e queries (`export const walletRepository = new WalletPrismaRepository()`) e expõe `bind<Entidade>Repository(client)` para a versão ligada a uma transação. É o único arquivo onde `new *Repository` e `new *Queries` aparecem.
- **Gatilho (WHEN):** Ao criar um repositório ou queries, ou quando uma factory precisa deles.
- **Ação obrigatória (THEN):** Exportar as instâncias e os `bind*` daqui; factories e seed importam deste arquivo.
- **Antipadrão (NEVER):** `new *Repository` ou `new *Queries` em factory, use case, action ou outro domínio; `import "server-only"` neste arquivo (`DIR-ARQ-022`).
- **Por quê:** Uma instância por processo, uma fonte para trocar implementação e um ponto de reaproveitamento para o seed e os testes de integração.
- **Verificação:** grep em `check:rules` garantindo `new *PrismaRepository` e `new *PrismaQueries` só em `domain/*/infra/instances.ts` (fase 0).
- **Status:** confirmada
- **Origem:** work-tracker.api `DIR-INFRA-003`, adaptada (12/2026)

## [DIR-INFRA-004] Mappers como camada opcional

- **Escopo:** `domain/*/infra/mappers/*.mapper.ts`
- **Invariante:** Mappers vivem em `infra/mappers/` e só existem quando há tradução estrutural não trivial ou junção de várias tabelas. Tipos brutos do Prisma nunca saem de `domain/*/infra`.
- **Gatilho (WHEN):** Quando o formato do Prisma diverge do contrato de `models/` e o `select` não resolve de forma limpa.
- **Ação obrigatória (THEN):** Isolar a transformação em `infra/mappers/` e devolver o formato de `models/`.
- **Antipadrão (NEVER):** Mapper 1:1 trivial; devolver objeto do Prisma com campos não previstos em `models/`.
- **Por quê:** Evita acoplar as camadas de cima ao ORM sem pagar mapper desnecessário.
- **Verificação:** revisão.
- **Status:** confirmada
- **Origem:** work-tracker.api `DIR-INFRA-004` (12/2026)

---

## [DIR-ARQ-001] Paginação no servidor com exceção para séries temporais

- **Escopo:** `domain/*/infra/repositories/*-prisma.queries.ts`, `features/*/use-cases/**` e, enquanto existirem, `modules/*/application/interfaces/*-queries.interface.ts`, `modules/*/infra/repositories/*-prisma.queries.ts`.
- **Invariante:** Toda listagem de domínio é paginada no servidor retornando `Page<T>`, exceto séries temporais paginadas por horizonte (`offset` / `from` / `to`). _(Regime: código novo obrigatório, legado em catraca.)_
- **Gatilho (WHEN):** Ao criar ou estender uma consulta de listagem (`list*`) ou filtro dependente de estado derivado.
- **Ação obrigatória (THEN):** Aplicar `skip/take/count` na `infra` retornando `Page<T>` e resolver filtros de estado derivado na persistência via predicados locais do módulo ou views SQL.
- **Antipadrão (NEVER):** Retornar listas completas sem paginação para filtrar ou paginar no cliente.
- **Por quê:** Mantém contrato único e escalável para listagens sem vazar regras de banco para fora da `infra` nem empurrar grandes volumes para o cliente.
- **Legado que viola:** `recurrences`, `installments`, `categories` — ver a seção `DIR-ARQ-001` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Verificação:** revisão — Paginação no servidor; sem padrão textual confiável. Estado: revisão (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Auditoria completa dos módulos (B15)

## [DIR-ARQ-010] Leitura de registros arquivados por ID (`removedAt`)

- **Escopo:** `domain/*/infra/repositories/*-prisma.{queries,repository}.ts`, `features/*/use-cases/**` e, enquanto existirem, `modules/*/infra/repositories/*-prisma.queries.ts`, `modules/*/infra/repositories/*-prisma.repository.ts`, `modules/*/application/use-cases/`.
- **Invariante:** Listagens (`list*`) filtram `removedAt: null` por padrão (ou `{ not: null }` quando `archivedOnly: true`); buscas por ID (`findByIdAndContextId`, `find*ProfileById`, `find*ById`) nunca filtram `removedAt` e sempre expõem `isArchived: boolean`.
- **Gatilho (WHEN):** Ao implementar consultas de listagem ou busca por ID em módulos com soft delete (`removedAt`).
- **Ação obrigatória (THEN):** Retornar o registro arquivado nas buscas por ID expondo `isArchived`, deixando a decisão de bloquear edição ou permitir visualização/restauração para o use case.
- **Antipadrão (NEVER):** Filtrar `removedAt: null` silenciosamente em métodos `find*ById` ou `findByIdAndContextId`, mascarando registros arquivados como "não encontrados", ou omitir `isArchived` no retorno.
- **Por quê:** Garante que telas de itens arquivados e fluxos de `archive`/`restore` distingam "não existe" de "está arquivado" no use case, sem filtros silenciosos na query.
- **Legado que viola:** nenhum conhecido — ver a seção `DIR-ARQ-010` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Verificação:** teste + revisão — `*.queries.spec.ts` buscando arquivado por ID (falta em `wallets` e `cards`). Estado: parcial (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Auditoria completa dos módulos (B13)
- **Implementa:** `DIR-UX-008`, `DIR-DOM-010`

## [DIR-ARQ-011] Escopo de tenant em SQL cru (`$queryRaw` / `$executeRaw`)

- **Escopo:** `domain/*/infra/repositories/**` e, enquanto existirem, `modules/*/infra/repositories/`.
- **Invariante:** SQL cru (`$queryRaw` / `$executeRaw`) só existe em `infra/repositories/`, nunca confia apenas em escopo prévio do chamador, e exige `contextId` como parâmetro obrigatório filtrado no `WHERE` (diretamente ou via `INNER JOIN "Balance" b ON ... AND b."contextId" = ${contextId}`). Pode ser método público ou privado desde que cumpra essa regra.
- **Por quê:** O SQL cru contorna os filtros do Prisma Client e das chaves compostas, então não pode depender de quem chama.
- **Gatilho (WHEN):** Ao escrever ou revisar qualquer consulta com `$queryRaw` ou `$executeRaw`.
- **Ação obrigatória (THEN):** Receber `contextId` como parâmetro obrigatório na assinatura (e na interface em `application/interfaces`, quando público) e filtrar por `contextId` no `WHERE` com interpolação parametrizada (`Prisma.sql` / template tag), unindo com `"Balance"` quando a tabela não possuir a coluna.
- **Antipadrão (NEVER):** Executar `$queryRaw` / `$executeRaw` sem `contextId` obrigatório no `WHERE`, concatenar SQL por string ou utilizá-lo fora de `infra/repositories/`.
- **Verificação:** check:rules + teste + revisão — `DIR-ARQ-011/raw-sql-outside-repositories`; isolamento em `recurrence-prisma.queries.spec.ts`; `contextId` no `WHERE` em revisão de segurança. Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Legado que viola:** Nenhum conhecido em código de produção — ver a seção `DIR-ARQ-011` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Status:** confirmada
- **Origem:** Auditoria `wallets` vs `recurrences` (X06)
- **Implementa:** `DIR-DOM-002`

## [DIR-ARQ-012] Isolamento de `infra/mock`

- **Escopo:** `features/**`, `domain/**`, `app/` (exceto `*.spec.ts` e `*.stories.tsx`); e, enquanto existirem, `modules/*/ui/`, `modules/*/application/`, `modules/*/infra/` (exceto `infra/mock/`).
- **Invariante:** Nenhum código de produção importa valores, helpers ou tipos (`import type`) de `infra/mock/`; tipos de produção vivem em `models/` e helpers de UI ou domínio vivem em `ui/` ou `application/`.
- **Gatilho (WHEN):** Ao criar ou revisar imports em rotas, actions, views, componentes, use cases ou mappers.
- **Exceção:** `infra/factories/` pode importar de `infra/mock/` enquanto a feature está na etapa de validação de interface. Ao conectar ao backend, o import de mock sai da factory (checklist final: `grep -rn "infra/mock" modules/*/infra/factories` sem ocorrências do módulo).
- **Ação obrigatória (THEN):** Importar tipos de produção exclusivamente de `models/` e helpers de produção de `ui/` ou `application/`, mantendo `infra/mock/` restrito a testes, stories ou prototipação isolada.
- **Antipadrão (NEVER):** Importar constantes, funções ou `import type` de `infra/mock/` em arquivos de produção.
- **Por quê:** Impede vazamento de dados fictícios e acoplamento acidental de rotas e componentes de produção a artefatos de prototipação.
- **Legado que viola:** `recurrences`, `installments`, `operations`, `movements` — ver a seção `DIR-ARQ-012` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Verificação:** check:rules — `DIR-ARQ-012/mock-import`. Estado: catraca (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Auditoria completa dos módulos (X07)

## [DIR-ARQ-014] Separação semântica de CQRS (Commands de domínio × Queries × Repository)

- **Escopo:** `features/*/use-cases/**`, `domain/*/infra/repositories/**` e, enquanto existirem, `modules/*/application/use-cases/`, `modules/*/infra/repositories/`.
- **Invariante:** Use cases de escrita (Commands) modelam intenções na linguagem do domínio — um comando por ação com invariante própria — e nunca um `update*` CRUD genérico que mistura regras distintas; `*.repository.ts` (persistência de escrita) e `*.queries.ts` (projeções de leitura) são caminhos paralelos até o Prisma e nunca passam um pelo outro. _(Regime: código novo obrigatório, legado em catraca.)_
- **Gatilho (WHEN):** Ao criar ou refatorar use cases de escrita, repositórios ou queries de um módulo.
- **Ação obrigatória (THEN):** Nomear e separar use cases de escrita pela intenção de negócio (ex.: `renameInstallment`, `adjustInstallmentDueDate`, `adjustInstallmentValues`). Restringir `*.repository.ts` ao carregamento/gravação necessários às invariantes de escrita e `*.queries.ts` às projeções de leitura. Compartilhar lógica entre escrita e leitura exclusivamente via serviços/calculadoras puras ou policies.
- **Antipadrão (NEVER):** Criar `update*` genérico que agrupa alterações com invariantes diferentes no mesmo comando; colocar regra de negócio dentro de `*.repository.ts`; fazer `*.repository.ts` chamar `*.queries.ts` (acoplando escrita a View Model) ou `*.queries.ts` chamar `*.repository.ts`.
- **Por quê:** Mantém comandos pequenos, testáveis e alinhados 1-para-1 às invariantes de `business/domain.md`/`database/`, e evita que mudanças de UI quebrem escrita ou que leituras carreguem agregados pesados.
- **Legado que viola:** `cards`, `recurrences`, `categories` — ver a seção `DIR-ARQ-014` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Verificação:** revisão — Semântica de comandos e isolamento repository/queries. Estado: revisão.
- **Status:** confirmada
- **Origem:** Piloto de contrato (`installment-profile`) e revisão de CQRS (12/2026)
