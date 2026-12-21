/**
 * Fixtures dos specs de integração do contrato (perfil `test`) e casos de borda das telas de ajuste
 * de recorrência (perfil `dev`). Datas fixas; o que é futuro fica em 2099.
 */

export const AGREEMENT_FIXTURE_USERS = {
  owner: {
    name: "Fixture Contratos",
    email: "fixture-contratos@teste.com",
    defaultContextName: "Fixtures de contratos",
  },
  other: {
    name: "Fixture Contratos Outro Contexto",
    email: "fixture-contratos-outro@teste.com",
    defaultContextName: "Fixtures de contratos de outro contexto",
  },
} as const;

export const AGREEMENT_FIXTURES = {
  category: { root: "Fixture categoria de contratos", leaf: "Fixture subcategoria de contratos" },
  /** Duas regras e um reajuste vigentes, mais uma regra e um reajuste agendados. */
  scheduled: {
    name: "Fixture contrato agendado",
    startsAt: "2026-01-01",
    amounts: [
      { amount: 100000, effectiveAt: "2026-01-01" },
      { amount: 20000, effectiveAt: "2026-03-01" },
      { amount: 30000, effectiveAt: "2099-01-10" },
    ],
    currentAmount: 120000,
    rules: [
      { effectiveFrom: "2026-01-01", dueDay: 10 },
      { effectiveFrom: "2026-03-01", dueDay: 15 },
      { effectiveFrom: "2099-01-01", dueDay: 20 },
    ],
  },
  archived: { name: "Fixture contrato arquivado", startsAt: "2026-01-01", amount: 5000, dueDay: 5 },
  otherContext: { name: "Fixture contrato de outro contexto", startsAt: "2026-01-01", amount: 4200, dueDay: 8 },
} as const;

export const AGREEMENT_EDGE_CASE_USER = {
  name: "Rita Recorrências",
  email: "contratos@teste.com",
  defaultContextName: "Casos de borda de recorrências",
} as const;

/** Estado vazio das telas de recorrência. */
export const RECURRENCE_EMPTY_USER = {
  name: "Vera Vazia",
  email: "sem-recorrencias@teste.com",
  defaultContextName: "Sem recorrências",
} as const;

export const AGREEMENT_EDGE_CASES = {
  category: { root: "Despesas", leaf: "Serviços" },
  weekly: { name: "Diarista semanal", amount: 18000, startsAt: "2026-01-02", weekday: 5 },
  archived: { name: "Assinatura arquivada", amount: 3990, startsAt: "2026-01-10", dueDay: 10 },
  /** Ciclos vencidos: um sem pagamento, um pago e um pago em parte. */
  cycles: { name: "Condomínio com pendências", amount: 30000, partial: 10000, startsAt: "2026-01-01", dueDay: 10 },
  ended: { name: "Curso encerrado", amount: 25000, startsAt: "2026-01-01", endsAt: "2026-03-31", dueDay: 15 },
  /** Quantidade de assinaturas extras: o bastante para paginar. */
  filler: { prefix: "Assinatura", count: 12, amount: 1990, startsAt: "2026-01-01" },
  /** Valor e prazo já agendados: o ajuste antes dessas datas precisa ser recusado. */
  scheduled: {
    name: "Seguro com reajuste agendado",
    amounts: [
      { amount: 25000, effectiveAt: "2026-01-05" },
      { amount: 2500, effectiveAt: "2099-01-05" },
    ],
    rules: [
      { effectiveFrom: "2026-01-05", dueDay: 5 },
      { effectiveFrom: "2099-01-01", dueDay: 25 },
    ],
  },
} as const;
