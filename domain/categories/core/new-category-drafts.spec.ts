import { describe, expect, it } from "vitest";
import { chooseParent, classificationToDrafts, draftsToClassification, patchCategoryDraft, startCategoryDrafts, startSubcategoryDrafts } from "./new-category-drafts";

const house = { id: 1, name: "Casa", color: "#111111", icon: "House" };
const car = { id: 2, name: "Carro", color: "#555555", icon: null };

describe("rascunhos de categoria nova", () => {
    it("a subcategoria acompanha a cor e o ícone da categoria nova até ter os dela", () => {
        const followed = patchCategoryDraft(startCategoryDrafts("Jardim"), { color: "#222222", icon: "Leaf" });
        expect(followed.subcategory).toEqual({ name: "", color: "#222222", icon: "Leaf" });

        const own = { ...followed, subcategory: { ...followed.subcategory, color: "#333333" } };
        expect(patchCategoryDraft(own, { color: "#444444", icon: "Sun" }).subcategory).toMatchObject({ color: "#333333", icon: "Sun" });
    });

    it("acompanha também a categoria existente, e a troca dela", () => {
        const inHouse = chooseParent(startSubcategoryDrafts("Luz"), house);
        expect(inHouse.subcategory).toEqual({ name: "Luz", color: "#111111", icon: "House" });
        expect(chooseParent(inHouse, car).subcategory).toEqual({ name: "Luz", color: "#555555", icon: "Tag" });
    });

    it("criar a categoria desfaz a existente, e escolher uma existente desfaz a nova", () => {
        const created = patchCategoryDraft(chooseParent(startSubcategoryDrafts("Luz"), house), { name: "Contas" });
        expect(created).toMatchObject({ parent: null, category: { name: "Contas" } });
        expect(chooseParent(created, house)).toMatchObject({ parent: house, category: null });
    });

    it("vai e volta dos campos do formulário", () => {
        const drafts = chooseParent(startSubcategoryDrafts("Luz"), house);
        const values = draftsToClassification(drafts);
        expect(values).toEqual({ categoryId: 1, newCategory: null, subcategoryId: null, newSubcategory: drafts.subcategory });
        expect(classificationToDrafts(values, [house])).toEqual(drafts);

        const both = startCategoryDrafts("Jardim");
        expect(classificationToDrafts(draftsToClassification(both), [])).toEqual(both);
    });

    it("sem nada novo, não há rascunho", () => {
        expect(classificationToDrafts({ categoryId: 1, subcategoryId: 9 }, [house])).toBeNull();
    });
});
