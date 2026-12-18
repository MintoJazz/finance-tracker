# Regras do FinanceTracker

Regras atômicas, cada uma com um ID estável. **O ID não muda quando a regra muda de arquivo**: o backlog, as allowlists de `check:rules` e as próprias regras citam IDs, e este índice diz onde cada um está.

## Organização

| Pasta / arquivo | Prefixos | Governa |
| --- | --- | --- |
| `business/domain.md` | `DIR-DOM` | O que é verdade no negócio. Não cita tabela, coluna, enum ou arquivo. |
| `business/ux.md` | `DIR-UX` | O que o usuário percebe em qualquer tela. Não cita componente, hook, rota ou arquivo. |
| `database/` | `DIR-DB`, `DIR-SEED` | Como gravar e apurar: estrutura, semântica, integridade, ciclo de vida, estado derivado, fronteiras e seed. |
| `architecture.md` | `DIR-ARQ` | Estrutura geral (`domain/`, `features/`, `app/`), direção de dependência, primitivas, servidor × cliente, convivência com o legado, datas. |
| `backend/core.md` | `DIR-CORE`, `DIR-ARQ` | `models/` e `core/` de cada domínio; contratos de leitura (`EntityOption`, `XSummary`, `XDetails`). |
| `backend/application.md` | `DIR-APP` | Use cases (`make*`), `Result`, helper de acesso, transação, `factory.ts`. |
| `backend/infra.md` | `DIR-INFRA`, `DIR-ARQ` | Repositórios, queries, `instances.ts`, mappers, paginação, arquivados, SQL cru, mocks, CQRS. |
| `backend/transport.md` | `DIR-TRP`, `DIR-FE` | Server Actions e Server Pages: única porta pela factory, pipeline, sessão e params. |
| `frontend/` | `DIR-FE` | Estrutura da UI, rotas, dados no cliente, formulários e componentes. |
| `testing.md` | `DIR-TEST` | Vitest, cobertura mínima, integração com banco real. |
| `legacy/modules.md` | `DIR-ARQ`, `DIR-FE` | Regras que valem só para `modules/**` até a migração terminar. |
| `verification.md` | — | Como cada regra é verificada (`check:rules`, `check:db`, testes, revisão). |

Regras de implementação apontam o fato que garantem com `Implementa: DIR-DOM-xxx` / `DIR-UX-xxx`, e o fato lista de volta em `Implementada por:` (`check:rules` valida os dois lados). Regra nova que mistura níveis é dividida: o fato vai para `business/` e a implementação cita o fato.

## Qual conjunto vale para cada caminho

| Caminho | Regras que valem |
| --- | --- |
| `domain/**`, `features/**` | Todas, exceto `legacy/modules.md`. |
| `app/**` | Todas, exceto `legacy/modules.md`; páginas que ainda servem módulos legados seguem também `DIR-FE-001`. |
| `modules/**` (legado) | Todas as gerais **mais** `legacy/modules.md`; não valem as regras que dependem da estrutura nova, listadas em `DIR-ARQ-023`. |
| `components/**`, `hooks/**`, `lib/**`, `types/**` | Todas as gerais; `DIR-FE-031` e `DIR-ARQ-021` em especial. |
| `prisma/**` | `database/` (incluindo `seeding.md`). |

## Equivalência de caminhos

Várias regras que continuam valendo foram escritas antes da estrutura nova e citam caminhos de `modules/`. No código novo, leia cada caminho pelo equivalente abaixo:

