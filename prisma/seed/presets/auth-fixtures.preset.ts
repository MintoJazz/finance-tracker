/** Dados das fixtures de autenticação (perfil `test` e `dev`), usadas pelos specs de integração de `auth`. */

const email = (slug: string) => `fixture-auth-${slug}@teste.com`;
const user = (slug: string, label: string) => ({
  name: `Fixture Auth ${label}`,
  email: email(slug),
  defaultContextName: `Fixture auth espaço ${slug}`,
});

export const AUTH_FIXTURE_USERS = {
  /** Login feliz: credencial e espaço próprio ativo. Também tem CPF e telefone, para a checagem de cadastro duplicado. */
  login: user("login", "Login"),
  /** Dono de dois espaços: o mais antigo é o padrão do login. */
  twoOwners: user("dois-donos", "Dois Donos"),
  /** O vínculo de dono do próprio espaço foi removido, mas é membro ativo de outro. */
  onlyMember: user("so-membro", "Só Membro"),
  /** Todos os vínculos removidos: não pertence a nenhum espaço ativo. */
  noSpace: user("sem-espaco", "Sem Espaço"),
  avatarKey: user("avatar-chave", "Avatar Chave"),
  avatarUrl: user("avatar-url", "Avatar URL"),
  avatarPath: user("avatar-caminho", "Avatar Caminho"),
  avatarNone: user("avatar-nenhum", "Avatar Nenhum"),
  /** Dono dos anexos do `update-avatar`. */
  uploader: user("uploader", "Uploader"),
  /** Dono do anexo que o `uploader` não pode usar. */
  stranger: user("estranho", "Estranho"),
} as const;

export const AUTH_FIXTURE_NAMES = {
  twoOwnersSecond: "Fixture auth espaço mais novo",
  sharedWithOnlyMember: "Fixture auth espaço onde só-membro é membro",
} as const;

export const AUTH_FIXTURE_DOCUMENT = {
  /** CPF já usado pelo `login`. */
  taken: "52998224725",
  phone: "53990000000",
} as const;

export const AUTH_FIXTURE_AVATARS = {
  key: "fixtures/auth/avatar-chave.png",
  url: "https://example.com/fixtures/auth/avatar.png",
  path: "/fixtures/auth/avatar.png",
} as const;

export const AUTH_FIXTURE_DEPENDENT = { name: "Fixture Auth Dependente Sem Credencial" } as const;

export const AUTH_FIXTURE_ATTACHMENTS = {
  confirmed: {
    key: "fixtures/auth/avatar-confirmado.png",
    purpose: "AVATAR",
    mimeType: "image/png",
    size: 2048,
    createdAt: "2026-01-02T12:00:00Z",
    confirmedAt: "2026-01-02T12:05:00Z",
  },
  pending: {
    key: "fixtures/auth/avatar-pendente.png",
    purpose: "AVATAR",
    mimeType: "image/png",
    size: 2048,
    createdAt: "2026-01-03T12:00:00Z",
  },
  strangers: {
    key: "fixtures/auth/avatar-do-estranho.png",
    purpose: "AVATAR",
    mimeType: "image/png",
    size: 2048,
    createdAt: "2026-01-04T12:00:00Z",
    confirmedAt: "2026-01-04T12:05:00Z",
  },
} as const;
