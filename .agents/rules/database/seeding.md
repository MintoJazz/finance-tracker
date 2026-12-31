# Diretrizes de Seeding (`DIR-SEED`)

> **Escopo global:** `prisma/seed/**`
> **Objetivo:** Manter o sistema de seeds modular, expansível, idempotente no perfil `base` e livre de acoplamento entre cenários ou duplicação de regras de negócio.

## Índice Rápido

| Código         | Regra                                                                 | Foco                          |
| :------------- | :-------------------------------------------------------------------- | :---------------------------- |
| `DIR-SEED-001` | Separação de responsabilidades em `prisma/seed/`                               | Estrutura e orquestrador      |
| `DIR-SEED-002` | Factories enxutas e focadas em entidade                               | `factories/`                  |
| `DIR-SEED-003` | Isolamento de dados estáticos em `presets/`                           | `presets/`                    |
| `DIR-SEED-004` | Granularidade de módulos e execução por perfil                        | `modules/` e `registry.ts`    |
| `DIR-SEED-005` | Compartilhamento de estado via `SeedContext` e `dependsOn`            | Comunicação entre módulos     |
| `DIR-SEED-006` | Idempotência no perfil `base` e reset explícito com trava de produção | Segurança e reexecutabilidade |
| `DIR-SEED-007` | Verificações de seed sem falhas silenciosas                           | `checks/`                     |
| `DIR-SEED-008` | Datas dos cenários relativas ao dia da carga                          | `utils/timeline.ts`           |

---

## [DIR-SEED-001] Separação de responsabilidades em `prisma/seed/`

- **Escopo:** `prisma/seed/**`
- **Invariante:** O sistema de seeds organiza-se em cinco responsabilidades isoladas: orquestração (`index.ts`, `registry.ts`, `types.ts`), utilitários de infraestrutura (`utils/`), criação de entidades (`factories/`), dados estáticos de referência (`presets/`) e cenários executáveis (`modules/`).
- **Gatilho (WHEN):** Ao criar ou estender qualquer arquivo dentro de `prisma/seed/`.
- **Ação obrigatória (THEN):** Alocar cada artefato na pasta correspondente à sua responsabilidade, mantendo `index.ts` restrito ao parse de argumentos da CLI, controle de reset e loop de execução.
- **Antipadrão (NEVER):** Escrever lógica de criação de registros diretamente no `index.ts`, misturar listas de dados estáticos dentro de `factories/` ou criar um único arquivo monolítico de seed.
- **Por quê:** Garante expansibilidade linear: novos domínios e cenários são adicionados por composição, sem inflar ou quebrar o núcleo do orquestrador.
- **Verificação:** Revisão de estrutura garantindo que `index.ts` não importa modelos de negócio nem contém chamadas `prisma.<model>.create/upsert`.

---

## [DIR-SEED-002] Factories enxutas e focadas em entidade

- **Escopo:** `prisma/seed/factories/**`
- **Invariante:** Cada factory corresponde a uma única entidade (ou agregado mínimo), fornecendo defaults válidos e aceitando overrides parciais, sem acumular regras de negócio complexas nem orquestrar cenários completos.
- **Gatilho (WHEN):** Ao criar uma nova factory ou adicionar um campo obrigatório no `schema.prisma`.
- **Ação obrigatória (THEN):** Expor builders puros (`build<Entidade>`) e, opcionalmente, helpers finos de persistência (`create<Entidade>`) em arquivos dedicados (`<entidade>.factory.ts`), atualizando defaults em um único ponto quando o schema evoluir.
- **Antipadrão (NEVER):** Criar "God Objects" que gerenciam dezenas de entidades diferentes na mesma classe, embutir fluxos multi-etapas dentro de uma factory ou reimplementar invariantes complexas de domínio que já existem na aplicação.
- **Por quê:** Evita a manutenção de um "backend paralelo" dentro da seed e blinda os módulos contra quebras em cascata quando o schema muda.
- **Verificação:** Revisão garantindo 1 arquivo por entidade/agregado e ausência de orquestração de múltiplos fluxos de negócio em `prisma/seed/factories/`.