| Caminho citado na regra | Equivalente no código novo |
| --- | --- |
| `modules/<m>/models/` | `domain/<entidade>/models/` (schemas por operação: `features/<f>/schemas/`) |
| `modules/<m>/application/use-cases/` | `features/<f>/use-cases/` |
| `modules/<m>/application/services/`, `policies/` | `domain/<entidade>/core/` (se puro e síncrono) |
| `modules/<m>/infra/repositories/`, `mappers/` | `domain/<entidade>/infra/repositories/`, `mappers/` |
| `modules/<m>/infra/factories/` | `features/<f>/factory.ts` + `domain/<entidade>/infra/instances.ts` |
| `modules/<m>/infra/mock/` | `domain/<entidade>/infra/mock/` |
| `modules/<m>/ui/actions/` | `features/<f>/actions/` |
| `modules/<m>/ui/views/` | `features/<f>/view/` (uma por feature, `DIR-FE-025`) |
| `modules/<m>/ui/components/` | `features/<f>/{blocks,components}/` ou `domain/<entidade>/ui/` (`DIR-FE-027`) |
| `modules/<m>/ui/menu-actions/` | `features/<f>/commands/` |
| `modules/<m>/ui/themes/` | `domain/<entidade>/ui/themes/` |
| `modules/<m>/ui/hooks/` | `features/<f>/hooks/` |

## Índice

### `DIR-DOM`

| ID | Regra | Arquivo |
| --- | --- | --- |
| `DIR-DOM-001` | Pessoa existe sem login | `business/domain.md` |
| `DIR-DOM-002` | Espaços financeiros isolados | `business/domain.md` |
| `DIR-DOM-003` | Papéis no espaço financeiro | `business/domain.md` |
| `DIR-DOM-004` | Todo espaço tem um gestor ativo | `business/domain.md` |
| `DIR-DOM-005` | Ciclo de vida do membro | `business/domain.md` |
| `DIR-DOM-006` | Acesso ao espaço por situação e papel | `business/domain.md` |
| `DIR-DOM-007` | Categorias hierárquicas; só subcategorias recebem lançamentos | `business/domain.md` |
| `DIR-DOM-008` | Carteiras, cartões e reservas não têm hierarquia | `business/domain.md` |
| `DIR-DOM-009` | Compromissos são classificados pela categoria acima deles; repasses, pela contraparte | `business/domain.md` |
| `DIR-DOM-010` | Arquivar preserva o histórico e congela a conta | `business/domain.md` |
| `DIR-DOM-011` | Carteira pode ficar com saldo negativo | `business/domain.md` |
| `DIR-DOM-012` | Reserva sem regra definida | `business/domain.md` |
| `DIR-DOM-013` | Término planejado × interrupção | `business/domain.md` |
| `DIR-DOM-014` | Frequência, intervalo e compromisso pontual | `business/domain.md` |
| `DIR-DOM-015` | Ciclos começam na data de início e não têm lacunas | `business/domain.md` |
| `DIR-DOM-016` | Datas de fechamento e vencimento | `business/domain.md` |
| `DIR-DOM-017` | Mudar datas não reescreve o passado | `business/domain.md` |
| `DIR-DOM-018` | Valor esperado do ciclo e reajustes | `business/domain.md` |
| `DIR-DOM-019` | Fatura é calculada, não é um registro | `business/domain.md` |
| `DIR-DOM-020` | Situação de um compromisso é calculada | `business/domain.md` |
| `DIR-DOM-021` | Tipos de compromisso | `business/domain.md` |
| `DIR-DOM-022` | Parcelamento: no cartão a parcela é transferida, mês a mês é paga | `business/domain.md` |
| `DIR-DOM-023` | Dois relógios: data de caixa × competência | `business/domain.md` |
| `DIR-DOM-024` | Pagar atrasado ou adiantado quita o ciclo devido | `business/domain.md` |
| `DIR-DOM-025` | Lançamento à vista × transferência | `business/domain.md` |
| `DIR-DOM-026` | Liquidação local × cobrança entre espaços | `business/domain.md` |
| `DIR-DOM-027` | Corrigir é estornar e relançar | `business/domain.md` |
| `DIR-DOM-028` | Ajuste de saldo | `business/domain.md` |
| `DIR-DOM-029` | Rateio não altera a compra original | `business/domain.md` |
| `DIR-DOM-030` | Etapas de uma cobrança | `business/domain.md` |
| `DIR-DOM-031` | Efeito orçamentário da cobrança recebida | `business/domain.md` |
| `DIR-DOM-032` | Amizade: um vínculo por par | `business/domain.md` |
| `DIR-DOM-033` | Amizade com pessoa sem login exige aceite do gestor | `business/domain.md` |
| `DIR-DOM-034` | Bloqueio é unilateral e invisível | `business/domain.md` |
| `DIR-DOM-035` | Convites e cobranças exigem amizade ativa | `business/domain.md` |
| `DIR-DOM-036` | Valores de um ciclo | `business/domain.md` |
| `DIR-DOM-037` | Situação de um ciclo | `business/domain.md` |
| `DIR-DOM-038` | Sem comprovante em lançamento | `business/domain.md` |
| `DIR-DOM-039` | Trocar a categoria reclassifica o histórico | `business/domain.md` |
| `DIR-DOM-040` | Tipos de lançamento | `business/domain.md` |
| `DIR-DOM-041` | Arquivar parcelamento é encerrá-lo antecipadamente | `business/domain.md` |

