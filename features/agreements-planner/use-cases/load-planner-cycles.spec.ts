import { describe, expect, it, vi } from "vitest";
import type { AgreementAccount, SettlementLink } from "@/domain/agreements/models/agreement-account.schema";
import type { AggregateCyclesParams, AggregatedCycleRow } from "@/domain/cycles/core/cycle.types";
import type { InstallmentParcel } from "@/domain/installments/core/installment-cycle-item";
import { civilToUtcDate } from "@/lib/civil-date";
import { makeLoadPlannerCycles } from "./load-planner-cycles";

const CONTEXT = 1;
const today = new Date(2026, 11, 29, 15);
const december = { period: { from: "2026-12-01", to: "2026-12-31" } };
const option = (id: number, name: string) => ({ id, name, icon: null, color: null });
const HOME = option(90, "Moradia");

function account(id: number, name: string, extra: Partial<AgreementAccount> = {}, dueDay = 10): AgreementAccount {
    const rules = [{ id, dueDay, dueMonth: null, closingDay: null, closingMonth: null, effectiveFrom: "2026-01-01" }];
    return {
        ...option(id, name),
        type: "PAYABLE",
        isEnabled: true, isArchived: false,
        createdAt: "2026-01-01",
        contract: { frequency: "MONTHLY", interval: 1, startsAt: "2026-01-01", endsAt: null, rules },
        category: HOME,
        ...extra,
    };
}

/** Uma linha por janela pedida, com os valores informados por conta. */
const aggregate = (rows: Record<number, Partial<AggregatedCycleRow>>) =>
    vi.fn(async ({ balanceId, windows }: AggregateCyclesParams): Promise<AggregatedCycleRow[]> =>
        windows.map(({ range, label }) => ({
            from: civilToUtcDate(range.from),
            to: civilToUtcDate(range.to),
            dueDate: civilToUtcDate(`${range.from.slice(0, 8)}10`),
            closingDate: null, label, ruleId: 1, movementsCount: 1, isConsolidated: true, recognizedAmount: 1000,
            paidAmount: 0, transferredAmount: 0, remainingAmount: 1000, totalAmount: 1000, expectedAmount: 1000,
            settlementDate: null, hasReceipt: false, isOverdue: false, status: "PENDING",
            ...rows[balanceId],
        })),
    );

const parcel = (dueDate: string, card: InstallmentParcel["card"]): InstallmentParcel => ({
    accrualEntryId: 1, transferEntryId: null, cardId: card?.id ?? null, refDate: dueDate, amount: 500, isPaid: false,
    isConsolidated: false, dueDate, windowFrom: dueDate, windowTo: dueDate, settledAmount: 200, contractAmount: null, card,
});

function setup({
    accounts,
    rows = {},
    links = [],
    parcels = [],
}: {
    accounts: AgreementAccount[];
    rows?: Record<number, Partial<AggregatedCycleRow>>;
    links?: SettlementLink[];
    parcels?: InstallmentParcel[];
}) {
    const aggregateCycles = aggregate(rows);
    const findSpaceIdentities = vi.fn(async () => new Map([[2, "Bruno"]]));
    const load = makeLoadPlannerCycles({
        listAgreementAccounts: async () => accounts,
        listSettlementLinks: async () => links,
        findSpaceIdentities,
        aggregateCycles,
        listInstallmentParcels: async () => parcels,
    });
    return { load, aggregateCycles, findSpaceIdentities };
}

