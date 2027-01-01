import { describe, expect, it } from "vitest";
import { groupSubcategories } from "./category-option-groups";

describe("groupSubcategories", () => {
    it("agrupa pela categoria, herda a aparência dela e pula a vazia", () => {
        const groups = groupSubcategories({
            categories: [
                { id: 1, name: "Casa", icon: "House", color: "#111111" },
                { id: 2, name: "Vazia", icon: null, color: null },
            ],
            subcategories: [
                { id: 9, parentId: 1, parentName: "Casa", name: "Luz", icon: null, color: null },
                { id: 8, parentId: 1, parentName: "Casa", name: "Água", icon: "Droplet", color: "#222222" },
            ],
        });
        expect(groups.map(({ label }) => label)).toEqual(["Casa"]);
        expect(groups[0].items).toMatchObject([
            { id: 9, label: "Luz", icon: "House", color: "#111111" },
            { id: 8, label: "Água", icon: "Droplet", color: "#222222" },
        ]);
    });
});