### `DIR-UX`

| ID | Regra | Arquivo |
| --- | --- | --- |
| `DIR-UX-001` | Arquivar e restaurar pedem confirmação | `business/ux.md` |
| `DIR-UX-002` | Envio bloqueia o botão e mostra progresso | `business/ux.md` |
| `DIR-UX-003` | Carregamento mostra esqueleto do conteúdo | `business/ux.md` |
| `DIR-UX-004` | Status com rótulo e cor consistentes | `business/ux.md` |
| `DIR-UX-005` | Falhas degradam só o que falhou | `business/ux.md` |
| `DIR-UX-006` | Mensagens de resultado | `business/ux.md` |
| `DIR-UX-007` | Filtros e paginação sobrevivem a recarregar e compartilhar | `business/ux.md` |
| `DIR-UX-008` | Arquivados saem das listas, mas continuam acessíveis | `business/ux.md` |
| `DIR-UX-009` | Dinheiro e datas com formato único | `business/ux.md` |
| `DIR-UX-010` | Valores e eventos apresentados na perspectiva da conta | `business/ux.md` |
| `DIR-UX-011` | Lista no celular em duas linhas; o toque abre o painel completo do item | `business/ux.md` |
| `DIR-UX-012` | Toda lista decide o que fica na linha e o que vai para o painel | `business/ux.md` |
| `DIR-UX-013` | O painel leva às entidades ligadas ao item pelo bloco de vínculos | `business/ux.md` |

### `DIR-DB`