---

## [DIR-SEED-003] Isolamento de dados estáticos em `presets/`

- **Escopo:** `prisma/seed/presets/**`, `prisma/seed/factories/**`
- **Invariante:** Catálogos, listas padrão, templates e fixtures reutilizáveis (ex: papéis do sistema, árvores padrão de categorias, status iniciais) residem exclusivamente em `prisma/seed/presets/` como dados declarativos puros.
- **Gatilho (WHEN):** Ao definir massas de dados padrão que serão reutilizadas por um ou mais módulos de seed.
- **Ação obrigatória (THEN):** Exportar constantes tipadas (arrays/objetos imutáveis) em `prisma/seed/presets/<dominio>.preset.ts` e consumi-las nos módulos em `modules/`.
- **Antipadrão (NEVER):** Hardcodear listas de dados de negócio dentro de métodos de `factories/` (ex: `addDefaultCategoryTree()`) ou duplicar a mesma lista estática em múltiplos módulos.
- **Por quê:** Desacopla a infraestrutura de criação (como criar) dos dados de negócio (o que criar), facilitando leitura e manutenção.
- **Verificação:** Revisão de `prisma/seed/factories/**` garantindo ausência de arrays/árvores de dados de domínio hardcoded.

---

## [DIR-SEED-004] Granularidade de módulos e execução por perfil

- **Escopo:** `prisma/seed/modules/**`, `prisma/seed/registry.ts`
- **Invariante:** Cada arquivo em `modules/` implementa exatamente um domínio estrutural ou um cenário de negócio coeso, declara explicitamente os `profiles` (`base`, `dev`, `demo`, `test`) em que atua e é registrado em `registry.ts`.
- **Gatilho (WHEN):** Ao adicionar dados para uma nova feature, caso de borda de UI ou cenário de teste.
- **Ação obrigatória (THEN):** Criar um novo módulo dedicado em `prisma/seed/modules/` com `name` único em kebab-case, definir `profiles` adequados e registrá-lo em `registry.ts`.
- **Antipadrão (NEVER):** Concentrar todos os casos de borda do sistema em um único módulo gigante (ex: um único usuário/cenário com todas as features misturadas) ou incluir dados fictícios de teste no perfil `base`.
- **Por quê:** Permite executar apenas o cenário relevante via `--only` ou `--profile`, acelerando o ciclo de desenvolvimento e depuração.
- **Verificação:** Revisão de `registry.ts` e `modules/**` garantindo nomes únicos, separação clara entre `base` (estrutural) e `dev`/`demo` (cenários) e módulos coesos.

---

## [DIR-SEED-005] Compartilhamento de estado via `SeedContext` e `dependsOn`

- **Escopo:** `prisma/seed/modules/**`, `prisma/seed/registry.ts`, `prisma/seed/index.ts`
- **Invariante:** Módulos compartilham referências (IDs, registros criados) exclusivamente através do `SeedContext` (`ctx.set` / `ctx.get`) e declaram dependências entre si via `dependsOn`, resolvidas por ordenação topológica no `registry.ts`.
- **Gatilho (WHEN):** Quando um módulo de seed precisa de registros criados por outro módulo.
- **Ação obrigatória (THEN):** Declarar o nome do módulo produtor em `dependsOn`, gravar a referência com `ctx.set(chave, valor)` no produtor e lê-la com `ctx.get(chave)` no consumidor.
- **Antipadrão (NEVER):** Passar retornos de um módulo como parâmetro para outro no `index.ts`, acoplar tipos `ReturnType<typeof seedX>` entre arquivos de `modules/`, ou depender de ordem implícita sem declarar `dependsOn`.
- **Por quê:** Elimina acoplamento em cascata no `index.ts` e garante que `--only=<modulo>` consiga resolver ou validar suas dependências automaticamente.
- **Verificação:** Grep garantindo zero imports cruzados entre arquivos dentro de `prisma/seed/modules/` e ausência de encadeamento de retornos no `index.ts`.

