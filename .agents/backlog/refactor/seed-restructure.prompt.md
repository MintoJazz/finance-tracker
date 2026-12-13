# Prompt: reestruturar o seed (prisma/seed) no padrão DIR-SEED

> Item 6 da fase 0. Copie o conteúdo abaixo para o agente de código. Independe da refatoração de arquitetura: o seed só usa o cliente Prisma, os enums gerados e o helper de data civil.

## Contexto
O seed atual funciona, mas viola as regras de `.agents/rules/database/seeding.md` (DIR-SEED-001 a 007). Leia esse arquivo inteiro antes de começar: ele é a especificação. O objetivo é reorganizar o seed para ficar modular, executável por perfil e por módulo, **sem mudar os dados que ele produz**.

Estado atual:
- `prisma/seed/index.ts`: reseta o banco incondicionalmente e encadeia retornos entre cenários (`anaData.party.id`, `othersData.bruno.party.id`).
- `prisma/seed/core/system.factory.ts`, `context.factory.ts` (22 KB, ~20 métodos de entidades diferentes), `claim.factory.ts`, `helpers.ts`.
- `prisma/seed/scenarios/ana.scenario.ts` (1.117 linhas, 7 seções), `others.scenario.ts`, `shared-spaces.scenario.ts`, `claims.scenario.ts`.
- `prisma/seed/checks/entry-category.check.ts`: busca por texto de descrição e usa `if (encontrado) { ... }` sem `else`.
- `prisma7.config.ts` define `migrations.seed: "tsx prisma/seed/index.ts"`. O `prisma migrate reset` roda o seed **sem argumentos** depois de limpar o banco.
- `npm run check:db` (`prisma/invariants/check.ts`) valida as invariantes do ledger.

## Restrições
- O seed é independente da aplicação: importe só o cliente Prisma (`@/lib/prisma`, ou `@/lib/server/prisma` se a divisão do `lib/` da fase 0 já tiver acontecido), `@/lib/civil-date`, `bcryptjs` e `generated/prisma/enums`. **Não importe nada de `modules/`, `domain/` ou `features/`**, nem código com `server-only`.
- Paridade de dados é obrigatória: o banco gerado depois da refatoração deve ser equivalente ao de antes (mesmas contagens por tabela, mesmos agregados). IDs podem mudar; o resto não.
- Não mude regras de negócio, valores, datas nem textos dos cenários. Corrigir dados é fora do escopo.
- Não altere schema, migrations nem `prisma/invariants/`.

## Estrutura alvo
```
prisma/seed/
├── index.ts          só CLI: parse de --profile, --only, --reset; controle de reset; loop de execução
├── registry.ts       lista de módulos + ordenação topológica por dependsOn (erro claro em ciclo ou dependência inexistente)
├── types.ts          SeedProfile, SeedModule, SeedContext
├── utils/            hash de senha, resetDatabase (com trava de produção), helpers comuns
├── factories/        um arquivo por entidade ou agregado
├── presets/          dados declarativos puros
├── modules/          um cenário coeso por arquivo
└── checks/
```

## Contratos (types.ts)
- `SeedProfile = "base" | "dev" | "demo" | "test"`.
- `SeedModule = { name: string (kebab-case, único); profiles: SeedProfile[]; dependsOn?: string[]; run(ctx: SeedContext): Promise<void> }`.
- `SeedContext`: `prisma`, `set(key, value)`, `get<T>(key)` (lança erro claro se a chave não existir), e o hash de senha padrão já calculado.
- Chaves do contexto com nomes estáveis e tipados, por exemplo `"ana.user"`, `"ana.wallets"`, `"ana.categories"`, `"users.bruno"`. Centralize nomes e tipos das chaves num arquivo (ex.: `modules/keys.ts`) em vez de strings soltas.

## CLI (index.ts)
- Sem argumentos: `--profile=dev`, sem reset. Isso precisa funcionar depois do `prisma migrate reset`.
- `--only=<modulo>[,<modulo>]`: executa os módulos pedidos e, antes deles, suas dependências.
- `--reset`: executa `resetDatabase` antes. Aborta imediatamente se `NODE_ENV === "production"`; a trava fica dentro de `utils/reset.ts`.
- Trava extra: se o perfil incluir módulos não-`base` e o banco já tiver dados (ex.: `party` com registros), abortar com mensagem pedindo `--reset`, em vez de duplicar dados.
- `index.ts` não importa modelos de negócio nem chama `prisma.<model>.create/upsert`.

## Factories (DIR-SEED-002)
Quebre `system.factory.ts`, `context.factory.ts` e `claim.factory.ts` em arquivos por entidade ou agregado, com defaults válidos e overrides parciais. Sugestão (ajuste se o código mostrar agrupamento melhor):
- `user.factory.ts` (party + auth + contexto padrão), `dependent.factory.ts`
- `context.factory.ts` (contexto financeiro + membros), `friendship.factory.ts`
- `wallet.factory.ts` (balance WALLET/RESERVE + saldo inicial)
- `category.factory.ts` (categoria e árvore, recebendo a árvore por parâmetro)
- `agreement.factory.ts` (contrato + amountEntries + regras de ciclo + accrual/settlement/delta)
- `credit-card.factory.ts` (cartão + regras de ciclo + limites + despesas iniciais)
- `entry.factory.ts`: **caminho único de escrita do ledger** no seed (lançamento direto, split, transferência, estorno). Nenhum outro arquivo do seed cria `entry`/`movement` diretamente; os outros factories chamam este.
- `claim.factory.ts`

