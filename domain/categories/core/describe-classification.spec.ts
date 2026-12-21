import { describe, expect, it } from "vitest";
import { describeClassification } from "./describe-classification";

const options = {
    categories: [{ id: 1, name: "Casa", color: null, icon: null }],
    subcategories: [{ id: 9, parentId: 1, parentName: "Casa", name: "Luz", icon: null, color: null }],
};

describe("describeClassification", () => {
    it("resolve os nomes das existentes", () => {
        expect(describeClassification({ categoryId: 1, subcategoryId: 9 }, options)).toEqual({
            category: "Casa",
            subcategory: "Luz",
            isNewCategory: false,
            isNewSubcategory: false,
        });
    });

    it("usa o nome do rascunho e marca como nova", () => {
        const draft = { name: "Moradia", color: "#111111", icon: "Tag" };
        expect(describeClassification({ newCategory: draft }, options)).toMatchObject({ category: "Moradia", subcategory: null, isNewCategory: true });
    });
});
