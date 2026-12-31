/** Fixtures dos specs de integração de parcelamentos (DIR-TEST-003). Datas fixas; o que é futuro fica em 2099. */

export const INSTALLMENT_FIXTURE_USERS = {
  owner: {
    name: "Fixture Parcelamentos",
    email: "fixture-parcelamentos@teste.com",
    defaultContextName: "Fixtures de parcelamentos",
  },
  other: {
    name: "Fixture Parcelamentos Outro Contexto",
    email: "fixture-parcelamentos-outro@teste.com",
    defaultContextName: "Fixtures de parcelamentos de outro contexto",
  },
} as const;

export const INSTALLMENT_FIXTURES = {
  category: { root: "Fixture categoria de parcelamentos", leaf: "Fixture eletrônicos" },
  wallet: "Fixture carteira de parcelamentos",
  card: { name: "Fixture cartão de parcelamentos", closingDay: 3, dueDay: 10, startsAt: "2026-01-01" },
  newCard: { name: "Fixture cartão novo", closingDay: 5, dueDay: 12, startsAt: "2026-01-01" },
  /** Em fatura, tudo no futuro. */
  invoice: { name: "Fixture em fatura", amounts: [1000, 1000, 1000], firstDueDate: "2099-01-15" },
  /** Mês a mês, 1ª parcela paga adiantada: em andamento, parcialmente consolidado. */
  partial: { name: "Fixture paga em parte", amounts: [2000, 2000, 2000], firstDueDate: "2099-01-20" },
  /** Mês a mês, vencido e sem pagamento. */
  overdue: { name: "Fixture atrasado", amounts: [3000, 3000], firstDueDate: "2026-02-10" },
  /** Mês a mês, inteiro pago: totalmente consolidado. */
  paid: { name: "Fixture quitado", amounts: [400, 400, 401], firstDueDate: "2026-01-10" },
  /** Em fatura, com troca de cartão a partir da 2ª parcela. */
  cardChanged: { name: "Fixture cartão trocado", amounts: [500, 500], firstDueDate: "2099-03-15" },
  archived: { name: "Fixture arquivado", amounts: [600, 600], firstDueDate: "2099-04-10" },
  otherContext: { name: "Fixture parcelamento alheio", amounts: [700, 700], firstDueDate: "2099-01-10" },
} as const;
