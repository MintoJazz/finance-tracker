import type { EntityRef } from "../../models/operation-plan";
import type { PlanContext } from "../intents/intent.types";
import { CLASSIFICATION_NODE_ID } from "../pointers";

/** O nó que resolve (e, se preciso, cria) a categoria escolhida no rascunho. */
export const addClassificationNode = ({ draft, addNode }: Pick<PlanContext, "draft" | "addNode">): EntityRef =>
    addNode({
        id: CLASSIFICATION_NODE_ID,
        action: "RESOLVE_CLASSIFICATION",
        input: { categoryId: draft.categoryId ?? null, newCategory: draft.newCategory ?? null, subcategoryId: draft.subcategoryId ?? null, newSubcategory: draft.newSubcategory ?? null },
        refs: {},
    });
