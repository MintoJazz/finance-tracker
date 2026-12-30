import { describe, expect, it } from "vitest";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import { payCycleExtension } from "./presentation";

const options = { accounts: [], categories: [], subcategories: [] };
const draft = (remaining: number, nature: "PAY" | "RECEIVE" = "PAY"): PartialOperationDraft => ({
    nature,
    base: { description: "Streaming" },
    intents: { PAY_CYCLE: { cycle: { type: "RECURRENCE", id: 40, from: "2026-12-01" }, remaining } },
});

describe("payCycleExtension.summary", () => {
    it("mostra o acordo, o ciclo e o que falta", () => {
        const card = payCycleExtension.summary?.(draft(5000), options);
        expect(card?.rows.map((row) => [row.id, row.value])).toEqual([
            ["agreement", { kind: "text", text: "Streaming" }],
            ["from", { kind: "date", iso: "2026-12-01" }],
            ["remaining", { kind: "money", cents: 5000 }],
        ]);
    });

    it("sem lançamento não há o que falta para mostrar, e a receber muda o título", () => {
        const card = payCycleExtension.summary?.(draft(0, "RECEIVE"), options);
        expect(card?.title).toBe("Recebimento de Ciclo");
        expect(card?.rows.map((row) => row.id)).toEqual(["agreement", "from"]);
    });

    it("não aparece em outra operação", () => {
        expect(payCycleExtension.summary?.({ base: {}, intents: {} }, options)).toBeNull();
    });
});