---

## [DIR-SEED-006] Idempotência no perfil `base` e reset explícito com trava de produção

- **Escopo:** `prisma/seed/modules/**`, `prisma/seed/utils/reset.ts`, `prisma/seed/index.ts`
- **Invariante:** Todo módulo elegível ao perfil `base` deve ser idempotente (usando `upsert` por chave natural); a limpeza destrutiva do banco (`resetDatabase`) só ocorre mediante flag explícita `--reset` e é bloqueada em ambiente de produção.
- **Gatilho (WHEN):** Ao escrever módulos de dados estruturais (`base`) ou configurar a rotina de execução/limpeza da CLI.
- **Ação obrigatória (THEN):** Usar `upsert` baseado em chaves naturais/determinísticas (`slug`, `code`, `email`) nos módulos `base`, exigir `--reset` para truncar tabelas e abortar imediatamente se `process.env.NODE_ENV === 'production'`.
- **Antipadrão (NEVER):** Executar `resetDatabase(prisma)` incondicionalmente no `index.ts` sem flag, ou usar `create` puro em módulos `base` que quebram ao rodar o seed duas vezes seguidas.
- **Por quê:** Permite rodar o seed `base` com segurança em pipelines de CI/CD e staging sem risco de duplicação ou perda acidental de dados.
- **Verificação:** Executar o perfil `base` duas vezes consecutivas sem `--reset` (deve concluir sem erro) e verificar a trava `NODE_ENV === 'production'` em `utils/reset.ts`.

---

## [DIR-SEED-007] Verificações de seed sem falhas silenciosas

- **Escopo:** `prisma/seed/checks/**`
- **Invariante:** Scripts de verificação de integridade pós-seed devem falhar explicitamente quando um registro esperado não for encontrado ou divergir do esperado, nunca pulando asserções em silêncio.
- **Gatilho (WHEN):** Ao criar ou manter scripts de validação/checagem de dados semeados.
- **Ação obrigatória (THEN):** Lançar erro ou marcar `process.exitCode = 1` sempre que uma consulta de cenário retornar `null`/vazio, preferindo chaves determinísticas (slugs, códigos ou constantes compartilhadas) a strings soltas.
- **Antipadrão (NEVER):** Envolver asserções em `if (registroEncontrado) { ... }` sem ramo `else` que acuse falha, gerando falsos positivos de "100% consistente" quando a descrição muda.
- **Por quê:** Garante que divergências entre a seed e as regras de negócio/views do banco sejam detectadas imediatamente.
- **Verificação:** Revisão de `prisma/seed/checks/**` garantindo que toda busca de registro esperado possui guarda explícita de falha em caso de ausência.

---

## [DIR-SEED-008] Datas dos cenários relativas ao dia da carga

- **Escopo:** `prisma/seed/modules/**`, `prisma/seed/presets/**`
- **Invariante:** Toda data dos cenários de tela (perfis `dev` e `demo`) parte do dia em que o seed roda, por `ctx.timeline`. Só as fixtures dos specs (`*-fixtures`, `DIR-TEST-003`) têm datas fixas, porque o spec informa o "hoje" dele.
- **Gatilho (WHEN):** Ao criar ou alterar um lançamento, contrato, fatura ou parcela num módulo de seed.
- **Ação obrigatória (THEN):** Usar `day`, `inMonth`, `inYear` ou `cardCycle` conforme o que o caso precisa (distância de hoje, dia do mês, virada do ano ou fatura); limitar pagamento a hoje com `upToToday`; declarar a situação esperada no preset e conferi-la em `checks/`.
- **Antipadrão (NEVER):** Escrever data literal em cenário de tela, citar mês ou ano em nome e descrição, ou chamar `new Date()` para calcular vencimento.
- **Por quê:** Com data fixa, a "fatura aberta" e a "conta a vencer" envelhecem e o cenário deixa de mostrar o que promete.
- **Verificação:** `npm run check:seed` no dia da carga e `prisma/seed/utils/timeline.spec.ts`, que percorre todos os dias de dois anos.
