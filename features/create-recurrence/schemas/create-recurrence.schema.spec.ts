import assert from "node:assert/strict";
import { describe, it } from "vitest";
import {
    CreateRecurrenceMainStepSchema,
    CreateRecurrenceSchema,
    type CreateRecurrenceFormValues,
} from "./create-recurrence.schema";

const base: CreateRecurrenceFormValues = {
    direction: "DEBIT",
    name: "Aluguel",
    hasAmount: true,
    amount: 150000,
    frequency: "MONTHLY",
    startDate: "2026-11-17",
    hasCustomClosingDate: false,
    dueDay: 10,
    closingDay: 5,
    dueMonth: 11,
    closingMonth: 11,
    hasPaymentMethod: false,
    paymentMethod: null,
    hasCategory: true,
    categoryId: 1,
    newCategory: null,
    subcategoryId: 11,
    newSubcategory: null,
};

const draft = (name: string) => ({ name, color: "#06B6D4", icon: "Tag" });

const parse = (patch: Partial<CreateRecurrenceFormValues>) =>
    CreateRecurrenceSchema.safeParse({ ...base, ...patch });

describe("CreateRecurrenceSchema", () => {
    it("aceita recorrência mensal válida", () => {
        assert.equal(parse({}).success, true);
    });

    it("receita só aceita carteira; despesa aceita os dois", () => {
        assert.equal(parse({ hasPaymentMethod: true, direction: "CREDIT", paymentMethod: { id: 7, kind: "CREDIT" } }).success, false);
        assert.equal(parse({ hasPaymentMethod: true, direction: "CREDIT", paymentMethod: { id: 8, kind: "WALLET" } }).success, true);
        assert.equal(parse({ hasPaymentMethod: true, paymentMethod: { id: 7, kind: "CREDIT" } }).success, true);
        assert.equal(parse({ hasPaymentMethod: true, paymentMethod: { id: 8, kind: "WALLET" } }).success, true);
    });

    it("o meio de pagamento só é exigido com a opção ligada; desligada, o escolhido é descartado", () => {
        for (const schema of [CreateRecurrenceSchema, CreateRecurrenceMainStepSchema]) {
            assert.equal(schema.safeParse(base).success, true);
            assert.deepEqual(schema.safeParse({ ...base, hasPaymentMethod: true }).error?.issues.map(({ path }) => path), [["paymentMethod"]]);
        }
        assert.equal(CreateRecurrenceSchema.parse({ ...base, direction: "CREDIT", paymentMethod: { id: 7, kind: "CREDIT" } }).paymentMethod, null);
    });

    it("o valor só é exigido com a opção ligada, e zero não vale", () => {
        for (const schema of [CreateRecurrenceSchema, CreateRecurrenceMainStepSchema]) {
            assert.equal(schema.safeParse({ ...base, hasAmount: false, amount: 0 }).success, true);
            assert.deepEqual(schema.safeParse({ ...base, amount: 0 }).error?.issues.map(({ path }) => path), [["amount"]]);
        }
    });

    it("a categoria só é exigida com a opção ligada, e aí inteira", () => {
        for (const schema of [CreateRecurrenceSchema, CreateRecurrenceMainStepSchema]) {
            assert.equal(schema.safeParse({ ...base, hasCategory: false, categoryId: null, subcategoryId: null }).success, true);
            assert.equal(schema.safeParse({ ...base, hasCategory: false, subcategoryId: null }).success, true);
            assert.equal(schema.safeParse({ ...base, subcategoryId: null }).success, false);
        }
    });

    it("com a opção desligada, a categoria nova que ficou pela metade é descartada", () => {
        const result = CreateRecurrenceSchema.parse({ ...base, hasCategory: false, newCategory: { color: null }, newSubcategory: { name: "" } });
        assert.equal(result.newCategory, null);
        assert.equal(result.newSubcategory, null);
    });

    it("rejeita nome vazio", () => {
        assert.equal(parse({ name: "  " }).success, false);
    });

    it("mensal: rejeita dia de vencimento fora de 1–31", () => {
        assert.equal(parse({ dueDay: 0 }).success, false);
        assert.equal(parse({ dueDay: 32 }).success, false);
    });

    it("mensal: exige dia de fechamento válido quando customizado", () => {
        assert.equal(
            parse({ hasCustomClosingDate: true, closingDay: null }).success,
            false
        );
        assert.equal(
            parse({ hasCustomClosingDate: true, closingDay: 5 }).success,
            true
        );
    });

    it("semanal: aceita 0–6 e rejeita fora disso", () => {
        assert.equal(parse({ frequency: "WEEKLY", dueDay: 0 }).success, true);
        assert.equal(parse({ frequency: "WEEKLY", dueDay: 10 }).success, false);
    });

    it("anual: exige dia e mês", () => {
        assert.equal(parse({ frequency: "YEARLY", dueMonth: null }).success, false);
        assert.equal(parse({ frequency: "YEARLY" }).success, true);
    });

    it("exige data de início válida", () => {
        assert.equal(parse({ startDate: "" }).success, false);
        assert.equal(parse({ startDate: "17/11/2026" }).success, false);
        assert.equal(
            CreateRecurrenceSchema.safeParse({ ...base, startDate: null }).success,
            false
        );
    });

    describe("classificação (a subcategoria é o dado de fato)", () => {
        it("exige subcategoria", () => {
            assert.equal(parse({ subcategoryId: null }).success, false);
        });

        it("aceita subcategoria existente sem categoria (categoria é só filtro)", () => {
            assert.equal(parse({ categoryId: null }).success, true);
        });

        it("rejeita subcategoria existente e nova ao mesmo tempo", () => {
            assert.equal(parse({ newSubcategory: draft("Aluguel") }).success, false);
        });

        it("subcategoria nova exige um pai", () => {
            const patch = { subcategoryId: null, newSubcategory: draft("Aluguel") };
            assert.equal(parse({ ...patch, categoryId: null }).success, false);
            assert.equal(parse({ ...patch, categoryId: 1 }).success, true);
            assert.equal(
                parse({ ...patch, categoryId: null, newCategory: draft("Moradia") }).success,
                true
            );
        });

        it("categoria nova exige subcategoria nova", () => {
            assert.equal(
                parse({ categoryId: null, newCategory: draft("Moradia") }).success,
                false
            );
        });

        it("exige nome na subcategoria nova, e o passo principal aponta o campo", () => {
            const patch = {
                categoryId: null,
                newCategory: draft("Moradia"),
                subcategoryId: null,
                newSubcategory: draft(""),
            };
            assert.equal(parse(patch).success, false);
            assert.equal(
                CreateRecurrenceMainStepSchema.safeParse({ ...base, ...patch }).error?.issues[0].path[0],
                "subcategoryId"
            );
        });
    });
});
