import { describe, expect, it } from "vitest";
import { toSubcategoryOption } from "./subcategory-option";

const parent = { name: "Alimentação", appearance: { icon: "Utensils", color: "#EF4444" } };
const sub = { id: 50, parentId: 10, name: "Padaria", parent };

describe("toSubcategoryOption", () => {
  it("herda ícone e cor da categoria raiz quando não tem os próprios", () => {
    expect(toSubcategoryOption({ ...sub, appearance: null })).toEqual({
      id: 50,
      parentId: 10,
      parentName: "Alimentação",
      name: "Padaria",
      icon: "Utensils",
      color: "#EF4444",
    });
  });

  it("preserva os próprios", () => {
    const option = toSubcategoryOption({ ...sub, appearance: { icon: "Croissant", color: "#F59E0B" } });
    expect([option.icon, option.color]).toEqual(["Croissant", "#F59E0B"]);
  });
});
