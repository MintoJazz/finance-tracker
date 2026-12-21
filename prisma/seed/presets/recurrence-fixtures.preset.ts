/** Fixtures dos specs de integração das consultas de recorrência (DIR-TEST-003). Datas fixas; o que é futuro fica em 2099. */

export const RECURRENCE_FIXTURE_USERS = {
  owner: {
    name: "Fixture Recorrências",
    email: "fixture-recorrencias@teste.com",
    defaultContextName: "Fixtures de recorrências",
  },
  other: {
    name: "Fixture Recorrências Outro Contexto",
    email: "fixture-recorrencias-outro@teste.com",
    defaultContextName: "Fixtures de recorrências de outro contexto",
  },
} as const;

export const RECURRENCE_FIXTURES = {
  category: { root: "Fixture categoria de recorrências", leaf: "Fixture assinaturas" },
  /** Sem lançamento nenhum. */
  active: { name: "Fixture ativa", amount: 10000, dueDay: 10 },
  /** Provisão vencida sem pagamento. */
  overdue: { name: "Fixture atrasada", amount: 2000, date: "2026-02-10" },
  /** Provisão vencida e quitada. */
  paid: { name: "Fixture quitada", amount: 3000, date: "2026-02-10" },
  /** Provisão vencida e estornada. */
  reversed: { name: "Fixture estornada", amount: 4000, date: "2026-02-10" },
  /** A receber, com provisão vencida sem recebimento. */
  receivable: { name: "Fixture a receber atrasada", amount: 5000, date: "2026-02-10" },
  inactive: { name: "Fixture desativada", amount: 600 },
  future: { name: "Fixture futura", amount: 700, startsAt: "2099-01-01" },
  weekly: { name: "Fixture toda semana", amount: 800, weekday: 5 },
  yearly: { name: "Fixture todo ano", amount: 900, dueDay: 20, dueMonth: 1 },
  once: { name: "Fixture cobrança única", amount: 1100, date: "2026-03-15" },
  ended: { name: "Fixture terminada", amount: 1200, endsAt: "2026-03-31" },
  archived: { name: "Fixture arquivada", amount: 1300 },
  /** Atrasada, em outro contexto. */
  otherContext: { name: "Fixture recorrência alheia", amount: 4200, date: "2026-02-10" },
} as const;
