import { describe, expect, it } from "vitest";
import { toCategoryOptions, toSubcategoryOptions } from "./category-picker-options";

const house = { id: 1, name: "Casa", icon: "House", color: "#111111" };
const options = {
    categories: [house, { id: 2, name: "Vazia", icon: null, color: null }],
    subcategories: [
        { id: 9, parentId: 1, parentName: "Casa", name: "Luz", icon: null, color: null },
        { id: 8, parentId: 1, parentName: "Casa", name: "Água", icon: "Droplet", color: "#222222" },
    ],
};

describe("opções do seletor de categoria", () => {
    it("a categoria mostra as subcategorias dela e leva a outra lista", () => {
        expect(toCategoryOptions(options)).toMatchObject([
            { id: 1, label: "Casa", detail: "Luz, Água", opensMore: true },
            { id: 2, label: "Vazia", detail: "", opensMore: true },
        ]);
    });

    it("a subcategoria herda a aparência que não tem", () => {
        expect(toSubcategoryOptions(options, house)).toEqual([
            { id: 9, label: "Luz", icon: "House", color: "#111111" },
            { id: 8, label: "Água", icon: "Droplet", color: "#222222" },
        ]);
    });
});