| ID | Regra | Arquivo |
| --- | --- | --- |
| `DIR-DB-001` | Desacoplamento entre `Party` e `Auth` | `database/structure.md` |
| `DIR-DB-002` | Gestão de dependentes via `ContextMember` | `database/structure.md` |
| `DIR-DB-003` | Isolamento multi-tenant via `FinancialContext` | `database/boundaries.md` |
| `DIR-DB-004` | Semântica de `ContextMemberRole` | `database/semantics.md` |
| `DIR-DB-005` | Governança mínima de `FinancialContext` (`OWNER` ou `ADMIN`) | `database/integrity.md` |
| `DIR-DB-006` | Ciclo de vida e datas de `ContextMemberStatus` | `database/lifecycle.md` |
| `DIR-DB-007` | Categorias contábeis modeladas como `Balance` | `database/structure.md` |
| `DIR-DB-008` | Lançamentos em categorias restritos a nós folha | `database/integrity.md` |
| `DIR-DB-009` | Contas patrimoniais sempre como nós raiz | `database/structure.md` |
| `DIR-DB-010` | Herança recursiva de categoria via `parentId` | `database/structure.md` |
| `DIR-DB-011` | Soft delete de `Balance` via `removedAt` | `database/lifecycle.md` |
| `DIR-DB-012` | `BalanceType.RESERVE` sem aplicação prática atual | `database/semantics.md` |
| `DIR-DB-013` | Distinção entre `Agreement.endsAt` e `Agreement.isActive` | `database/semantics.md` |
| `DIR-DB-014` | Combinação de `CycleFrequency` e `Agreement.interval` | `database/semantics.md` |
| `DIR-DB-015` | Fatiamento de ciclos (_Forward-Projecting Cycle_) a partir de `startsAt` | `database/derived-state.md` |
| `DIR-DB-016` | `dueMonth` e `closingMonth` restritos a `YEARLY` | `database/semantics.md` |
| `DIR-DB-017` | Janela de ciclo (`closingDay`) não exclusiva de `CREDIT` | `database/semantics.md` |
| `DIR-DB-018` | Versionamento imutável de `CycleRule` via `effectiveFrom` | `database/lifecycle.md` |
| `DIR-DB-019` | Valor esperado do ciclo via somatório positivo de `AgreementAmountEntry` | `database/derived-state.md` |
| `DIR-DB-020` | Faturas derivadas sem tabela física | `database/structure.md` |
| `DIR-DB-021` | Estrutura de despesas futuras recorrentes e obrigações pontuais | `database/structure.md` |
| `DIR-DB-022` | Estrutura de parcelamentos (`INSTALLMENT` em fatura e mês a mês) | `database/structure.md` |
| `DIR-DB-023` | Valores monetários em centavos com sinal absoluto | `database/semantics.md` |
| `DIR-DB-024` | Invariante de circulação (soma zero para `type != ADJUSTMENT`) | `database/integrity.md` |
| `DIR-DB-025` | `Movement.amount` como fonte única da verdade vs. `Movement.direction` legado | `database/semantics.md` |
| `DIR-DB-026` | Escopo de `EntryType.DIRECT` vs `EntryType.TRANSFER` | `database/semantics.md` |
| `DIR-DB-027` | Distinção entre `SETTLEMENT`, `CLAIM_PAYMENT` e `CLAIM_RECEIPT` | `database/semantics.md` |
| `DIR-DB-028` | Invariante de conciliação unilateral (`EntryType.ADJUSTMENT`) | `database/integrity.md` |
| `DIR-DB-029` | Estorno append-only via `EntryType.REVERSAL` | `database/lifecycle.md` |
| `DIR-DB-030` | Relógio duplo: `dueDate` vs `competanceDate` | `database/semantics.md` |
| `DIR-DB-031` | Preenchimento e nulabilidade de `Entry.competanceDate` | `database/integrity.md` |
| `DIR-DB-032` | Imutabilidade da compra original em rateios (`CLAIM_OPENING`) | `database/lifecycle.md` |
| `DIR-DB-033` | Cardinalidade e direção exatas de `FriendshipEdge` | `database/semantics.md` |
| `DIR-DB-034` | Confirmação de upload em `Attachment` | `database/lifecycle.md` |
| `DIR-DB-035` | Descontinuação de comprovantes de transação (`ENTRY_RECEIPT`) | `database/lifecycle.md` |
| `DIR-DB-036` | Unicidade por par `{A, B}` e hard delete em `Friendship` | `database/integrity.md` |
| `DIR-DB-037` | `Friendship` com `Party` sem `Auth` nasce `PENDING` | `database/lifecycle.md` |
| `DIR-DB-038` | Bloqueio unilateral por flag booleana em `FriendshipEdge` | `database/lifecycle.md` |
| `DIR-DB-039` | Pré-requisito de `Friendship` ativo e desbloqueado para convites e `CLAIM_OPENING` | `database/integrity.md` |
| `DIR-DB-040` | Obrigação como estado derivado para `PAYABLE`, `RECEIVABLE` e `INSTALLMENT` | `database/derived-state.md` |
| `DIR-DB-041` | Ancoragem de `competanceDate` em `SETTLEMENT` na janela do ciclo pago | `database/derived-state.md` |
| `DIR-DB-042` | Ciclo único para contratos `CycleFrequency.ONCE` | `database/derived-state.md` |
| `DIR-DB-043` | Unidade atômica de 6 contas e estrutura de `parentId` em cobranças | `database/structure.md` |
| `DIR-DB-044` | Movimentos e mutação estrutural por etapa do ciclo de cobrança | `database/lifecycle.md` |
| `DIR-DB-045` | Polaridade e classificação das pernas de um ciclo (`recognized`, `paid`, `transferred` e `remaining`) | `database/semantics.md` |
| `DIR-DB-046` | Status derivado de ciclo (`PAID` vs. `TRANSFERRED`) | `database/derived-state.md` |
| `DIR-DB-047` | Equalização orçamentária via navegação recursiva em `Balance.parentId` no `CLAIM_RECEIPT` | `database/derived-state.md` |
| `DIR-DB-048` | Reclassificação de categoria in place restrita a pernas `CATEGORY` | `database/lifecycle.md` |
| `DIR-DB-049` | Leituras de saldo, ciclo e fatura ignoram estornos e estornados | `database/derived-state.md` |
| `DIR-DB-050` | Regra de baixa: destino declarado da baixa de uma obrigação | `database/structure.md` |
| `DIR-DB-051` | Vínculo automático de baixa (modo `AUTO` da regra de baixa) | `database/lifecycle.md` |

