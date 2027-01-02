import { describe, expect, it } from "vitest";
import type { CycleStatus } from "@/domain/cycles/models/cycle-primitives.schema";
import type { PlannerSimulation, PlannerSimulationAccountBalance, PlannerSimulationLimit } from "@/features/agreements-planner/types";
import { formatMoney } from "@/lib/formatters";
import { groupSimulation } from "./simulation-groups";
import { cardText, categoryText, personEntryText, personText, walletsText } from "./simulation-wording";

const option = (id: number, name: string) => ({ id, name, icon: null, color: null });
const FROM = "2026-12-01";
const money = formatMoney;
const balance = (before: number, change: number) => ({ before, change, after: before + change });

type PersonCycle = { amount: number; status?: CycleStatus };

/** A linha da pessoa, com um ciclo por valor. */
const person = (type: "PAYABLE" | "RECEIVABLE", openToday: number, cycles: PersonCycle[], showBalances = true) =>
    personText(personGroup(type, openToday, cycles), showBalances);

/** A pessoa, passando pelo agrupamento. */
function personGroup(type: "PAYABLE" | "RECEIVABLE", openToday: number, cycles: PersonCycle[]) {
    const target = option(1, "Cobrança");
    const total = cycles.reduce((sum, { amount }) => sum + amount, 0);
    const from = (index: number) => `2026-${String(index + 1).padStart(2, "0")}-01`;
    const row: PlannerSimulationAccountBalance = {
        type,
        target,
        party: option(9, "Bruno"),
        limit: null,
        ...balance(type === "PAYABLE" ? -total : total, type === "PAYABLE" ? total : -total),
        cycles: cycles.map((_, index) => ({ type: "RECURRENCE", id: 1, from: from(index) })),
    };
    const steps: PlannerSimulation["steps"] = cycles.map(({ amount, status = "PENDING" }, index) => ({
        amount,
        walletsAfter: 0,
        cycle: {
            from: from(index), to: "2026-12-31", dueDate: FROM, title: "Cobrança", subtitle: null,
            agreement: { type: "RECURRENCE", target }, isArchived: false, direction: type === "PAYABLE" ? "DEBIT" : "CREDIT",
            status, amount, paid: 0, transferred: null, remaining: amount, links: [],
            counterparty: { party: option(9, "Bruno"), mode: "AUTO" }, category: null, card: null, hasEntries: true,
        },
    }));
    return groupSimulation({ balances: [row], openWithPeople: [{ partyId: 9, type, open: openToday }], categories: [], steps }).accounts[0];
}

describe("walletsText", () => {
    it("mostra o que sobra, o saldo de hoje e a mudança com sinal", () => {
        const change = { text: money(-30_000), tone: "bad" };
        expect(walletsText(balance(100_000, -30_000), true)).toEqual({
            label: `Saldo hoje ${money(100_000)}`,
            value: money(70_000),
            valueTone: "neutral",
            support: change,
            details: [
                { label: "Saldo hoje", value: money(100_000) },
                { label: "Mudança", value: change.text, tone: "bad" },
                { label: "Saldo depois", value: money(70_000) },
            ],
            valueLabel: "Saldo depois",
        });
    });

    it("saldo que fica negativo é ruim", () => {
        expect(walletsText(balance(10_000, -30_000), true)).toMatchObject({ value: money(-20_000), valueTone: "bad" });
    });

    it("sem os saldos, só a mudança", () => {
        expect(walletsText(balance(100_000, 5_000), false)).toEqual({
            label: "Mudança no saldo", value: `+${money(5_000)}`, valueTone: "good",
        });
    });
});

describe("cardText", () => {
    const side = (available: number, exceeded = 0) => ({ available, exceeded });
    const card = (limit: PlannerSimulationLimit) => ({ ...balance(-50_000, limit.change), limit });

    it("libera limite: as palavras ficam abaixo do nome e só o valor à direita", () => {
        const row = card({ before: side(50_000), change: 20_000, after: side(70_000) });
        expect(cardText(row, true)).toEqual({
            label: `Libera ${money(20_000)}`,
            labelTone: "good",
            value: money(70_000),
            valueTone: "neutral",
            caption: { text: "Limite disponível", tone: "neutral" },
            details: [
                { label: "Limite disponível hoje", value: money(50_000) },
                { label: "Mudança", value: `Libera ${money(20_000)}`, tone: "good" },
                { label: "Limite disponível depois", value: money(70_000) },
                { label: "Dívida total depois", value: money(30_000) },
            ],
            valueLabel: "Limite disponível depois",
        });
        expect(cardText(row, false)).toEqual({ label: "Libera limite", value: money(20_000), valueTone: "good" });
    });

    it("usa limite", () => {
        const row = card({ before: side(50_000), change: -9_990, after: side(40_010) });
        expect(cardText(row, true)).toMatchObject({ label: `Usa ${money(9_990)}`, labelTone: "bad", value: money(40_010) });
        expect(cardText(row, false)).toEqual({ label: "Usa limite", value: money(9_990), valueTone: "bad" });
    });

    it("fatura e compra do mesmo valor não mudam o limite", () => {
        const row = card({ before: side(50_000), change: 0, after: side(50_000) });
        expect(cardText(row, true)).toMatchObject({ label: "Não muda", labelTone: "neutral" });
        expect(cardText(row, false)).toMatchObject({ label: "Limite não muda" });
    });

    it("acima do limite, diz em palavras", () => {
        expect(cardText(card({ before: side(5_000), change: -8_000, after: side(0, 3_000) }), true)).toMatchObject({
            value: money(3_000),
            valueTone: "bad",
            caption: { text: "Acima do limite", tone: "bad" },
            valueLabel: "Acima do limite depois",
        });
    });

    it("sem limite cadastrado, mostra a dívida", () => {
        expect(cardText({ ...balance(-50_000, -9_990), limit: null }, true)).toMatchObject({
            label: `Aumenta ${money(9_990)}`, labelTone: "bad", value: money(59_990), caption: { text: "Dívida depois" },
        });
        expect(cardText({ ...balance(-50_000, 20_000), limit: null }, false)).toEqual({
            label: "Dívida diminui", value: money(20_000), valueTone: "good",
        });
        expect(cardText({ ...balance(-1_000, 1_500), limit: null }, true)).toMatchObject({ value: `${money(500)} a favor` });
    });
});

