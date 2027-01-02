import { z } from "zod";
import type { AnyOperationBase } from "@/domain/operations/core/bases";
import type { AnyIntentRule } from "@/domain/operations/core/intents";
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

describe("parseOperationSeed com base", () => {
    const rule: AnyOperationBase = { key: "QUALQUER", slice: z.unknown(), parts: [], plan: () => {}, seed: z.object({ alvo: z.number() }) };
    const read = (kind: string, rules = [rule]) => parseOperationSeed({ nature: "PAY", kind }, rules);

    it("lê de volta o que operationHref escreveu", () => {
        const seed = { nature: "PAY" as const, kind: { key: "QUALQUER", slice: { alvo: 3 } } };
        const query = Object.fromEntries(new URL(operationHref(seed), "http://localhost").searchParams);
        expect(parseOperationSeed(query, [rule])).toEqual(seed);
    });

    it.each([
        ["JSON quebrado", "{alvo"],
        ["JSON que não é uma base", "null"],
        ["chave que nenhuma base tem", JSON.stringify({ key: "OUTRA", slice: { alvo: 3 } })],
        ["fatia inválida", JSON.stringify({ key: "QUALQUER", slice: { alvo: "x" } })],
    ])("ignora %s sem derrubar os outros campos", (_name, kind) => {
        expect(read(kind)).toEqual({ nature: "PAY" });
    });

    it("ignora a base que não abre por endereço", () => {
        const closed: AnyOperationBase = { key: rule.key, slice: rule.slice, parts: [], plan: rule.plan };
        expect(read(JSON.stringify({ key: "QUALQUER", slice: { alvo: 3 } }), [closed])).toEqual({ nature: "PAY" });
    });

    it("o ciclo a pagar chega inteiro pela base registrada, e nada além dele", () => {
        const cycle = { type: "RECURRENCE", id: 40, from: "2026-12-01" };
        const query = (slice: object) => ({ kind: JSON.stringify({ key: "PAY_CYCLE", slice }) });
        expect(parseOperationSeed(query({ cycle, remaining: 1 }))).toEqual({ kind: { key: "PAY_CYCLE", slice: { cycle } } });
        expect(parseOperationSeed(query({ cycle: { ...cycle, type: "OUTRO" } }))).toEqual({});
    });
});

describe("parseOperationSeed com intenção", () => {
    const open: AnyIntentRule = { key: "ABRE", slice: z.unknown(), seed: z.object({}) };
    const closed: AnyIntentRule = { key: "NAO_ABRE", slice: z.unknown() };
    const read = (key: string) => {
        const query = Object.fromEntries(new URL(operationHref({ nature: "PAY", intents: [{ key, slice: {} }] }), "http://localhost").searchParams);
        return parseOperationSeed(query, undefined, [open, closed]);
    };

    it("só chega a que aceita abrir por endereço", () => {
        expect(read("ABRE")).toEqual({ nature: "PAY", intents: [{ key: "ABRE", slice: {} }] });
        expect(read("NAO_ABRE")).toEqual({ nature: "PAY" });
        expect(read("OUTRA")).toEqual({ nature: "PAY" });
    });
});
