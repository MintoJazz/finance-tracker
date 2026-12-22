# Diretrizes de Arquitetura

Nível: **organização geral do código**: onde cada coisa mora, quem pode depender de quem e a fronteira com o legado que resta (`modules/operations`). O detalhe de cada camada está em `backend/` (aplicação, núcleo, infra, transporte) e `frontend/`. O índice de todas as regras está em `README.md`.

## [DIR-ARQ-017] Estrutura: `domain/`, `features/` e `app/`

- **Escopo:** raiz do repositório (`domain/**`, `features/**`, `app/**`; `modules/**` só para a proibição de arquivo novo)
- **Invariante:** Código de domínio novo vive em duas árvores. `domain/<entidade>/` guarda o que a entidade é: `models/`, `core/` (opcional), `infra/` e `ui/` (peças reutilizáveis só por props). `features/<feature>/` guarda o que o usuário faz: `factory.ts`, `use-cases/`, `actions/`, `schemas/` e a UI da feature. Uma feature é uma tela (`wallet-profile`), uma operação (`archive-wallet`) ou uma capacidade sem UI (`card-invoice-options`). `app/` só declara rotas e compõe. `modules/` contém só `operations`, legado congelado até o redesenho (`DEC-023`).
- **Gatilho (WHEN):** Ao criar arquivo de domínio, use case, action, tela ou componente de entidade.
- **Ação obrigatória (THEN):** Colocar o arquivo em `domain/<entidade>/` se ele descreve a entidade e serve a mais de uma feature; em `features/<feature>/` se ele pertence a uma operação ou tela. Nomear features em kebab-case com verbo e entidade para operações (`archive-wallet`), nome da tela para telas (`wallets-overview`) e nome da capacidade para as demais.
- **Antipadrão (NEVER):** Criar código novo dentro de `modules/`; colocar use case, action ou hook de dados em `domain/`; criar pasta de feature por entidade agrupando várias operações (`features/wallets/`).
- **Por quê:** A unidade de mudança passa a ser a operação ou a tela. O que é da entidade fica num lugar neutro, reutilizável por qualquer feature sem dependência entre features.
- **Verificação:** `check:rules` — `DIR-ARQ-017/new-file-in-modules` (arquivo em `modules/` fora de `modules/operations`); o resto em revisão.
- **Status:** confirmada
- **Origem:** Planejamento da refatoração (12/2026), `DEC-002`

## [DIR-ARQ-018] Direção de dependência entre camadas

- **Escopo:** `domain/**`, `features/**`, `app/**`
- **Invariante:** As dependências seguem um sentido só. Dentro da feature: `actions/` e Server Pages → `factory.ts` → `use-cases/` → `domain/*/core` e `domain/*/models`. Só `factory.ts` importa `domain/*/infra`. No domain: `infra` → `core` → `models`; `ui` → `models` e `core`. `domain/*` nunca importa `features/*`. `domain/A` só importa `domain/B` com `import type` de `models/`. **Domínios base** (`DEC-025`, `DEC-029`): `agreements`, `categories` e `movements`. Qualquer domínio importa deles só o que expõem: `agreements`, `models` e `core` (o contrato que cartões, parcelamentos, recorrências e ciclos usam); `movements`, `infra/instances` (só dentro de um `instances.ts`); `categories`, `core` e `infra/instances` (esta só dentro de um `instances.ts`). Os base não importam quem os usa e não formam ciclo: `agreements` não importa nenhum domínio, `categories` só `agreements`, `movements` só `agreements` e `categories` (o `check:rules` barra o caminho inverso). O que um base precisar de domínio que não é base (o fim do ciclo, para `agreements`) chega por parâmetro. Outra exceção: `domain/*/ui` importa `domain/<dono>/ui/references/**`, a pasta pública do dono para peças que mostram, em telas de outros domínios, uma referência a um conceito dele (ex.: vínculo de conta). Essas peças funcionam só por props, sem buscar dados, e o contrato delas fica em `types/`; listas, extratos e seções inteiras não entram (`DEC-022`). Exceção: `modules/operations/infra/factories/**` pode importar `domain/*/infra/instances.ts` (e só ele), até o redesenho de `operations` (`DEC-023`).
- **Gatilho (WHEN):** Ao adicionar um import entre arquivos de `domain/`, `features/` ou `app/`.
- **Ação obrigatória (THEN):** Respeitar o sentido acima. Quando uma feature precisa de dados de duas entidades, juntar as instâncias na `factory.ts` da feature. Quando o dado de outro domínio vem dentro do resumo da entidade, ver `DIR-ARQ-024`.
- **Antipadrão (NEVER):** Importar `domain/*/infra` em use case, action, page ou componente; importar `features/*` em `domain/*`; importar `infra/` de outro domínio dentro de um domínio.
- **Por quê:** Mantém a regra de negócio testável sem banco nem framework, e faz da factory o único lugar onde as peças se conectam.
- **Verificação:** lint de fronteira (`no-restricted-imports` ou `eslint-plugin-boundaries`) e `check:rules` (fase 0).
- **Status:** confirmada
- **Origem:** work-tracker.api `DIR-ARQ-001`, adaptada (12/2026)

