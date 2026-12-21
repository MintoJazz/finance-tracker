import { describe, expect, it } from "vitest";
import {
    clearClassificationPatch,
    clearSubcategoryPatch,
    createCategoryPatch,
    createSubcategoryPatch,
    selectCategoryPatch,
    selectSubcategoryPatch,
} from "./classification-patch";

const options = { categories: [{ id: 1, name: "Casa", color: "#111111", icon: null }], subcategories: [] };
const draft = { name: "Luz", color: "#222222", icon: "Tag" };

describe("patches de classificação", () => {
    it("trocar de categoria descarta a subcategoria; repetir a mesma preserva", () => {
        expect(selectCategoryPatch(2, { categoryId: 1, subcategoryId: 9 })).toMatchObject({ categoryId: 2, subcategoryId: null });
        expect(selectCategoryPatch(1, { categoryId: 1, subcategoryId: 9 })).toMatchObject({ categoryId: 1, subcategoryId: 9 });
    });

    it("categoria nova obriga subcategoria nova com a mesma cor", () => {
        const patch = createCategoryPatch("Moradia");
        expect(patch.categoryId).toBeNull();
        expect(patch.newSubcategory).toMatchObject({ name: "", color: patch.newCategory?.color });
    });

    it("subcategoria existente seleciona o pai", () => {
        const sub = { id: 9, parentId: 1, parentName: "Casa", name: "Luz", icon: null, color: null };
        expect(selectSubcategoryPatch(sub)).toEqual({ categoryId: 1, newCategory: null, subcategoryId: 9, newSubcategory: null });
    });

    it("subcategoria nova herda a cor da categoria escolhida", () => {
        expect(createSubcategoryPatch("Luz", { categoryId: 1 }, options)).toMatchObject({ subcategoryId: null, newSubcategory: { name: "Luz", color: "#111111" } });
    });

    it("limpar com categoria nova mantém o rascunho sem nome", () => {
        expect(clearSubcategoryPatch({ newCategory: draft })).toMatchObject({ newSubcategory: { name: "", color: "#222222" } });
        expect(clearSubcategoryPatch({})).toEqual({ subcategoryId: null, newSubcategory: null });
        expect(clearClassificationPatch()).toEqual({ categoryId: null, newCategory: null, subcategoryId: null, newSubcategory: null });
    });
});
