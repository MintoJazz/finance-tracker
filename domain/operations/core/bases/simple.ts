import { z } from "zod";
import { ENTRY_NODE_ID } from "../pointers";
import type { OperationBase } from "./base.types";
import { addClassificationNode } from "./classification-node";

/** Lançamento simples: classifica e grava o lançamento, menos o que uma intenção assumir. */
export const simpleBase: OperationBase<"SIMPLE", undefined> = {
    key: "SIMPLE",
    slice: z.undefined().optional(),
    parts: ["entry", "classification", "description", "account", "amount"],
    plan: ({ draft, pointers, replaced, addNode }) => {
        if (!replaced.has("classification")) {
            pointers.counterpart = addClassificationNode({ draft, addNode });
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