## [DIR-ARQ-019] Assimetria interna e corte de cerimônia

- **Escopo:** `domain/*/{core,infra}/**`, `features/*/use-cases/**`
- **Invariante:** A complexidade interna acompanha a complexidade real do domínio. `core/` e `infra/mappers/` só existem com justificativa concreta (regra pura, tradução de dados não trivial). Não existem interfaces `I*Repository` espelhando uma única implementação: os use cases declaram tipos estruturais locais (`Deps`).
- **Gatilho (WHEN):** Ao estruturar um domínio novo ou adicionar uma operação.
- **Ação obrigatória (THEN):** Usar Zod (`z.infer`) e o `select` do Prisma como fonte de verdade dos contratos e declarar `Deps` inline no use case (`DIR-APP-001`).
- **Antipadrão (NEVER):** Criar `core/` vazio, arquivo `*.interface.ts` 1:1 com uma implementação, ou mapper que só repassa campos.
- **Por quê:** Evita boilerplate em domínios simples e reserva o isolamento completo para onde ele dá retorno.
- **Verificação:** revisão.
- **Status:** confirmada
- **Origem:** work-tracker.api `DIR-ARQ-002` (12/2026)

## [DIR-ARQ-020] Comunicação entre features pela factory

- **Escopo:** `features/*/factory.ts`
- **Invariante:** No servidor, uma feature usa a capacidade de outra apenas importando a função pronta exposta pela `factory.ts` da feature dona, e somente dentro da própria `factory.ts`, que a injeta como `Dep`. Use case não chama use case.
- **Gatilho (WHEN):** Quando uma feature precisa de uma capacidade exposta por outra (uma leitura com regra própria, `DIR-APP-006`). Leituras do domínio, como o acesso ao espaço, não passam por aqui: a factory as importa direto de `domain/*/infra`.
- **Ação obrigatória (THEN):** Importar a função da `factory.ts` da feature dona na `factory.ts` consumidora e injetá-la nas `Deps` do use case.
- **Antipadrão (NEVER):** Importar `use-cases/` de outra feature; instanciar o use case de outra feature; chamar a factory de outra feature fora de uma `factory.ts`. A única outra importação entre features é no cliente: uma tela chamando a Server Action pública de uma operação de confirmação (`DIR-FE-028`, `DEC-015`).
- **Por quê:** A factory é a porta de entrada de cada feature; o grafo entre features fica explícito em poucos arquivos.
- **Verificação:** lint de fronteira (fase 0) e revisão.
- **Status:** confirmada
- **Origem:** work-tracker.api `DIR-ARQ-003`, adaptada para features (12/2026), `DEC-003`

## [DIR-ARQ-021] Primitivas compartilhadas em endereços fixos

- **Escopo:** `types/**`, `lib/**`, `lib/server/**`
- **Invariante:** Primitivas usadas por dois ou mais domínios ou features vivem em três endereços, separados por pureza: `types/` para contratos de tipo globais (`Result<T>`, `Page<T>`, `RunInTransaction<TTx>`); `lib/` para o que é puro e pode rodar no cliente e no servidor (formatadores, datas civis, schemas base, `DomainError`); `lib/server/` para o que depende de I/O ou do servidor (cliente Prisma, `makeRunInTransaction`, `runWithSpaceAccess`, leitura de sessão).
- **Gatilho (WHEN):** Ao criar ou reutilizar uma primitiva entre domínios ou features.
- **Ação obrigatória (THEN):** Centralizar a primitiva no endereço correspondente antes de reutilizá-la.
- **Antipadrão (NEVER):** Duplicar `Result`, `DomainError` ou helpers de validação dentro de `domain/` ou `features/`; colocar em `lib/` (fora de `lib/server/`) algo que importe Prisma, `next/headers` ou APIs do Node.
- **Por quê:** Elimina divergência de contratos básicos e dá aos agentes um endereço previsível; a separação por pureza impede que código de servidor entre no bundle do cliente.
- **Verificação:** revisão; lint bloqueando `@/lib/server/**` em arquivos `"use client"` (fase 0).
- **Status:** confirmada
- **Origem:** work-tracker.api `DIR-ARQ-004`, adaptada (12/2026)

## [DIR-ARQ-022] Fronteira entre servidor e cliente

