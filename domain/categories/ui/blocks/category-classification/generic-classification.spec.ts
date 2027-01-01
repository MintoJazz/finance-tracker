import { describe, expect, it } from "vitest";
import { classificationMobileSteps, newCategoryDesktopSteps } from "./generic-classification";
import { APPEARANCE_OPTION, isCreatingCategory } from "./optional-appearance";
import { optionalClassificationMobileSteps } from "./optional-classification";

const options = { categories: [], subcategories: [] };
const tokens = async () => ({ success: true as const, data: [] as string[] });
const novo = { name: "Casa", color: null, icon: null };
const active = (build: typeof classificationMobileSteps | typeof newCategoryDesktopSteps, data: object) => build(options, tokens).filter((step) => step.when?.(data) ?? true).map(({ id }) => id);
const both = { newCategory: novo, newSubcategory: novo };

describe("cor e ícone do que se cria", () => {
    it("com a opção desligada, só os nomes: no celular, o da subcategoria de uma categoria nova tem tela", () => {
        expect(active(classificationMobileSteps, both)).toEqual(["category", "newSubcategory.name"]);
        expect(active(classificationMobileSteps, { newSubcategory: novo })).toEqual(["category", "subcategory"]);
        expect(active(newCategoryDesktopSteps, both)).toEqual([]);
    });

    it("ligada, as telas de cor e ícone do que é novo", () => {
        const on = { ...both, hasAppearance: true };
        expect(active(classificationMobileSteps, on)).toEqual(["category", "newCategory", "newCategory.color", "newCategory.icon", "newSubcategory", "newSubcategory.color", "newSubcategory.icon"]);
        expect(active(newCategoryDesktopSteps, on)).toEqual(["newCategory", "newSubcategory"]);
        expect(active(classificationMobileSteps, { hasAppearance: true })).toEqual(["category", "subcategory"]);
    });

    it("sem a categoria pedida, nenhuma tela", () => {
        expect(active(optionalClassificationMobileSteps, { ...both, hasAppearance: true, hasCategory: false })).toEqual([]);
    });

    it("a opção aparece em todas as telas da categoria, só para quem está criando", () => {
        for (const { id } of classificationMobileSteps(options, tokens)) expect(APPEARANCE_OPTION.at).toContain(id);
        expect(isCreatingCategory({})).toBe(false);
        expect(isCreatingCategory({ newSubcategory: novo })).toBe(true);
        expect(isCreatingCategory({ ...both, hasCategory: false })).toBe(false);
    });
});
