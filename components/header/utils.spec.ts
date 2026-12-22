import { describe, expect, it } from "vitest";
import type { RouteMap } from "./types";
import { buildTrail, matchRoute } from "./utils";

const routes: RouteMap = {
  items: { pattern: "/items", label: "Itens" },
  itemsArchived: { pattern: "/items/archived", label: "Itens arquivados", parent: "items" },
  itemProfile: { pattern: "/items/[id]", label: "", parent: "items" },
  itemEdit: { pattern: "/items/[id]/edit", label: "Editar", parent: "itemProfile" },
};

describe("matchRoute", () => {
  it("prefere a rota estática à dinâmica", () => {
    expect(matchRoute(routes, "/items/archived")?.key).toBe("itemsArchived");
  });

  it("extrai os parâmetros da rota dinâmica", () => {
    expect(matchRoute(routes, "/items/7")).toEqual({ key: "itemProfile", params: { id: "7" } });
  });

  it("devolve null sem rota correspondente", () => {
    expect(matchRoute(routes, "/outra")).toBeNull();
  });
});

describe("buildTrail", () => {
  it("monta o caminho pelos pais, com os parâmetros no href", () => {
    const trail = buildTrail(routes, "/items/7/edit", { itemProfile: "Mercado" });
    expect(trail.map((c) => [c.label, c.href])).toEqual([
      ["Itens", "/items"],
      ["Mercado", "/items/7"],
      ["Editar", "/items/7/edit"],
    ]);
  });

  it("deixa o rótulo vazio (esqueleto) até o nome chegar", () => {
    expect(buildTrail(routes, "/items/7", {}).at(-1)?.label).toBe("");
  });
});
