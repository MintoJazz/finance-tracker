# Diretrizes de Teste

Nível: **testes automatizados** do código novo (`domain/**`, `features/**`). Os specs de `modules/operations/**` seguem `DIR-ARQ-008` e `DIR-ARQ-009` (`legacy/modules.md`) até o redesenho (`DEC-023`), quando passam para estas regras.

## [DIR-TEST-001] Specs co-localizados com Vitest, por camada

- **Escopo:** `domain/**/*.spec.ts`, `features/**/*.spec.ts`, `tests/integration/**`
- **Invariante:** Testes vivem ao lado do arquivo testado (`*.spec.ts`) e rodam com Vitest. Única exceção: o spec de consistência entre domínios, que precisa importar a infra de dois ou mais, mora em `tests/integration/*.integration.spec.ts`. `domain/*/core` é testado puro e síncrono, sem mock. Use cases são testados chamando `make*(deps)` com funções fake inline, incluindo `runInTransaction: (work) => work(fakeTx)`. Specs unitários não importam Prisma, `lib/server/prisma` nem `domain/*/infra/instances.ts`.
- **Gatilho (WHEN):** Ao criar regra em `core/`, use case com ramificação ou mapper com lógica.
- **Ação obrigatória (THEN):** Criar o spec no mesmo diretório, injetando só as funções que o fluxo usa.
- **Antipadrão (NEVER):** Biblioteca de mock para simular repositório inteiro quando o use case aceita funções inline; spec unitário tocando banco.
- **Por quê:** Confiança alta com manutenção baixa, e o agente encontra e atualiza o teste junto com o código.
- **Verificação:** `npm test` (Vitest para `domain/` e `features/`); `check:rules` portando `DIR-ARQ-009/prisma-in-unit-spec` (fase 0).
- **Status:** confirmada
- **Origem:** work-tracker.api `DIR-TEST-001`, adaptada (12/2026), `DEC-007`

## [DIR-TEST-002] Cobertura mínima

- **Escopo:** `features/*/use-cases/`, `domain/*/core/`, `domain/*/infra/mappers/`
- **Invariante:** Todo use case de escrita, toda função de `core/` com regra ou cálculo e todo mapper com transformação de data ou valor têm spec co-localizado.
- **Gatilho (WHEN):** Ao criar ou alterar um desses arquivos.
- **Ação obrigatória (THEN):** Criar ou atualizar o spec irmão.
- **Antipadrão (NEVER):** Entregar mutação, calculadora pura ou mapper com regra de data ou valor sem spec.
- **Por quê:** Concentra o esforço onde bugs corrompem estado financeiro, sem exigir spec de arquivo trivial.
- **Verificação:** `check:rules` portando `DIR-ARQ-008/write-use-case-without-spec` e `DIR-ARQ-008/service-without-spec` para `features/**` e `domain/*/core/**` (fase 0).
- **Status:** confirmada
- **Origem:** `DIR-ARQ-008` adaptada (12/2026)

## [DIR-TEST-003] Integração de queries contra PostgreSQL real, com dados garantidos

- **Escopo:** `domain/*/infra/repositories/*.{queries,integration}.spec.ts`, `tests/integration/*.integration.spec.ts`
- **Invariante:** Queries com paginação, agregação, filtro derivado, view SQL ou SQL cru são testadas contra um PostgreSQL real, com os dados do perfil `test` do seed (`DIR-SEED-004`), e falham explicitamente quando o dado esperado não existe. Rodam num script separado dos unitários.
- **Gatilho (WHEN):** Ao criar ou alterar uma query desse tipo.
- **Ação obrigatória (THEN):** Escrever o teste de integração usando as fixtures do perfil `test` e um script próprio (ex.: `test:integration`).
- **Antipadrão (NEVER):** Mockar o cliente Prisma para testar SQL; `if (!found) return;` antes das asserções; rodar integração no mesmo comando rápido dos unitários.
- **Por quê:** Valida índices, `select`, agregações e isolamento por contexto sem deixar teste passar verde sem asserção.
- **Verificação:** script de integração no CI ou no `verify`; `check:rules` portando `DIR-ARQ-009/early-return-in-queries-spec` (fase 0).
- **Status:** confirmada
- **Origem:** work-tracker.api `DIR-TEST-002` e `DIR-ARQ-009`, adaptadas (12/2026)