describe("personText", () => {
    it("a pagar em parte: diz que você deve, quanto diminui e quanto ainda fica", () => {
        expect(person("PAYABLE", 30_000, [{ amount: 10_000 }])).toEqual({
            label: `Você deve • diminui ${money(10_000)}`,
            value: money(20_000),
            valueTone: "neutral",
            caption: { text: "Em aberto depois", tone: "neutral" },
            details: [
                { label: "Você deve hoje", value: money(30_000) },
                { label: "Mudança", value: `Diminui ${money(10_000)}`, tone: "neutral" },
                { label: "Em aberto depois", value: money(20_000) },
            ],
            valueLabel: "Em aberto depois",
        });
    });

    it("a receber em parte: a dívida da pessoa cai, sem sinal de menos", () => {
        const text = person("RECEIVABLE", 30_000, [{ amount: 10_000 }]);
        expect(text).toMatchObject({ label: `Deve a você • diminui ${money(10_000)}`, value: money(20_000) });
        expect(JSON.stringify(text)).not.toMatch(/[-+]\s?R\$/);
    });

    it.each([
        ["PAYABLE", 5_000, "Você devia"],
        ["RECEIVABLE", 5_000, "Devia a você"],
    ] as const)("%s que zera fica quitado", (type, before, label) => {
        expect(person(type, before, [{ amount: 5_000 }])).toMatchObject({
            label: `${label} ${money(5_000)}`, value: "Quitado", valueTone: "good", caption: undefined,
        });
    });

    it.each([
        ["PAYABLE", "Você paga", money(-5_000), "bad"],
        ["RECEIVABLE", "Você recebe", `+${money(5_000)}`, "good"],
    ] as const)("%s sem os saldos: o dinheiro que sai ou entra, com sinal, na linha e no ciclo", (type, label, value, tone) => {
        const group = personGroup(type, 8_000, [{ amount: 5_000 }]);
        expect(personText(group, false)).toEqual({ label, value, valueTone: tone });
        expect(personEntryText(type, group.entries[0])).toEqual({ text: value, tone });
    });

    it.each([
        ["PAYABLE", "Você deve • não muda"],
        ["RECEIVABLE", "Deve a você • não muda"],
    ] as const)("%s só com ciclo previsto, sem os saldos: sem sinal e sem cor", (type, label) => {
        const group = personGroup(type, 8_000, [{ amount: 5_000, status: "PROJECTED" }]);
        expect(personText(group, false)).toEqual({ label, value: money(0), valueTone: "neutral" });
        expect(personEntryText(type, group.entries[0])).toEqual({ text: money(5_000), tone: "neutral" });
    });

    it("a mesma pessoa nos dois sentidos: uma linha sai e a outra entra, sem se compensar", () => {
        const rows = (["PAYABLE", "RECEIVABLE"] as const).map((type) => person(type, 8_000, [{ amount: 5_000 }], false));
        expect(rows.map(({ label, value }) => [label, value])).toEqual([
            ["Você paga", money(-5_000)],
            ["Você recebe", `+${money(5_000)}`],
        ]);
    });

    it("com outra cobrança em aberto, não fica quitado; com as duas, fica", () => {
        expect(person("PAYABLE", 17_000, [{ amount: 10_000 }])).toMatchObject({
            label: `Você deve • diminui ${money(10_000)}`, value: money(7_000),
        });
        expect(person("PAYABLE", 17_000, [{ amount: 10_000 }, { amount: 7_000 }])).toMatchObject({
            label: `Você devia ${money(17_000)}`, value: "Quitado",
        });
    });

    it.each([
        [5_000, "com algo em aberto"],
        [0, "sem nada em aberto"],
    ])("ciclo previsto não muda o total nem fica quitado (%i, %s)", (openToday) => {
        expect(person("PAYABLE", openToday, [{ amount: 5_000, status: "PROJECTED" }])).toMatchObject({
            label: "Você deve • não muda", value: money(openToday), caption: { text: "Em aberto depois" },
        });
    });

    it("previsto e lançado juntos: só o lançado diminui", () => {
        expect(person("RECEIVABLE", 8_000, [{ amount: 3_000 }, { amount: 5_000, status: "PROJECTED" }])).toMatchObject({
            label: `Deve a você • diminui ${money(3_000)}`, value: money(5_000),
        });
    });
});

describe("categoryText", () => {
    it("mostra o resultado com sinal", () => {
        expect(categoryText(-7_000, "Resultado")).toEqual({ label: "Resultado", value: money(-7_000), valueTone: "bad" });
    });
});
