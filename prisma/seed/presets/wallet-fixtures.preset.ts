/** Dados das fixtures de carteira (perfil `test`) e dos casos de borda das telas (perfil `dev`). */

export const WALLET_FIXTURE_USERS = {
  owner: {
    name: "Fixture Carteiras",
    email: "fixture-carteiras@teste.com",
    defaultContextName: "Fixtures de carteiras",
  },
  other: {
    name: "Fixture Outro Contexto",
    email: "fixture-outro-contexto@teste.com",
    defaultContextName: "Fixtures de outro contexto",
  },
} as const;

/** Os nomes começam por letra para fixar a ordem alfabética que os specs conferem. */
export const WALLET_FIXTURES = {
  withBalance: { name: "Fixture A com saldo", amount: 150000, date: "2026-03-10T12:00:00Z", day: "2026-03-10" },
  negative: { name: "Fixture B negativa", amount: -4500, date: "2026-04-15T12:00:00Z", day: "2026-04-15" },
  idle: { name: "Fixture C sem atividade" },
  reversed: { name: "Fixture D só estornada", transferred: 9900, date: "2026-05-20T12:00:00Z" },
  counterpart: { name: "Fixture E contrapartida" },
  archived: { name: "Fixture F arquivada", amount: 1000, date: "2026-02-01T12:00:00Z", day: "2026-02-01" },
  reserve: { name: "Fixture G reserva", amount: 77000, date: "2026-02-02T12:00:00Z" },
  otherContext: { name: "Fixture de outro contexto", amount: 4200, date: "2026-03-11T12:00:00Z" },
} as const;

export const WALLET_EDGE_CASE_USERS = {
  empty: {
    name: "Vera Vazia",
    email: "vazio@teste.com",
    defaultContextName: "Espaço sem carteiras",
  },
  edges: {
    name: "Beto Bordas",
    email: "bordas@teste.com",
    defaultContextName: "Casos de borda de carteiras",
  },
} as const;

export const WALLET_EDGE_CASES = {
  /** Suficientes para a segunda página no desktop e a rolagem infinita no celular. */
  regularCount: 10,
  longName: "Conta conjunta das despesas da casa de praia, 2026",
  overdraft: "Cheque especial",
  reversed: "Só com estorno",
  today: "Movimentada hoje",
} as const;