Prefira funções (`createWallet(ctx, scope, input)`) ou classes finas por entidade; o que importa é 1 arquivo por entidade e nenhuma orquestração de cenário dentro de factory. Datas civis (`birthDate`, datas de vigência) usam `@/lib/civil-date`, não `new Date("YYYY-MM-DD")`, desde que o valor gravado continue idêntico (confira na paridade).

## Presets (DIR-SEED-003)
- `presets/categories.preset.ts`: a árvore de `addDefaultCategoryTree()` e a árvore da Ana (hoje inline no cenário).
- `presets/users.preset.ts`: dados de Ana, Bruno, Carla, Diego e Eduarda (nome, email, nascimento, telefone, nome do contexto padrão).
- `presets/scenario-keys.ts`: constantes das descrições usadas pelos checks.
- Nenhum array de dados de domínio dentro de `factories/`.

## Módulos (DIR-SEED-004/005)
Todos com perfil `dev` (e `demo`, se fizer sentido). Hoje não há dado estrutural global: `base` fica vazio, e isso é esperado. Preserve a ordem de execução atual: a ordenação topológica tem que resultar na mesma sequência de escrita de hoje (Ana 1→7, outros, espaços compartilhados, claims), para a paridade.
- `ana-user`
- `ana-wallets` (seção 1) → dependsOn `ana-user`
- `ana-categories` (seção 2) → `ana-user`
- `ana-agreements` (seção 3) → `ana-wallets`, `ana-categories`
- `ana-transactions` (seções 4 e 5) → `ana-agreements`
- `ana-credit-cards` (seção 6) → `ana-categories`, `ana-wallets`
- `ana-installments` (seção 7) → `ana-credit-cards`, `ana-agreements`
- `other-users` (Bruno, Carla, Diego, Eduarda; pode virar um módulo por usuário se ficar mais claro)
- `shared-spaces` → `ana-user`, `other-users`
- `claims` → `ana-transactions`, `other-users`, `shared-spaces`

Se a dependência real entre seções for diferente desta lista, siga o código e explique no resumo final. Módulos não importam uns aos outros; tudo passa pelo `SeedContext`.

## Checks (DIR-SEED-007)
Reescreva `checks/entry-category.check.ts`:
- Buscas por constantes de `presets/scenario-keys.ts`, as mesmas usadas pelos módulos ao criar os lançamentos.
- Todo registro esperado que não for encontrado marca falha explícita (`process.exitCode = 1` com mensagem), nunca é pulado.
- Mantenha as mesmas verificações e o mesmo relatório.

## Scripts
No `package.json`: `db:seed` (perfil dev), `db:seed:reset` (`--reset --profile=dev`) e `check:seed` (roda os checks). Não mude o `seed` do `prisma7.config.ts`.

## Execução, em commits separados
0. **Snapshot de paridade.** Antes de mudar qualquer coisa, crie um script temporário (fora de `prisma/seed/`, não commitado) que, num banco recém-semeado com o seed atual, salve em JSON: contagem de linhas por tabela; soma de valores de movimentos por tipo de balance; quantidade de entries por `type`; lista ordenada de nomes de balances por contexto; emails de auth. Rode o seed atual e salve o snapshot. Rode também `npm run check:db` e o check atual, e anote o resultado.
1. `types.ts`, `registry.ts`, `utils/` e o `index.ts` novo, com os cenários atuais embrulhados como módulos grandes (um por arquivo de cenário). Paridade deve bater.
2. Extrair `presets/`.
3. Quebrar os factories, começando pelo `entry.factory.ts` como caminho único do ledger.
4. Dividir `ana.scenario.ts` e os demais nos módulos acima, trocando o encadeamento de retornos pelo `SeedContext`.
5. Reescrever o check e adicionar os scripts.

Ao fim de **cada** passo: `npm run db:seed:reset`, comparar com o snapshot do passo 0, `npm run check:db`, `npm run check:seed`, `npm run typecheck`, `npm run lint`. Não avance com diferença no snapshot.

## Critério de pronto
- Snapshot idêntico ao do passo 0.
- `check:db` e `check:seed` passando, no mínimo com o mesmo resultado de antes.
- `npm run db:seed -- --only=claims` funciona sozinho a partir de banco vazio (com `--reset`), executando as dependências.
- Rodar o seed duas vezes sem `--reset` aborta com mensagem clara, sem duplicar dados.
- `--reset` com `NODE_ENV=production` aborta.
- Nenhum import de `modules/`, `domain/` ou `features/` dentro de `prisma/seed/`; nenhum `prisma.*.create/upsert` em `index.ts`; nenhum import entre arquivos de `prisma/seed/modules/`.
- Resumo final: o que mudou, a ordem topológica resultante e qualquer desvio da estrutura sugerida, com o motivo.
