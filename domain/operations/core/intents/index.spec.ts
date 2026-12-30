import { describe, expect, it } from "vitest";
import { INTENT_RULES, type AnyIntentRule } from ".";

describe("INTENT_RULES", () => {
    it("tem uma regra por chave, cada uma com a própria fatia", () => {
        const keys = INTENT_RULES.map((rule) => rule.key);
        expect(new Set(keys).size).toBe(keys.length);
        for (const rule of INTENT_RULES) expect(typeof rule.slice.safeParse).toBe("function");
    });

    it("as regras só se referenciam por chave (requires, excludes, implies) e nunca a si mesmas", () => {
        const keys = new Set<string>(INTENT_RULES.map((rule) => rule.key));
        for (const rule of INTENT_RULES) {
            for (const other of [...(rule.requires ?? []), ...(rule.excludes ?? []), ...(rule.implies ?? [])]) {
                expect(keys.has(other)).toBe(true);
                expect(other).not.toBe(rule.key);
            }
        }
    });

    it("quem substitui a classificação ou a conta substitui também o lançamento que as usa", () => {
        for (const rule of INTENT_RULES as readonly AnyIntentRule[]) {
            const replaces = rule.replaces ?? [];
            if (replaces.includes("classification") || replaces.includes("account")) expect(replaces).toContain("entry");
        }
    });
});
