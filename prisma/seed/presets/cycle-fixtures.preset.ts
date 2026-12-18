/** Fixtures dos specs de integração das consultas de ciclo (DIR-TEST-003). Datas fixas: os specs passam o "hoje". */

export const CYCLE_FIXTURE_USERS = {
  owner: {
    name: "Fixture Ciclos",
    email: "fixture-ciclos@teste.com",
    defaultContextName: "Fixtures de ciclos",
  },
  other: {
    name: "Fixture Ciclos Outro Contexto",
    email: "fixture-ciclos-outro@teste.com",
    defaultContextName: "Fixtures de ciclos de outro contexto",
  },
} as const;

export const CYCLE_FIXTURES = {
  category: { root: "Fixture categoria de ciclos", leaf: "Fixture subcategoria de ciclos" },
  wallet: "Fixture carteira de ciclos",
  /** Mensal, vence dia 10; a partir de 2026-04-01 vence dia 20. Fevereiro pago, março estornado. */
  monthly: { name: "Fixture mensal", amount: 10000 },
  once: { name: "Fixture pontual", amount: 5000, date: "2026-03-15" },
  weekly: { name: "Fixture semanal", amount: 700 },
  ended: { name: "Fixture encerrado", amount: 900 },
  /** Fecha dia 20, vence dia 28. Recebe a dívida transferida do contrato pontual. */
  card: { name: "Fixture cartão", limit: 100000, expense: 3000 },
  /** Fecha dia 20, vence dia 28. Compras, pagamento e um estorno, para a conferência entre ciclos e razão. */
  ledgerCard: {
    name: "Fixture cartão do razão",
    limit: 100000,
    purchases: [
      { amount: 3000, date: "2026-03-05" },
      { amount: 2000, date: "2026-04-05" },
    ],
    payment: { amount: 1000, date: "2026-03-28" },
    /** Estorno no ciclo seguinte ao da compra: um filtro esquecido muda a soma. */
    reversed: { amount: 700, date: "2026-03-08", reversalDate: "2026-04-02" },
  },
  empty: { name: "Fixture sem lançamento", amount: 1200 },
  otherContext: { name: "Fixture contrato de outro contexto", amount: 4200 },
} as const;
