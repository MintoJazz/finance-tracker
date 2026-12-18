# Migração: `agreements`

- **Status:** não iniciado
- **Ordem:** 5
- **Depende de:** `space` e `auth` (legados, até o fim)

## Destino previsto

- O mapa de arquivos é feito na etapa 1. O levantamento abaixo é o ponto de partida.

## Levantamento de lógica duplicada (18/12/2026)

O ajuste de valor e de prazos de recorrências e cartões **já está concentrado** aqui (as actions e factories deles usam `AgreementFactory`). O que sobra é escrita de contrato e resolução de vigência.

### Trazer para `domain/agreements`

| Lógica | Onde está repetida | Proposta |
| --- | --- | --- |
| Criar o contrato (`Agreement`, primeira `CycleRule` e valor inicial) | `domain/cards/infra/repositories/card-prisma.repository.ts`, `modules/recurrences/infra/mappers/recurrence-write.mapper.ts` (`buildAgreementCreate`), `modules/installments/infra/mappers/installment-write.mapper.ts` (`buildInstallmentAgreementCreate`) | Montagem única; cada tipo informa só o que muda |
| Gravar nova `CycleRule` | `agreement-adjustment-prisma.repository.ts` (`upsertCycleRule`) e `installment-prisma.repository.ts` (`adjustDeadlines`) | `installments` usa a gravação de `agreements` |
| Achar a regra vigente numa data | `resolveEffectiveRule` e um laço em `installment-prisma.repository.ts` (`adjustDeadlines`, para preservar `closingDay`) | Trocar o laço pela função, com teste antes |

Atenção no terceiro item: com todas as regras no futuro, o laço deixa `closingDay` nulo e a função devolve a regra mais antiga. Não foi verificado se o caso acontece.

### Fica fora de `agreements`

- **`installments`:** divisão do total em parcelas, reconciliação de valores, plano de troca do dia de vencimento e remoção das regras futuras.
- **`cycles` (a confirmar):** `RecurrenceScheduleCalculator.calculateNextDueDate` parece se sobrepor ao motor de ciclos; o comportamento dos dois não foi comparado.
- **SQL:** a regra vigente (`installment-prisma.repository.ts`) e a soma dos valores (`cycle-aggregation-prisma.fetcher.ts`) também existem em consultas, por desempenho. Protegem-se com teste de paridade, não com unificação.

### Encaixe na ordem

- Na etapa 1 deste módulo, mapear em `domain/agreements` o cálculo de vigência, a montagem do contrato e a gravação da regra.
- `cards` passa a usá-los nesta migração; `recurrences` e `installments`, quando cada um migrar.
- `domain/cards` não importa valores de outro domínio (`DIR-ARQ-018`): a ligação continua na factory, como já é feito com `types/agreement-ledger.types.ts`.

## Pipeline

- [ ] **1. Casos de seed.** Módulo de seed cobrindo os estados que as telas precisam mostrar (vazio, arquivado, casos de borda) e fixtures no perfil `test` para os specs de queries (`DIR-SEED-004`, `DIR-TEST-003`). Mapear aqui também o destino de cada arquivo.
- [ ] **2. Rede de segurança.** Specs de caracterização dos use cases de escrita e das queries na forma atual. As asserções sobrevivem à migração; só o `setup()` muda.
- [ ] **3. Domain.** `models/`, `core/` (só o que é puro), repositórios e queries com class fields e cliente injetável, `instances.ts`; remover interfaces 1:1 e mappers triviais (`DIR-CORE-*`, `DIR-INFRA-*`, `DIR-ARQ-019`).
- [ ] **4. Aplicação.** Use cases em `make*` com `runWithSpaceAccess` e, quando houver, `runInTransaction`; uma `factory.ts` por feature (`DIR-APP-*`); specs em Vitest (`DIR-TEST-*`).
- [ ] **5. Transporte.** Actions e Server Pages chamando só a factory da feature (`DIR-TRP-*`, `DIR-FE-002`, `DIR-FE-003`, `DIR-FE-009`).
- [ ] **6. UI.** Views, blocks, components, hooks e `commands/` no lugar novo; desktop/mobile com hook base + delta; modais de outras features por rota (`DIR-FE-025` a `031`).
- [ ] **7. Fechamento.** Apagar a pasta em `modules/`, remover as entradas do módulo das allowlists, transformar em erro as regras de fronteira para ele e marcar todos os itens de "Dívida legada" abaixo.
- [ ] **8. Validação.** `typecheck`, `lint`, `check:rules`, testes, `check:db`, `check:seed` e telas conferidas à mão em desktop e mobile com os dados do seed. Atualizar `tracker.md`.

