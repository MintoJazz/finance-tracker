import { describe, expect, it, vi } from "vitest";
import type { PlanContext } from "../intents/intent.types";
import { addClassificationNode } from "./classification-node";

describe("addClassificationNode", () => {
    it("leva a escolha do rascunho, com `null` no que não foi preenchido, e devolve a referência do nó", () => {
        const ref = { kind: "node", nodeId: "classification" } as const;
        const addNode = vi.fn(() => ref);
        expect(addClassificationNode({ draft: { categoryId: 1, subcategoryId: 77 } as PlanContext["draft"], addNode })).toBe(ref);
        expect(addNode).toHaveBeenCalledWith(expect.objectContaining({ action: "RESOLVE_CLASSIFICATION", input: { categoryId: 1, newCategory: null, subcategoryId: 77, newSubcategory: null }, refs: {} }));
    });
});
