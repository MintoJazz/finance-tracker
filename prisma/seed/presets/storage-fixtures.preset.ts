/** Dados das fixtures de anexos (perfil `test` e `dev`), usadas pelos specs de integração do storage. */

export const STORAGE_FIXTURE_USERS = {
  owner: {
    name: "Fixture Anexos",
    email: "fixture-anexos@teste.com",
    defaultContextName: "Fixtures de anexos",
  },
} as const;

/**
 * As chaves não existem no bucket: servem só aos specs do banco. `createdAt` é fixo para o spec
 * escolher o limiar da limpeza; o pendente "recente" fica no futuro para nunca ser considerado velho.
 */
export const STORAGE_FIXTURES = {
  stalePending: {
    key: "fixtures/anexos/pendente-antigo.png",
    mimeType: "image/png",
    size: 2048,
    createdAt: "2026-01-01T12:00:00Z",
  },
  recentPending: {
    key: "fixtures/anexos/pendente-recente.png",
    mimeType: "image/png",
    size: 4096,
    createdAt: "2099-01-01T12:00:00Z",
  },
  confirmedAvatar: {
    key: "fixtures/anexos/avatar-confirmado.jpg",
    mimeType: "image/jpeg",
    size: 8192,
    createdAt: "2026-01-02T12:00:00Z",
    confirmedAt: "2026-01-02T12:05:00Z",
  },
  confirmedInContext: {
    key: "fixtures/anexos/confirmado-no-espaco.png",
    mimeType: "image/png",
    size: 16384,
    createdAt: "2026-01-03T12:00:00Z",
    confirmedAt: "2026-01-03T12:05:00Z",
  },
} as const;
