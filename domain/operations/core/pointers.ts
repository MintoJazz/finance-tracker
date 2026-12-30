import type { PartialBaseSlice } from "../models/operation-draft.schema";
import type { EntityRef, Pointers } from "../models/operation-plan";

/** Nó que resolve a classificação: a contrapartida do lançamento é a saída dele. */
export const CLASSIFICATION_NODE_ID = "base.classification";
/** Nó do lançamento principal. */
export const ENTRY_NODE_ID = "base.entry";

/** Os ponteiros do rascunho: a conta escolhida e o que o lançamento usa de contrapartida. */
export function computePointers(draft: { base?: PartialBaseSlice }): Pointers {
    const accountId = draft.base?.accountId;
    const account: EntityRef | null = typeof accountId === "number" && accountId > 0 ? { kind: "existing", id: accountId } : null;

    return {
        account,
        accountKind: draft.base?.accountKind ?? null,
        counterpart: { kind: "node", nodeId: CLASSIFICATION_NODE_ID },
        mainEntry: null,
    };
}
