import { describe, expect, it } from "vitest";
import { classificationToDrafts, draftsToClassification, patchCategoryDraft, startCategoryDrafts, startSubcategoryDrafts } from "./new-category-drafts";

const parent = { id: 1, name: "Casa", color: "#111111", icon: "House" };

describe("rascunhos de categoria nova", () => {
    it("a subcategoria acompanha a cor e o ícone da categoria até ter os dela", () => {
        const started = startCategoryDrafts("Jardim");
        const followed = patchCategoryDraft(started, { color: "#222222", icon: "Leaf" });
        expect(followed.subcategory).toEqual({ name: "", color: "#222222", icon: "Leaf" });

        const own = { ...followed, subcategory: { ...followed.subcategory, color: "#333333" } };
        expect(patchCategoryDraft(own, { color: "#444444", icon: "Sun" }).subcategory).toMatchObject({ color: "#333333", icon: "Sun" });
    });

    it("numa categoria que já existe, a subcategoria nasce com a cor e o ícone dela", () => {
        expect(startSubcategoryDrafts("Luz", parent).subcategory).toEqual({ name: "Luz", color: "#111111", icon: "House" });
    });

    it("vai e volta dos campos do formulário", () => {
        const drafts = startSubcategoryDrafts("Luz", parent);
        const values = draftsToClassification(drafts);
        expect(values).toEqual({ categoryId: 1, newCategory: null, subcategoryId: null, newSubcategory: drafts.subcategory });
        expect(classificationToDrafts(values, [parent])).toEqual(drafts);

        const both = startCategoryDrafts("Jardim");
        expect(classificationToDrafts(draftsToClassification(both), [])).toEqual(both);
    });

    it("sem nada novo, não há rascunho", () => {
        expect(classificationToDrafts({ categoryId: 1, subcategoryId: 9 }, [parent])).toBeNull();
    });
});
