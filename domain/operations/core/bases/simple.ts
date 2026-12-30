import { z } from "zod";
import { CLASSIFICATION_NODE_ID, ENTRY_NODE_ID } from "../pointers";
import type { OperationBase } from "./base.types";

/** Lançamento simples: classifica e grava o lançamento, menos o que uma intenção assumir. */
export const simpleBase: OperationBase<"SIMPLE", undefined> = {
    key: "SIMPLE",
    slice: z.undefined().optional(),
    parts: ["entry", "classification", "description", "account"],
    plan: ({ draft, pointers, replaced, addNode }) => {
        if (!replaced.has("classification")) {
            pointers.counterpart = addNode({
                id: CLASSIFICATION_NODE_ID,
                action: "RESOLVE_CLASSIFICATION",
                input: { categoryId: draft.categoryId ?? null, newCategory: draft.newCategory ?? null, subcategoryId: draft.subcategoryId ?? null, newSubcategory: draft.newSubcategory ?? null },
                refs: {},
            });
        }
        if (replaced.has("entry")) return;
        pointers.mainEntry = addNode({
            id: ENTRY_NODE_ID,
            action: "CREATE_DIRECT_ENTRY",
            input: {
                nature: draft.nature,
                accountKind: draft.base.accountKind,
                amount: draft.base.amount,
                description: draft.base.description,
                dueDate: draft.base.dueDate,
                competenceDate: null,
                competenceCycleOfAccount: false,
            },
            refs: { account: pointers.account!, counterpart: pointers.counterpart! },
        });
    },
};