- **Escopo:** `features/*/factory.ts`, `domain/*/infra/**`, `domain/*/ui/**`, `lib/server/**`
- **Invariante:** Todo `features/*/factory.ts` começa com `import "server-only"`. `domain/*/ui/**` nunca importa `domain/*/infra/**`, `features/*/use-cases/**`, `features/*/factory.ts` nem `lib/server/**`. `domain/*/infra/instances.ts` e `lib/server/**` não usam `server-only`, porque seed e testes rodam em Node puro (`tsx`, Vitest), onde esse pacote lança erro; a proteção deles vem do lint.
- **Gatilho (WHEN):** Ao criar uma factory, um componente em `domain/*/ui` ou um helper de servidor.
- **Ação obrigatória (THEN):** Marcar a factory com `server-only` e manter os imports de servidor fora de qualquer árvore de cliente.
- **Antipadrão (NEVER):** Importar factory, infra ou `lib/server` em componente; colocar `server-only` em `instances.ts` ou em `lib/server/prisma.ts`.
- **Por quê:** Um import errado quebra o build em vez de vazar Prisma e credenciais para o navegador, sem impedir o seed e os testes de reaproveitarem o acesso a dados.
- **Verificação:** build do Next (para `server-only`) e lint de fronteira (fase 0).
- **Status:** confirmada
- **Origem:** Planejamento da refatoração (12/2026)

## [DIR-ARQ-023] Fronteira com o legado (`modules/operations`)

- **Escopo:** `modules/operations/**`, `domain/**`, `features/**`, `scripts/check-rules/allowlist.json`
- **Invariante:** A migração terminou: `modules/operations` é a única área legada, fora da pipeline e congelada até o redesenho (`DEC-023`; trilha em `.agents/backlog/operations/`). Ele segue as regras gerais desta pasta mais `legacy/modules.md`; as regras que dependem da estrutura nova (`DIR-ARQ-017` a `020`, `DIR-APP-001`, `DIR-APP-005`, `DIR-INFRA-003`, `DIR-TRP-001`, `DIR-TRP-002`, `DIR-FE-025` a `031`, `DIR-TEST-001`) não se aplicam a ele. Só recebe ajuste mecânico exigido por outro trabalho; o resto vai para `operations/inbox.md`. Código legado pode importar de `domain/` e `features/` pelas portas públicas (factory, `domain/*/models`, `domain/*/core`, `domain/*/ui` e actions; `DEC-020`). `modules/operations/infra/factories/**` pode importar `domain/*/infra/instances.ts` (e só ele). Código novo só importa de `modules/operations` por arestas registradas na allowlist de `check:rules`, que só encolhe. Uma entrada nova na allowlist só entra quando a alternativa é piorar código novo ou mover lógica para o legado, com motivo no campo `reason` e registro em `operations/inbox.md`. As arestas somem quando o redesenho migrar `operations`.
- **Gatilho (WHEN):** Ao mexer em código que toca `modules/operations`, ou quando código novo precisa de algo que ainda está lá.
- **Ação obrigatória (THEN):** Registrar o item em `.agents/backlog/operations/inbox.md` e, se for aresta de código novo, na allowlist. Ao fim do redesenho, apagar `modules/`, o arquivo `legacy/modules.md` e as arestas.
- **Antipadrão (NEVER):** Copiar padrões de `modules/` para código novo; criar pasta ou arquivo novo em `modules/` fora de `operations`; criar aresta nova de código novo para `modules/` sem registrá-la; refatorar `modules/operations` fora do redesenho.
- **Por quê:** Mantém o legado isolado e visível enquanto o desenho de `operations` não existe, sem deixar a dívida crescer.
- **Verificação:** `check:rules` — `DIR-ARQ-023/new-code-imports-legacy` (catraca) e `DIR-ARQ-017/new-file-in-modules`.
- **Status:** confirmada (escopo reduzido a `modules/operations` em 22/12/2026, fim da migração)
- **Origem:** Planejamento da refatoração (12/2026), `DEC-011`, `DEC-023`

## [DIR-ARQ-024] Dado derivado de outro domínio

