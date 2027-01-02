import { describe, expect, it } from "vitest";
import type { AgreementAccount } from "@/domain/agreements/models/agreement-account.schema";
import type { AggregatedCycleRow } from "@/domain/cycles/core/cycle.types";
import type { InstallmentParcelRecord } from "@/domain/installments/models/installment-records";
import { makeLoadCycleToPay, type LoadCycleToPayDeps } from "./load-cycle-to-pay";

const TODAY = new Date(2026, 11, 30);
const category = { id: 7, name: "Assinaturas", icon: null, color: null };
const account = (patch: Partial<AgreementAccount> = {}): AgreementAccount => ({
    id: 40, name: "Streaming", icon: null, color: null, type: "PAYABLE", isEnabled: true, isArchived: false, createdAt: "2026-01-01", category,
    contract: {
        frequency: "MONTHLY", interval: 1, startsAt: "2026-01-01", endsAt: null,
        rules: [{ id: 1, dueDay: 10, dueMonth: null, closingDay: null, closingMonth: null, effectiveFrom: "2026-01-01" }],
    },
    ...patch,
});
const utc = (day: string) => new Date(`${day}T00:00:00.000Z`);
const row = (patch: Partial<AggregatedCycleRow> = {}): AggregatedCycleRow => ({
    from: utc("2026-12-01"), to: utc("2026-12-31"), dueDate: utc("2026-12-10"), closingDate: null, label: "Dezembro", ruleId: 1,
    movementsCount: 0, isConsolidated: false, recognizedAmount: 0, paidAmount: 0, transferredAmount: 0, remainingAmount: 0, totalAmount: 0,
    expectedAmount: 2190, settlementDate: null, hasReceipt: false, isOverdue: false, status: "UNRECORDED", ...patch,
});
const parcel = (patch: Partial<InstallmentParcelRecord> = {}): InstallmentParcelRecord => ({
    accrualEntryId: 1, transferEntryId: null, cardId: null, refDate: "2026-12-07", amount: 12000, isPaid: false, isConsolidated: false,
    dueDate: "2026-12-07", windowFrom: "2026-12-01", windowTo: "2026-12-31", settledAmount: 5000, contractAmount: 12000, ...patch,
});
const loader = (deps: Partial<LoadCycleToPayDeps> = {}) => {
    const load = makeLoadCycleToPay({
        listAgreementAccounts: async () => [account()],
        listSettlementLinks: async () => [],
        aggregateCycles: async () => [row()],
        listParcelsStatus: async () => [],
        ...deps,
    });
    return (type: "RECURRENCE" | "ONE_TIME" | "INSTALLMENT" | "CARD_INVOICE", from = "2026-12-01") => load(1, { type, id: 40, from }, TODAY);
};

describe("makeLoadCycleToPay", () => {
    it("recorrência sem lançamento: restante zero, com o esperado só para a tela", async () => {
        expect(await loader({ aggregateCycles: async () => [row({ remainingAmount: 2190, status: "PROJECTED" })] })("RECURRENCE")).toEqual({
            period: { from: "2026-12-01", to: "2026-12-31" },
            agreement: { id: 40, name: "Streaming", icon: null, color: null },
            parcel: null,
            cardId: null,
            walletId: null,
            cycle: {
                ref: { type: "RECURRENCE", id: 40, from: "2026-12-01" }, to: "2026-12-31", dueDate: "2026-12-10", description: "Streaming",
                direction: "DEBIT", hasEntries: false, remaining: 0, expected: 2190, categoryId: 7, competence: null,
            },
        });
    });

    it("já lançada: o restante do razão", async () => {
        const load = loader({ aggregateCycles: async () => [row({ movementsCount: 2, remainingAmount: 700 })] });
        expect((await load("RECURRENCE")).cycle).toMatchObject({ hasEntries: true, remaining: 700 });
    });

    it("avulso: todas as competências são do ciclo único", async () => {
        const once = account({ contract: { ...account().contract, frequency: "ONCE", startsAt: "2026-12-10" } });
        const { period } = await loader({ listAgreementAccounts: async () => [once], aggregateCycles: async ({ windows, isOnce }) => (isOnce ? [row({ from: utc(windows[0].range.from) })] : []) })("ONE_TIME", "2026-12-10");
        expect(period).toBeNull();
    });

    it("parcela: data e janela dela; a do cartão não tem restante", async () => {
        const accounts = { listAgreementAccounts: async () => [account({ type: "INSTALLMENT" })] };
        const monthly = await loader({ ...accounts, listParcelsStatus: async () => [parcel()] })("INSTALLMENT");
        expect(monthly.parcel).toBe("Parcela 1 de 1");
        expect(monthly.cycle).toMatchObject({ hasEntries: true, remaining: 7000, competence: "2026-12-07" });
        const onCard = await loader({ ...accounts, listParcelsStatus: async () => [parcel({ cardId: 9, settledAmount: 0 })] })("INSTALLMENT");
        expect(onCard.cycle.remaining).toBe(0);
    });

    it("parcela sem lançamento: o que falta e o número dela saem do contrato", async () => {
        const { cycle } = await loader({
            listAgreementAccounts: async () => [account({ type: "INSTALLMENT" })],
            listParcelsStatus: async () => [parcel({ accrualEntryId: null, settledAmount: 0 })],
        })("INSTALLMENT");
        expect(cycle).toMatchObject({ hasEntries: false, remaining: 12000, expected: 12000, competence: "2026-12-07", billDescription: "Streaming (1/1)" });
    });

    it("traz o cartão ativo que paga o acordo", async () => {
        const link = { balanceId: 40, direction: "OUT" as const, mode: "AUTO" as const, other: { balanceId: 9, contextId: 1, type: "CREDIT" as const } };
        const listSettlementLinks = async () => [link];
        const card = account({ id: 9, type: "CREDIT" });
        expect((await loader({ listSettlementLinks, listAgreementAccounts: async () => [account(), card] })("RECURRENCE")).cardId).toBe(9);
        expect((await loader({ listSettlementLinks })("RECURRENCE")).cardId).toBeNull();
    });

    it("traz a carteira sugerida no acordo", async () => {
        const link = { balanceId: 40, direction: "OUT" as const, mode: "AUTO" as const, other: { balanceId: 10, contextId: 1, type: "WALLET" as const } };
        expect(await loader({ listSettlementLinks: async () => [link] })("RECURRENCE")).toMatchObject({ cardId: null, walletId: 10 });
    });

    it("recusa acordo com outro espaço, ciclo que não existe e acordo desativado sem lançamento", async () => {
        const other = { balanceId: 40, direction: "OUT" as const, mode: "MANUAL" as const, other: { balanceId: 80, contextId: 2, type: "RECEIVABLE" as const } };
        await expect(loader({ listSettlementLinks: async () => [other] })("RECURRENCE")).rejects.toThrow(/outra pessoa/);
        await expect(loader()("RECURRENCE", "2026-12-02")).rejects.toThrow(/não existe mais/);
        await expect(loader()("INSTALLMENT")).rejects.toThrow(/não existe mais/);
        await expect(loader({ listAgreementAccounts: async () => [account({ isEnabled: false })] })("RECURRENCE")).rejects.toThrow(/não existe mais/);
    });
});
