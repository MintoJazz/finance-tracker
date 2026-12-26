import { describe, expect, it } from "vitest";
import { buildDirectEntry } from "./build-direct-entry";
import { MovementDomainError } from "./movement-errors";

const base = { nature: "PAY", accountId: 1, counterpartId: 2, amount: 4590, description: "  Padaria  ", dueDate: "2026-03-05" } as const;

describe("buildDirectEntry", () => {
    it("pagar: a conta fica negativa e a contrapartida positiva", () => {
        const entry = buildDirectEntry(base);
        expect(entry.movements).toEqual([
            { balanceId: 1, amount: -4590, direction: "DEBIT" },
            { balanceId: 2, amount: 4590, direction: "CREDIT" },
        ]);
        expect(entry.type).toBe("DIRECT");
        expect(entry.description).toBe("Padaria");
    });

    it("receber inverte sinais e direções", () => {
        expect(buildDirectEntry({ ...base, nature: "RECEIVE" }).movements).toEqual([
            { balanceId: 1, amount: 4590, direction: "CREDIT" },
            { balanceId: 2, amount: -4590, direction: "DEBIT" },
        ]);
    });

    it.each(["PAY", "RECEIVE"] as const)("a soma dos movimentos é zero (%s)", (nature) => {
        const [a, b] = buildDirectEntry({ ...base, nature }).movements;
        expect(a.amount + b.amount).toBe(0);
    });

    it("a competência padrão é o vencimento; a informada vence", () => {
        expect(buildDirectEntry(base).competenceDate).toBe("2026-03-05");
        expect(buildDirectEntry({ ...base, competenceDate: null }).competenceDate).toBe("2026-03-05");
        expect(buildDirectEntry({ ...base, competenceDate: "2026-02-21" })).toMatchObject({ dueDate: "2026-03-05", competenceDate: "2026-02-21" });
    });

    it("as datas continuam civis (sem conversão no core)", () => {
        expect(buildDirectEntry(base).dueDate).toBe("2026-03-05");
    });

    it("recusa conta igual à contrapartida", () => {
        expect(() => buildDirectEntry({ ...base, counterpartId: 1 })).toThrow(MovementDomainError);
    });
});