- **Escopo:** `domain/*/infra/**`, `features/*/factory.ts`, `lib/server/**`
- **Invariante:** Um dado que um domínio calcula e outro exibe (saldo de carteira e de cartão pela soma do razão, contagem de itens, último uso) tem um dono só: o domínio que guarda os registros de onde ele sai. O consumidor declara, na própria infra, o tipo da função de que precisa (ex.: `SumByBalance`) e a recebe por injeção; o `instances.ts` dele expõe um construtor (`makeWalletQueries(sumByBalance)`). Quando o dono é domínio base (`movements`, `categories`; `DEC-029`), o próprio `instances.ts` do consumidor importa o dono, monta a consulta e a exporta pronta (`walletQueries`, `cardQueries`, `installmentQueries`, `recurrenceQueries`); o construtor continua exportado para testes e casos especiais, e a factory usa a consulta pronta. Quando o dono não é base, a ligação continua na `factory.ts` da feature, como em qualquer leitura entre domínios.
- **Exceção:** estado derivado que precisa ser filtrado no banco. A situação do ciclo depende das somas do razão e dos valores previstos, então `domain/cycles/infra` lê essas tabelas direto, sem importar a infra de outro domínio (`DEC-019`).
- **Gatilho (WHEN):** Ao montar um resumo ou detalhe que mostra um valor calculado a partir de tabelas de outro domínio, ou ao pensar em criar uma pasta compartilhada em `lib/server/` para uma regra de negócio.
- **Ação obrigatória (THEN):** (1) Identificar o domínio dono pelos registros de origem. (2) Pôr a leitura na infra dele e expor pelo `instances.ts` dele. (3) No consumidor, tipar a dependência na própria infra e ligar na factory. (4) Antes de propor qualquer outro lugar, conferir no código se o valor precisa entrar na consulta do consumidor (ordenar, filtrar ou paginar por ele). Se precisar, abrir uma decisão em `decisions.md` antes de implementar.
- **Antipadrão (NEVER):** `domain/A/infra` importando `domain/B/infra` (salvo `instances.ts` importando `infra/instances` de um domínio base) ou `modules/operations`; criar `lib/server/<conceito de negócio>/` para dividir uma leitura entre domínios; duplicar a consulta no consumidor; justificar um lugar compartilhado com uma necessidade (ordenar por saldo) que o código não tem.
- **Por quê:** `lib/server/` é para primitivas sem dono no negócio (sessão, transação, cliente do banco). Uma regra do razão ali perde o dono, e cada consumidor passa a poder mudá-la. Com o dono no domínio e a ligação na factory, a regra fica num lugar só e a direção de dependência não muda.
- **Verificação:** `check:rules`: `domain/*/infra/instances.ts` não importa outro `domain/*/infra` (exceto `infra/instances` de `movements` e `categories`) nem `modules/**`; base não importa quem o usa; `lib/server/**` não importa `domain/*/infra`.
- **Status:** confirmada
- **Origem:** retrospectiva do piloto `wallets` (12/2026), `DEC-018`

---

## [DIR-ARQ-002] Separação de datas por natureza (instantes vs. datas civis)

- **Escopo:** `lib/formatters.ts`, `domain/*/models/**`, `domain/*/infra/mappers/**`, `domain/*/ui/**`, `features/**`; e `modules/operations/**` (legado congelado, `DEC-023`).
- **Invariante:** Instantes reais (`createdAt`, `removedAt`) trafegam como `Date` e são formatados com `formatInstant(Date)`; datas civis (`dueDate`, `competanceDate`, `date`, `startsAt`, `endsAt`, `effectiveAt`, `effectiveFrom`, `nextDueDate`, `closingDate`, `settlementDate`, `birthDate`, `from`/`to`, `lastActivityAt` derivado de `dueDate`) trafegam como string `"YYYY-MM-DD"`, convertem para `Date` apenas na fronteira do Prisma e em calculadoras puras, e são formatadas com `formatCivilDate(string)`. _(Regime: código novo obrigatório, legado em catraca — mais de 5 módulos violam.)_
- **Gatilho (WHEN):** Ao modelar, validar, mapear, comparar ou exibir qualquer campo de data em schemas, DTOs, mappers, use cases ou UI.
- **Ação obrigatória (THEN):** Usar `Date` + `formatInstant` para instantes e string `"YYYY-MM-DD"` + `formatCivilDate` para datas civis, concentrando conversões Prisma/string nos helpers compartilhados da `infra`.
- **Antipadrão (NEVER):** Trafegar datas civis como `Date` entre camadas, usar `new Date("YYYY-MM-DD")` em lógica/UI ou aplicar normalização UTC (`toCivilDate`) em instantes reais.
- **Por quê:** Impede deslocamentos silenciosos de fuso horário (UTC vs. UTC-3) em datas financeiras e permite que o TypeScript barre a mistura entre instantes e datas de calendário.
- **Legado que viola:** `components` (`components/form/date-picker/date-range.tsx`) e `operations` — ver a seção `DIR-ARQ-002` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Verificação:** check:rules + revisão — `DIR-ARQ-002/format-date-deprecated`; `new Date(arg)` fica em revisão (uso legítimo nas fronteiras). Estado: catraca (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Auditoria completa dos módulos (B22)
- **Implementa:** `DIR-UX-009`