describe("makeLoadPlannerCycles", () => {
    it("junta os acordos por vencimento, título e id, com o tipo de cada um", async () => {
        const once = { frequency: "ONCE" as const, startsAt: "2026-12-10", endsAt: "2026-12-10" };
        const { load } = setup({
            accounts: [
                account(3, "Nubank", { type: "CREDIT", category: null }),
                account(2, "Conserto", { contract: { ...account(2, "").contract, ...once } }),
                account(1, "Aluguel", { type: "RECEIVABLE" }),
            ],
        });
        const cycles = await load(CONTEXT, december, today);

        expect(cycles.map(({ agreement, subtitle, direction }) => [agreement.type, subtitle, direction])).toEqual([
            ["RECURRENCE", "Moradia", "CREDIT"],
            ["ONE_TIME", "Moradia", "DEBIT"],
            ["CARD_INVOICE", "Fatura de dezembro", "DEBIT"],
        ]);
    });

    it("sem lançamento, omite a fatura e o acordo desligado", async () => {
        const empty = { movementsCount: 0, status: "PROJECTED" as const };
        const { load } = setup({
            accounts: [
                account(1, "Ligada"),
                account(2, "Desligada", { isEnabled: false }),
                account(3, "Nubank", { type: "CREDIT" }),
                account(4, "Desligada com lançamento", { isEnabled: false }),
            ],
            rows: { 1: empty, 2: empty, 3: empty },
        });
        expect((await load(CONTEXT, december, today)).map((cycle) => cycle.title)).toEqual([
            "Desligada com lançamento",
            "Ligada",
        ]);
    });

    it("vencido sem registro mostra o esperado, sem restante, e só depois do cadastro", async () => {
        const unrecorded = { movementsCount: 0, status: "UNRECORDED" as const, totalAmount: 0, remainingAmount: 0, expectedAmount: 7000 };
        const { load } = setup({
            accounts: [account(1, "Antiga"), account(2, "Cadastrada depois", { createdAt: "2026-12-11" })],
            rows: { 1: unrecorded, 2: unrecorded },
        });
        const cycles = await load(CONTEXT, december, today);
        expect(cycles).toMatchObject([{ title: "Antiga", amount: 7000, remaining: 0, hasEntries: false, category: HOME }]);
    });

    it("recorrência sem valor: o ciclo aparece sem número até ter lançamento", async () => {
        const noAmount = { expectedAmount: 0, totalAmount: 0, remainingAmount: 0 };
        const { load } = setup({
            accounts: [account(1, "Água"), account(2, "Luz"), account(3, "Luz paga")],
            rows: {
                1: { ...noAmount, movementsCount: 0, status: "OPEN" },
                2: { ...noAmount, movementsCount: 0, status: "UNRECORDED" },
                3: { ...noAmount, movementsCount: 2, status: "PAID", totalAmount: 9000, paidAmount: 9000 },
            },
        });
        expect((await load(CONTEXT, december, today)).map(({ title, amount }) => [title, amount])).toEqual([["Água", null], ["Luz", null], ["Luz paga", 9000]]);
    });

    it("o que foi para a fatura fica como transferido, mesmo com a fatura atrasada", async () => {
        const { load } = setup({
            accounts: [account(1, "Internet")],
            rows: { 1: { status: "OVERDUE", transferredAmount: 1000, remainingAmount: 0 } },
        });
        expect((await load(CONTEXT, december, today))[0]).toMatchObject({ status: "TRANSFERRED", transferred: 1000 });
    });

    it("parcela no cartão fica só na fatura; a do mês a mês mantém o número dela", async () => {
        const { load } = setup({
            accounts: [account(5, "Curso", { type: "INSTALLMENT" })],
            parcels: [parcel("2026-12-05", option(3, "Nubank")), parcel("2026-12-06", null), parcel("2027-01-06", null)],
        });
        expect(await load(CONTEXT, december, today)).toMatchObject([
            { title: "Curso · 2 de 3", subtitle: "Moradia", remaining: 300, status: "OVERDUE", hasEntries: true },
        ]);
    });

    it("identifica a outra pessoa pelo espaço do vínculo, e o cartão que paga o acordo", async () => {
        const { load, findSpaceIdentities } = setup({
            accounts: [
                account(1, "Churrasco"),
                account(2, "Internet"),
                account(3, "Nubank", { type: "CREDIT" }),
                account(4, "No cartão arquivado"),
            ],
            links: [
                { balanceId: 1, direction: "OUT", mode: "MANUAL", other: { balanceId: 70, contextId: 2, type: "RECEIVABLE" } },
                { balanceId: 2, direction: "OUT", mode: "AUTO", other: { balanceId: 3, contextId: CONTEXT, type: "CREDIT" } },
                { balanceId: 4, direction: "OUT", mode: "AUTO", other: { balanceId: 8, contextId: CONTEXT, type: "CREDIT" } },
            ],
        });
        const byTitle = new Map((await load(CONTEXT, december, today)).map((item) => [item.title, item]));

        expect(byTitle.get("Churrasco")?.counterparty).toEqual({ party: option(2, "Bruno"), mode: "MANUAL" });
        expect(byTitle.get("Internet")).toMatchObject({ card: option(3, "Nubank"), counterparty: null });
        expect(byTitle.get("No cartão arquivado")).toMatchObject({ card: null, counterparty: null });
        expect(findSpaceIdentities).toHaveBeenCalledWith([2]);
    });

    it("pelas referências, busca só os acordos e os ciclos pedidos, de qualquer período", async () => {
        const { load, aggregateCycles } = setup({ accounts: [account(1, "Aluguel"), account(2, "Luz")] });
        const refs = ["2026-03-01", "2026-12-01"].map((from) => ({ type: "RECURRENCE" as const, id: 1, from }));
        const loaded = await load(CONTEXT, { refs: [...refs, { type: "ONE_TIME", id: 2, from: "2026-12-01" }] }, today);

        expect(loaded.map((cycle) => cycle.from)).toEqual(["2026-03-01", "2026-12-01"]);
        expect(aggregateCycles).toHaveBeenCalledTimes(1);
        expect(aggregateCycles.mock.calls[0][0].windows).toHaveLength(2);
        expect(await load(CONTEXT, { refs: [] }, today)).toEqual([]);
    });

    it("do acordo arquivado, mostra só o que foi pago, marcado como arquivado", async () => {
        const paid = { status: "PAID" as const, paidAmount: 1000, remainingAmount: 0 };
        const { load } = setup({
            accounts: [
                account(1, "Paga", { isArchived: true }),
                account(2, "Em aberto", { isArchived: true }),
                account(3, "Cancelada", { isArchived: true }),
                account(4, "Ativa"),
            ],
            rows: { 1: paid, 3: { status: "PAID", paidAmount: 0, remainingAmount: 0 } },
        });
        const cycles = await load(CONTEXT, december, today);
        expect(cycles.map(({ title, isArchived }) => [title, isArchived])).toEqual([["Ativa", false], ["Paga", true]]);
    });

    it("cartão arquivado não aparece como meio de pagamento", async () => {
        const { load } = setup({
            accounts: [account(1, "Streaming"), account(3, "Nubank", { type: "CREDIT", isArchived: true })],
            links: [{ balanceId: 1, direction: "OUT", mode: "AUTO", other: { balanceId: 3, contextId: CONTEXT, type: "CREDIT" } }],
        });
        expect((await load(CONTEXT, december, today)).map(({ title, card }) => [title, card])).toEqual([["Streaming", null]]);
    });
});
