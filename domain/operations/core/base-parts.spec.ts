import { describe, expect, it } from "vitest";
import { z } from "zod";
import { acceptsAccount, activeRules, deferredParts, futureDateRefusal, replacedParts, resetDependents, restoringKey, rulesConflict } from "./base-parts";
import type { IntentRule } from "./intents";

const rule = (key: string, extra: Partial<IntentRule> = {}): IntentRule => ({ key, slice: z.unknown(), ...extra });
const A = rule("A", { replaces: ["entry", "description"], acceptsAccount: (kind, slice) => kind === "WALLET" || slice === "card" });
const B = rule("B", { changes: ["entry"] });
const C = rule("C", { changes: ["account"] });
const RULES = [B, A, C];

describe("activeRules e replacedParts", () => {
    it("só contam as intenções com fatia, em ordem de chave", () => {
        expect(activeRules({ intents: { B: {}, A: {}, C: null } }, RULES).map(({ key }) => key)).toEqual(["A", "B"]);
        expect([...replacedParts({ intents: { A: {}, B: {} } }, RULES)]).toEqual(["entry", "description"]);
    });

    it("sem intenção, nada é substituído", () => {
        expect(activeRules({}, RULES)).toEqual([]);
        expect(replacedParts({ intents: { A: null } }, RULES).size).toBe(0);
    });
});

describe("rulesConflict", () => {
    it("quem substitui uma parte não convive com quem a usa, nos dois sentidos", () => {
        expect(rulesConflict(A, B)).toBe(true);
        expect(rulesConflict(B, A)).toBe(true);
        expect(rulesConflict(A, rule("D", { replaces: ["entry"] }))).toBe(true);
    });

    it("partes diferentes, ou duas que só ajustam a mesma, convivem", () => {
        expect(rulesConflict(A, C)).toBe(false);
        expect(rulesConflict(B, rule("D", { changes: ["entry"] }))).toBe(false);
    });

    it("excludes vale nos dois sentidos", () => {
        const D = rule("D", { excludes: ["C"] });
        expect(rulesConflict(D, C)).toBe(true);
        expect(rulesConflict(C, D)).toBe(true);
    });
});

describe("acceptsAccount", () => {
    it("receber não aceita cartão, com ou sem intenção", () => {
        expect(acceptsAccount({ nature: "RECEIVE" }, "CREDIT", RULES)).toBe(false);
        expect(acceptsAccount({ nature: "RECEIVE", intents: { A: "card" } }, "CREDIT", RULES)).toBe(false);
        expect(acceptsAccount({ nature: "PAY" }, "CREDIT", RULES)).toBe(true);
    });

    it("a intenção ativa restringe mais, pela própria fatia", () => {
        expect(acceptsAccount({ nature: "PAY", intents: { A: "x" } }, "CREDIT", RULES)).toBe(false);
        expect(acceptsAccount({ nature: "PAY", intents: { A: "x" } }, "WALLET", RULES)).toBe(true);
        expect(acceptsAccount({ nature: "PAY", intents: { A: "card" } }, "CREDIT", RULES)).toBe(true);
    });
});

describe("futureDateRefusal", () => {
    const D = rule("D", { refusesFutureDate: "Sem data futura." });

    it("só a intenção ativa que declara a recusa restringe a data", () => {
        expect(futureDateRefusal({ intents: { A: {}, D: {} } }, [A, D])).toBe("Sem data futura.");
        expect(futureDateRefusal({ intents: { A: {}, D: null } }, [A, D])).toBeNull();
        expect(futureDateRefusal({}, [A, D])).toBeNull();
    });
});

describe("partes adiadas", () => {
    const LATER = rule("LATER", { defers: ["amount", "account"] });
    const NOW = rule("NOW", { requires: ["LATER"], restores: ["amount"] });
    const rules = [LATER, NOW];

    it("continua adiada mesmo com a intenção que a traz de volta ligada, que só a faz ser pedida", () => {
        const draft = { intents: { LATER: {}, NOW: {} } };
        expect([...deferredParts(draft, rules)]).toEqual(["amount", "account"]);
        expect([...replacedParts(draft, rules)]).toEqual(["account"]);
    });

    it("diz qual intenção a traz de volta, só enquanto algo a adia", () => {
        expect(restoringKey({ intents: { LATER: {} } }, "amount", rules)).toBe("NOW");
        expect(restoringKey({ intents: { LATER: {} } }, "account", rules)).toBeUndefined();
        expect(restoringKey({ intents: {} }, "amount", rules)).toBeUndefined();
    });
});

describe("resetDependents", () => {
    it("desliga só a intenção ativa que depende da parte que mudou", () => {
        const D = rule("D", { dependsOn: ["account"] });
        expect(resetDependents({ intents: { D: {}, B: {} } }, "account", [D, B])).toEqual({ D: null });
        expect(resetDependents({ intents: { D: {} } }, "amount", [D])).toEqual({});
        expect(resetDependents({ intents: { D: null } }, "account", [D])).toEqual({});
    });
});