## Modelagem a absorver: regra de baixa (`DEC-024`, `DIR-DB-050`, `DIR-DB-051`)

Direção decidida em 18/12/2026: tabela satélite de `Agreement`, destino `Balance`, modo `AUTO`/`MANUAL`, versão imutável por `effectiveFrom`. A regra é intenção; o razão é o fato. Os pontos abertos da `DEC-024` (a a f) precisam de decisão antes da etapa 3, e o ponto d decide se isto entra nesta migração ou vira tarefa própria logo depois.

- [ ] **Decidir os pontos a a f da `DEC-024`.**
- [ ] **Etapa 1 (seed).** Cenários: parcelamento em fatura; parcelamento com troca de cartão (parcelas consolidadas no cartão antigo); recorrência com cartão padrão; repasse `MANUAL` e repasse `AUTO`; regra trocada no meio (duas versões com `effectiveFrom` distintos).
- [ ] **Etapa 2 (rede de segurança).** Caracterizar o vínculo atual: criação com N `TRANSFER`, troca de cartão com estorno e novo `TRANSFER` só nas parcelas em aberto (`installment-prisma.repository.ts`, `changeCard`), tipo deduzido da presença de `TRANSFER` (`ChangeInstallmentCardUseCase`), `cardBalanceId` deduzido em `vw_installment_summary`, e a baixa de repasse. Restante e situação não podem mudar (`DIR-DB-045`, `DIR-DB-046`).
- [ ] **Etapa 3 (domain).** Schema e migração Prisma da tabela; modelo e repositório em `domain/agreements`, com a escrita utilizável dentro de uma transação aberta por outro (`bind*Repository(tx)`), porque `installments` e `operations` gravam a regra junto com lançamentos.
- [ ] **Migração de dados.** Uma regra por parcelamento em fatura existente, a partir dos `TRANSFER` vigentes, conforme o ponto c.
- [ ] **Checagens.** `check:db`: todo `TRANSFER` antecipado em aberto aponta para o destino vigente da regra (`DIR-DB-050`). Schema: unicidade de `agreementId` + `effectiveFrom`.
- [ ] **Coordenar com:** `installments` (cartão e tipo lidos da regra; troca de cartão atômica), `recurrences` (cartão padrão), `cycles` (só se o ponto a for "sim") e `operations` (`OPS-006`, congelado por `DEC-023`).
- [ ] **Fechamento.** Revisar `DIR-DB-021`, `-022`, `-027`, `-044` e `-046`; ativar as verificações de `DIR-DB-050` e `DIR-DB-051` em `.agents/rules/verification.md`.

## Dívida legada a fechar

Itens que estavam em `legacy-backend.md` e `legacy-frontend.md`. A migração deixa o módulo conforme, então cada item é fechado em alguma etapa da pipeline. Ao fechar, remova também a entrada correspondente de `scripts/check-rules/allowlist.json`, se houver.

### DIR-ARQ-002 — Separação de datas por natureza (instantes vs. datas civis)

- [ ] `startsAt`, `endsAt`, `effectiveAt`, `effectiveFrom` como `Date`

### DIR-ARQ-008 — Cobertura mínima de specs co-localizados (escopo enxuto)

- [ ] faltam specs co-localizados (use cases de escrita, serviços puros, mappers com lógica)
