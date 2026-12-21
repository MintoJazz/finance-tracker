import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import { resolveCategorySelection } from "./resolve-category-selection";

const options = {
    categories: [{ id: 1 }],
    subcategories: [{ id: 5, parentId: 1 }],
} as unknown as CategoryOptions;

describe("resolveCategorySelection", () => {
    it("subcategoria atual seleciona a categoria pai e a filha", () => {
        assert.deepEqual(resolveCategorySelection(5, options), { categoryId: 1, subcategoryId: 5 });
    });
    it("categoria atual seleciona só a categoria", () => {
        assert.deepEqual(resolveCategorySelection(1, options), { categoryId: 1, subcategoryId: null });
    });
    it("sem classificação ou desconhecida, nada selecionado", () => {
        assert.deepEqual(resolveCategorySelection(null, options), { categoryId: null, subcategoryId: null });
        assert.deepEqual(resolveCategorySelection(99, options), { categoryId: null, subcategoryId: null });
    });
});
