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
  empty: { name: "Fixture sem lançamento", amount: 1200 },
  otherContext: { name: "Fixture contrato de outro contexto", amount: 4200 },
} as const;