### `DIR-SEED`

| ID | Regra | Arquivo |
| --- | --- | --- |
| `DIR-SEED-001` | Separação de responsabilidades em `prisma/seed/` | `database/seeding.md` |
| `DIR-SEED-002` | Factories enxutas e focadas em entidade | `database/seeding.md` |
| `DIR-SEED-003` | Isolamento de dados estáticos em `presets/` | `database/seeding.md` |
| `DIR-SEED-004` | Granularidade de módulos e execução por perfil | `database/seeding.md` |
| `DIR-SEED-005` | Compartilhamento de estado via `SeedContext` e `dependsOn` | `database/seeding.md` |
| `DIR-SEED-006` | Idempotência no perfil `base` e reset explícito com trava de produção | `database/seeding.md` |
| `DIR-SEED-007` | Verificações de seed sem falhas silenciosas | `database/seeding.md` |

### `DIR-ARQ`

| ID | Regra | Arquivo |
| --- | --- | --- |
| `DIR-ARQ-001` | Paginação no servidor com exceção para séries temporais | `backend/infra.md` |
| `DIR-ARQ-002` | Separação de datas por natureza (instantes vs. datas civis) | `architecture.md` |
| `DIR-ARQ-003` | Erro de domínio (`policies/`, `Result` e UoW) | `legacy/modules.md` |
| `DIR-ARQ-004` | Mensagem genérica para erros inesperados | `legacy/modules.md` |
| `DIR-ARQ-005` | Log padronizado de falha de acesso e permissão | `legacy/modules.md` |
| `DIR-ARQ-006` | Retorno explícito em use cases | `legacy/modules.md` |
| `DIR-ARQ-007` | ~~Validação de filtros de listagem com `safeParse` na Server Action~~ — absorvida por `DIR-FE-008` | `legacy/modules.md` |
| `DIR-ARQ-008` | Cobertura mínima de specs co-localizados (escopo enxuto) | `legacy/modules.md` |
| `DIR-ARQ-009` | Isolamento de testes unitários e asserções obrigatórias em queries | `legacy/modules.md` |
| `DIR-ARQ-010` | Leitura de registros arquivados por ID (`removedAt`) | `backend/infra.md` |
| `DIR-ARQ-011` | Escopo de tenant em SQL cru (`$queryRaw` / `$executeRaw`) | `backend/infra.md` |
| `DIR-ARQ-012` | Isolamento de `infra/mock` | `backend/infra.md` |
| `DIR-ARQ-013` | Projeção de leitura por contexto no backend (View Model para componentes canônicos) | `backend/core.md` |
| `DIR-ARQ-014` | Separação semântica de CQRS (Commands de domínio × Queries × Repository) | `backend/infra.md` |
| `DIR-ARQ-015` | Leitura de entidade: identidade comum (`EntityOption`) e dois níveis (`XSummary` → `XDetails`) | `backend/core.md` |
| `DIR-ARQ-016` | Referência a outra entidade é sempre uma `EntityOption`, dentro do item de origem | `backend/core.md` |
| `DIR-ARQ-017` | Estrutura: `domain/`, `features/` e `app/` | `architecture.md` |
| `DIR-ARQ-018` | Direção de dependência entre camadas | `architecture.md` |
| `DIR-ARQ-019` | Assimetria interna e corte de cerimônia | `architecture.md` |
| `DIR-ARQ-020` | Comunicação entre features pela factory | `architecture.md` |
| `DIR-ARQ-021` | Primitivas compartilhadas em endereços fixos | `architecture.md` |
| `DIR-ARQ-022` | Fronteira entre servidor e cliente | `architecture.md` |
| `DIR-ARQ-023` | Convivência com o legado durante a migração | `architecture.md` |
| `DIR-ARQ-024` | Dado derivado de outro domínio | `architecture.md` |

