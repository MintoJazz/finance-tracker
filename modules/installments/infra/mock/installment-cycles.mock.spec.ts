import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CycleListItemSchema, type CycleListItem } from "@/modules/cycles/models";
import { failure } from "@/types/result.types";
import type { InstallmentSummary } from "../../models/schemas/installment-item.schema";
import {
    generateMockInstallmentCycles,
    MockGetInstallmentCyclesUseCase,
} from "./installment-cycles.mock";
import { MOCK_INSTALLMENTS } from "./installments.mock";

const TODAY = new Date(2026, 11, 12, 12);

const sample = (overrides: Partial<InstallmentSummary>): InstallmentSummary => ({
    ...MOCK_INSTALLMENTS[0],
    totalAmount: 120000,
    totalInstallments: 12,
    paidInstallments: 0,
    paidAmount: 0,
    purchaseDate: "2026-11-24",
    nextDueDate: "2026-12-22",
    endsAt: "2027-11-22",
    ...overrides,
});

const run = (item: InstallmentSummary, offset = 0) =>
    generateMockInstallmentCycles(item, offset, TODAY);

function allCycles(item: InstallmentSummary): CycleListItem[] {
    const cycles: CycleListItem[] = [];
    let page = run(item, -100);
    cycles.push(...page.cycles);
    while (page.horizon.canNext) {
        page = run(item, page.horizon.nextOffset);
        cycles.push(...page.cycles);
    }
    return cycles;
}

describe("generateMockInstallmentCycles", () => {
    it("em fatura, vence com a fatura e fica no ano desse vencimento", () => {
        const { horizon, cycles } = run(sample({}));

        assert.deepEqual(cycles.map((c) => c.dueDate), ["2026-12-22"]);
        assert.equal(cycles[0].title, "Parcela 1 de 12");
        assert.equal(cycles[0].from, "2026-11-01");
        assert.equal(cycles[0].status, "TRANSFERRED");
        assert.deepEqual([cycles[0].paid, cycles[0].transferred], [null, null]);
        assert.deepEqual(cycles[0].links[0].period, { from: "2026-11-16", to: "2026-12-15" });
        assert.deepEqual([horizon.label, horizon.canPrev, horizon.canNext], ["2026", false, true]);
    });

    it("para no último ano com parcelas", () => {
        const { horizon, cycles } = run(sample({}), 5);

        assert.equal(cycles.length, 11);
        assert.deepEqual(
            [horizon.label, horizon.offset, horizon.canPrev, horizon.canNext],
            ["2027", 1, true, false]
        );
    });

    it("sem parcelas no ano atual, abre no ano mais próximo", () => {
        const past = run(sample({ purchaseDate: "2023-03-10", nextDueDate: null, endsAt: "2024-03-10", paidInstallments: 12, paidAmount: 120000 }));
        const future = run(sample({ totalInstallments: 2, nextDueDate: "2028-01-10", endsAt: "2028-02-10" }));

        assert.equal(past.horizon.label, "2024");
        assert.equal(future.horizon.label, "2028");
    });

    it("mês a mês mostra o pago e não tem fatura", () => {
        const item = sample({ type: "MONTHLY", card: null, paidInstallments: 1, paidAmount: 10000, nextDueDate: "2026-11-30", endsAt: "2027-09-30" });
        const [paid, overdue, pending] = run(item).cycles;

        assert.deepEqual([paid.status, paid.paid, paid.remaining], ["PAID", 10000, 0]);
        assert.deepEqual([overdue.status, overdue.paid, overdue.remaining], ["OVERDUE", 0, 10000]);
        assert.equal(pending.status, "PENDING");
        assert.deepEqual(pending.links, []);
    });

    it("mantém o dia 31 quando o término cai em mês curto", () => {
        const item = sample({ card: null, totalInstallments: 3, nextDueDate: "2026-12-31", endsAt: "2027-02-28" });

        assert.deepEqual(allCycles(item).map((c) => c.dueDate), ["2026-12-31", "2027-01-31", "2027-02-28"]);
    });

    it("sem parcelas, devolve lista vazia no ano atual", () => {
        const { horizon, cycles } = run(sample({ totalInstallments: 0, totalAmount: 0, nextDueDate: null, endsAt: null }));

        assert.deepEqual(cycles, []);
        assert.deepEqual([horizon.label, horizon.hasPagination], ["2026", false]);
    });

    for (const item of MOCK_INSTALLMENTS) {
        it(`bate com o cabeçalho: ${item.name}`, () => {
            const cycles = allCycles(item);

            cycles.forEach((cycle) => CycleListItemSchema.parse(cycle));
            assert.equal(cycles.length, item.totalInstallments);
            assert.equal(cycles.reduce((sum, c) => sum + c.amount, 0), item.totalAmount);
            assert.equal(cycles.filter((c) => c.status === "PAID").length, item.paidInstallments);
            assert.equal(cycles.at(-1)?.dueDate, item.endsAt);
            assert.equal(cycles.find((c) => c.status !== "PAID")?.dueDate ?? null, item.nextDueDate);
        });
    }
});

describe("MockGetInstallmentCyclesUseCase", () => {
    it("repassa a falha da leitura do parcelamento", async () => {
        const useCase = new MockGetInstallmentCyclesUseCase({
            execute: async () => failure("Parcelamento não encontrado."),
        });
        const result = await useCase.execute({
            session: {} as never,
            balanceId: 999,
        });

        assert.equal(result.success, false);
        assert.equal(result.error, "Parcelamento não encontrado.");
    });
});
