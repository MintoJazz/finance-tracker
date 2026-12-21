/** Dados das fixtures dos specs de integração de categorias (perfil `test`). */

export const CATEGORY_FIXTURE_USERS = {
  owner: {
    name: "Fixture Categorias",
    email: "fixture-categorias@teste.com",
    defaultContextName: "Fixtures de categorias",
  },
  other: {
    name: "Fixture Categorias Alheias",
    email: "fixture-categorias-outro@teste.com",
    defaultContextName: "Fixtures de categorias de outro contexto",
  },
} as const;

/** Raízes e subcategorias. Os nomes começam por letra para fixar a ordem que os specs conferem. */
export const CATEGORY_FIXTURES = {
  root: { name: "Fixture A raiz", appearance: { icon: "house", color: "#3B82F6" } },
  inherits: { name: "Fixture A1 herda a aparência" },
  own: { name: "Fixture A2 aparência própria", appearance: { icon: "zap", color: "#F59E0B" } },
  archivedSub: { name: "Fixture A3 arquivada" },
  plainRoot: { name: "Fixture B raiz sem aparência" },
  plainSub: { name: "Fixture B1 sem aparência" },
  archivedRoot: { name: "Fixture C raiz arquivada" },
  /** Ativa sob raiz arquivada: dado inconsistente que as opções não podem oferecer. */
  orphanSub: { name: "Fixture C1 sob raiz arquivada" },
  otherRoot: { name: "Fixture de outro contexto" },
  otherSub: { name: "Fixture de outro contexto, subcategoria" },
} as const;