### `DIR-CORE`

| ID | Regra | Arquivo |
| --- | --- | --- |
| `DIR-CORE-001` | `models/` só com schemas Zod e tipos inferidos | `backend/core.md` |
| `DIR-CORE-002` | Composição com primitivas de schema compartilhadas | `backend/core.md` |
| `DIR-CORE-003` | Núcleo puro e síncrono | `backend/core.md` |
| `DIR-CORE-004` | `DomainError` sinaliza violação de regra no núcleo | `backend/core.md` |

### `DIR-APP`

| ID | Regra | Arquivo |
| --- | --- | --- |
| `DIR-APP-001` | Use cases funcionais atômicos (`make*`) com `Deps` tipadas por `models/` | `backend/application.md` |
| `DIR-APP-002` | Taxonomia de verbos e fronteira do `Result<T>` | `backend/application.md` |
| `DIR-APP-003` | Concerns transversais via helper `runWithSpaceAccess` | `backend/application.md` |
| `DIR-APP-004` | Transação por port funcional, sem tipos do Prisma | `backend/application.md` |
| `DIR-APP-005` | `factory.ts` como composition root e porta de entrada da feature | `backend/application.md` |
| `DIR-APP-006` | Leitura usada por várias telas | `backend/application.md` |

### `DIR-INFRA`

| ID | Regra | Arquivo |
| --- | --- | --- |
| `DIR-INFRA-001` | Queries (leitura) separadas de Repository (escrita) | `backend/infra.md` |
| `DIR-INFRA-002` | Repositórios e queries como classes com _class fields_ e cliente injetável | `backend/infra.md` |
| `DIR-INFRA-003` | `instances.ts` como único ponto de instanciação | `backend/infra.md` |
| `DIR-INFRA-004` | Mappers como camada opcional | `backend/infra.md` |

### `DIR-TRP`

| ID | Regra | Arquivo |
| --- | --- | --- |
| `DIR-TRP-001` | Actions e Server Pages só falam com a factory da feature | `backend/transport.md` |
| `DIR-TRP-002` | Pipeline único das Server Actions | `backend/transport.md` |

### `DIR-FE`

