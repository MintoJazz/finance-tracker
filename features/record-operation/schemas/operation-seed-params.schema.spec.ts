import { z } from "zod";
import type { IntentRule } from "@/domain/operations/core/intents";
import { operationHref } from "@/domain/operations/ui/href";
import { describe, expect, it } from "vitest";
import { parseOperationSeed } from "./operation-seed-params.schema";

describe("parseOperationSeed", () => {
    it("lê os campos válidos", () => {
        expect(parseOperationSeed({ nature: "PAY", accountId: "3", accountKind: "CREDIT", amount: "1500", dueDate: "2026-03-05" })).toEqual({
            nature: "PAY", accountId: 3, accountKind: "CREDIT", amount: 1500, dueDate: "2026-03-05",
        });
    });

    it("ignora o campo estragado sem derrubar os outros", () => {
        expect(parseOperationSeed({ nature: "XX", accountId: "abc", amount: "-5", dueDate: "ontem", description: "Mercado" })).toEqual({ description: "Mercado" });
    });

    it("sem parâmetros, seed vazio", () => {
        expect(parseOperationSeed({})).toEqual({});
    });

    it("com parâmetro repetido, vale o primeiro", () => {
        expect(parseOperationSeed({ nature: ["RECEIVE", "PAY"] })).toEqual({ nature: "RECEIVE" });
    });
});

describe("parseOperationSeed com intenção", () => {
    const rule: IntentRule = { key: "QUALQUER", slice: z.unknown(), seed: z.object({ alvo: z.number() }) };
    const read = (intent: string, rules = [rule]) => parseOperationSeed({ nature: "PAY", intent }, rules);

    it("lê de volta o que operationHref escreveu", () => {
        const seed = { nature: "PAY" as const, intent: { key: "QUALQUER", slice: { alvo: 3 } } };
        const query = Object.fromEntries(new URL(operationHref(seed), "http://localhost").searchParams);
        expect(parseOperationSeed(query, [rule])).toEqual(seed);
    });

    it.each([
        ["JSON quebrado", "{alvo"],
        ["JSON que não é uma intenção", "null"],
        ["chave que nenhuma regra tem", JSON.stringify({ key: "OUTRA", slice: { alvo: 3 } })],
        ["fatia inválida", JSON.stringify({ key: "QUALQUER", slice: { alvo: "x" } })],
    ])("ignora %s sem derrubar os outros campos", (_name, intent) => {
        expect(read(intent)).toEqual({ nature: "PAY" });
    });

    it("ignora a intenção que não abre por endereço", () => {
        const closed: IntentRule = { key: rule.key, slice: rule.slice };
        expect(read(JSON.stringify({ key: "QUALQUER", slice: { alvo: 3 } }), [closed])).toEqual({ nature: "PAY" });
    });
});
