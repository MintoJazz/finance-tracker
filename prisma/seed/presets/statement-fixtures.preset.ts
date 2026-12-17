/** Dados das fixtures de extrato (perfil `test`) e dos casos de borda das telas (perfil `dev`). */

export const STATEMENT_FIXTURE_USERS = {
  owner: {
    name: "Fixture Extratos",
    email: "fixture-extratos@teste.com",
    defaultContextName: "Fixtures de extrato",
  },
  debtor: {
    name: "Fixture Devedor",
    email: "fixture-devedor@teste.com",
    defaultContextName: "Fixtures do devedor",
  },
} as const;

export const STATEMENT_FIXTURES = {
  wallet: "Extrato A carteira",
  otherWallet: "Extrato B carteira",
  card: "Extrato C cartão",
  installment: "Extrato D parcelamento",
  category: { root: "Extrato categorias", first: "Extrato primeira", second: "Extrato segunda", archived: "Extrato arquivada" },
  /** Descrições e datas dos lançamentos; os specs procuram por elas. */
  entries: {
    adjustment: { description: "Extrato: ajuste", amount: 1000, date: "2026-03-01T12:00:00Z" },
    income: { description: "Extrato: receita", amount: 500000, date: "2026-03-02T12:00:00Z" },
    split: { description: "Extrato: despesa rateada", first: 8000, second: 2000, date: "2026-03-03T12:00:00Z" },
    transfer: { description: "Extrato: transferência", amount: 10000, date: "2026-03-04T12:00:00Z" },
    purchase: { description: "Extrato: compra no cartão", amount: 7000, date: "2026-03-05T12:00:00Z" },
    invoice: { description: "Extrato: pagamento de fatura", amount: 7000, date: "2026-03-06T12:00:00Z" },
    cession: { description: "Extrato: parcela na fatura", amount: 3000, date: "2026-03-07T12:00:00Z" },
    reversed: { description: "Extrato: transferência desfeita", amount: 9900, date: "2026-03-08T12:00:00Z" },
    reversal: { description: "Extrato: estorno da transferência", date: "2026-03-09T12:00:00Z" },
    archived: { description: "Extrato: despesa em categoria arquivada", amount: 1500, date: "2026-03-10T12:00:00Z" },
    claimOpening: { description: "Extrato: cobrança aberta", amount: 4000, date: "2026-03-11T12:00:00Z" },
    claimPayment: { description: "Extrato: cobrança paga pelo devedor", date: "2026-03-12T12:00:00Z" },
    claimReceipt: { description: "Extrato: cobrança recebida", date: "2026-03-13T12:00:00Z" },
  },
} as const;

export const STATEMENT_EDGE_CASE_USER = {
  name: "Lia Lançamentos",
  email: "extratos@teste.com",
  defaultContextName: "Casos de borda de extratos",
} as const;

export const STATEMENT_EDGE_CASES = {
  busyWallet: "Muitos lançamentos",
  /** Mais de duas páginas de 10, para a paginação e a rolagem infinita. */
  entryCount: 25,
  longDescription:
    "Reembolso parcial das despesas da viagem em família para a serra, com hospedagem, combustível e refeições",
  emptyCard: "Cartão sem lançamentos",
} as const;
