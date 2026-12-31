/**
 * Fixtures dos specs de integração do cartão (perfil `test`) e casos de borda das telas (perfil `dev`).
 * As fixtures usam datas fixas; o que é futuro fica em 2099.
 */

export const CARD_FIXTURE_USERS = {
  owner: {
    name: "Fixture Cartões",
    email: "fixture-cartoes@teste.com",
    defaultContextName: "Fixtures de cartões",
  },
  other: {
    name: "Fixture Cartões Outro Contexto",
    email: "fixture-cartoes-outro@teste.com",
    defaultContextName: "Fixtures de cartões de outro contexto",
  },
} as const;

export const CARD_FIXTURES = {
  category: { root: "Fixture categoria de cartões", leaf: "Fixture subcategoria de cartões" },
  wallet: "Fixture carteira de cartões",
  startsAt: "2026-01-01",
  /** Aumento de limite e troca de prazos agendados para 2099. */
  scheduled: {
    name: "Fixture cartão A agendado",
    limit: 100000,
    closingDay: 20,
    dueDay: 28,
    futureDelta: 50000,
    futureDay: "2099-01-10",
    futureRule: { effectiveFrom: "2099-01-01", closingDay: 5, dueDay: 12 },
    purchase: { amount: 30000, date: "2026-03-05" },
  },
  /** Pagou mais do que comprou: usado zero, disponível igual ao limite. */
  credit: { name: "Fixture cartão B saldo a favor", limit: 100000, purchase: 2000, payment: 5000 },
  /** Usado maior que o limite: disponível zero. */
  overLimit: { name: "Fixture cartão C estourado", limit: 10000, purchase: 25000 },
  idle: { name: "Fixture cartão D sem atividade", limit: 50000 },
  reversedOnly: { name: "Fixture cartão E só estornada", limit: 50000, amount: 700, date: "2026-03-08" },
  archived: { name: "Fixture cartão F arquivado", limit: 80000, purchase: 1000 },
  otherContext: { name: "Fixture cartão de outro contexto", limit: 42000 },
} as const;

export const CARD_EDGE_CASE_USER = {
  name: "Caio Cartões",
  email: "cartoes@teste.com",
  defaultContextName: "Casos de borda de cartões",
} as const;

export const CARD_EDGE_CASES = {
  /** Fatura de hoje com mais de 10 lançamentos e uma fatura vencida, uma parcial e uma paga atrás. */
  invoices: "Faturas em todas as situações",
  openEntryCount: 14,
  empty: "Cartão sem fatura",
  archived: "Cartão antigo arquivado",
  /** Começa no mês anterior e termina no seguinte: primeiro e último ciclo à mão. */
  short: "Cartão de vigência curta",
  /** Compra em dezembro numa fatura que fecha em janeiro e vence em fevereiro. */
  yearTurn: "Cartão da virada do ano",
} as const;