| ID | Regra | Arquivo |
| --- | --- | --- |
| `DIR-FE-001` | Server Pages consomem Use Case via Factory, não Server Actions | `legacy/modules.md` |
| `DIR-FE-002` | Tratamento de sessão, falhas de carga e logging em Server Pages | `backend/transport.md` |
| `DIR-FE-003` | Validação de params e searchParams com Zod safeParse em Server Pages | `backend/transport.md` |
| `DIR-FE-004` | Rotas de modal centralizadas na raiz do módulo e fechamento via helper global | `frontend/routing.md` |
| `DIR-FE-005` | Um default.tsx por slot paralelo declarado na raiz e sem layouts pass-through | `frontend/routing.md` |
| `DIR-FE-006` | Estrutura de views com AdaptiveConfig e lógica comum em hooks/ | `legacy/modules.md` |
| `DIR-FE-007` | Filtros na URL e paginação/scroll infinito no servidor | `frontend/data.md` |
| `DIR-FE-008` | Pipeline único em Server Actions, sem try/catch local | `legacy/modules.md` |
| `DIR-FE-009` | Escopo de revalidatePath e invalidação entre módulos | `frontend/data.md` |
| `DIR-FE-010` | Schemas dedicados por operação e Wizards com useFormContext e sub-schema por step | `frontend/forms.md` |
| `DIR-FE-011` | Preservação do Result Pattern no cliente e consistência de toasts | `frontend/data.md` |
| `DIR-FE-012` | Estados de submitting em forms/wizards e Skeleton em carregamentos assíncronos | `frontend/forms.md` |
| `DIR-FE-013` | Globais agnósticos de domínio (sem @/modules nem vocabulário de entidade) | `legacy/modules.md` |
| `DIR-FE-014` | Organização de menu-actions por superfície e montagem de contexto em hooks | `legacy/modules.md` |
| `DIR-FE-015` | Fluxo de arquivar/restaurar por estado local, com confirmação e via revalidatePath | `frontend/data.md` |
| `DIR-FE-016` | Centralização de temas e rótulos de status | `frontend/components.md` |
| `DIR-FE-017` | Formatação via helpers globais e extração de estado derivado | `frontend/components.md` |
| `DIR-FE-018` | Detecção de viewport no servidor via getDeviceViewport + ViewContainer | `frontend/routing.md` |
| `DIR-FE-019` | Carga inicial sempre via Server Page (sem useEffect de fetch no mount) | `frontend/routing.md` |
| `DIR-FE-020` | Fronteira entre módulos em ui/ via fachada pública ou composição em app/ | `legacy/modules.md` |
| `DIR-FE-021` | Componentes canônicos orientados a contrato de apresentação (sem `scope` nem `switch` de contexto) | `frontend/components.md` |
| `DIR-FE-022` | Catálogo obrigatório de componentes canônicos de domínio | `frontend/components.md` |
| `DIR-FE-023` | Lista mobile com `MobileListRow`, gaveta com `EntityDrawer`/`DrawerHeader` e mapa linha × painel junto da linha | `frontend/components.md` |
| `DIR-FE-024` | Vínculos na gaveta: `EntityDrawer.Link` só desenha, o módulo de origem monta | `frontend/components.md` |
| `DIR-FE-025` | Camadas de UI da feature | `frontend/structure.md` |
| `DIR-FE-026` | Critério entre view, block e component | `frontend/structure.md` |
| `DIR-FE-027` | Peças compartilhadas em `domain/*/ui` | `frontend/structure.md` |
| `DIR-FE-028` | Composição entre features na UI por rota | `frontend/structure.md` |
| `DIR-FE-029` | View adaptativa: hook base e delta só quando há diferença real | `frontend/structure.md` |
| `DIR-FE-030` | `commands/` por superfície, com contexto montado no hook | `frontend/structure.md` |
| `DIR-FE-031` | Globais agnósticos de domínio | `frontend/structure.md` |
| `DIR-FE-032` | Fluxo de dados da UI: hook → view → block | `frontend/structure.md` |

### `DIR-TEST`

| ID | Regra | Arquivo |
| --- | --- | --- |
| `DIR-TEST-001` | Specs co-localizados com Vitest, por camada | `testing.md` |
| `DIR-TEST-002` | Cobertura mínima | `testing.md` |
| `DIR-TEST-003` | Integração de queries contra PostgreSQL real, com dados garantidos | `testing.md` |
