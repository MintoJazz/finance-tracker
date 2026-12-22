/** Dados das fixtures de espaços (perfil `test` e `dev`), usadas pelos specs de integração de `space`. */

const email = (slug: string) => `fixture-espaco-${slug}@teste.com`;

/** Um membro por papel e situação, todos no espaço `SPACE_FIXTURE_NAMES.shared`. */
export const SPACE_FIXTURE_USERS = {
  owner: { name: "Fixture Espaço Dono", email: email("dono"), defaultContextName: "Fixture espaço do dono" },
  admin: { name: "Fixture Espaço Admin", email: email("admin"), defaultContextName: "Fixture espaço do admin" },
  member: { name: "Fixture Espaço Membro", email: email("membro"), defaultContextName: "Fixture espaço do membro" },
  dependent: { name: "Fixture Espaço Dependente", email: email("dependente"), defaultContextName: "Fixture espaço do dependente" },
  pending: { name: "Fixture Espaço Convidado", email: email("convidado"), defaultContextName: "Fixture espaço do convidado" },
  removed: { name: "Fixture Espaço Removido", email: email("removido"), defaultContextName: "Fixture espaço do removido" },
  outsider: { name: "Fixture Espaço Sem Vínculo", email: email("sem-vinculo"), defaultContextName: "Fixture espaço sem vínculo" },
  /** Dono do próprio espaço, ADMIN no `adminOf`, MEMBER no `memberOf` e removido do `removedFrom`. */
  multi: { name: "Fixture Espaço Multi", email: email("multi"), defaultContextName: "Fixture espaço do multi" },
  /** Dono de dois espaços: o mais antigo é o padrão do login. */
  twoOwners: { name: "Fixture Espaço Dois Donos", email: email("dois-donos"), defaultContextName: "Fixture espaço mais antigo" },
} as const;

export const SPACE_FIXTURE_NAMES = {
  shared: SPACE_FIXTURE_USERS.owner.defaultContextName,
  adminOf: "Fixture espaço onde multi é admin",
  memberOf: "Fixture espaço onde multi é membro",
  removedFrom: "Fixture espaço de onde multi saiu",
  twoOwnersSecond: "Fixture espaço mais novo",
} as const;
