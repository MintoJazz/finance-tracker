import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type {
    AdjustInstallmentValuesRepositoryDTO,
    InstallmentParcelStatusRecord,
    InstallmentRecord,
} from "@/domain/installments/models/installment-records";
import type { InstallmentCardRecord } from "@/domain/installments/models/installment-records";
import { civilToLocalNoon } from "@/lib/civil-date";
import { makeAdjustInstallmentValues } from "./adjust-installment-values.use-case";

const session = { contextId: 10, partyId: 7 };

type Captured = AdjustInstallmentValuesRepositoryDTO & { newEndsAt?: string; amountEntries: unknown[] };

function makeUseCase(opts: {
    accessFailure?: string;
    canManageBalances?: boolean;
    existing?: InstallmentRecord | null;
    card?: InstallmentCardRecord | null;
    parcels?: InstallmentParcelStatusRecord[];
    onAdjustValues?: (dto: Captured) => void;
    throwUnexpected?: Error;
}) {
    // O contrato é de `agreements`: o que se grava nele é anotado no mesmo objeto capturado.
    let captured: Captured | null = null;
    const tx = {
        lockBalance: async () => {},
        findByIdAndContextId: async () => opts.existing ?? null,
        findCardById: async () => opts.card ?? null,
        listParcelsStatus: async () => opts.parcels ?? [],
        adjustValues: async (dto: AdjustInstallmentValuesRepositoryDTO) => {
            if (opts.throwUnexpected) throw opts.throwUnexpected;
            captured = Object.assign(dto, { amountEntries: [] as unknown[] });
            opts.onAdjustValues?.(captured);
            return {
                id: dto.id,
                updatedCount: dto.updates.length,
                addedCount: dto.additions.length,
                cancelledCount: dto.cancellations.length,
            };
        },
        findContract: async () => ({
            balanceId: 5,
            frequency: "MONTHLY" as const,
            interval: 1,
            startsAt: "2026-01-15",
            endsAt: null,
            rules: [],
            amountEntries: [],
        }),
        updateEndsAt: async (_agreementId: number, endsAt: string) => {
            captured!.newEndsAt = endsAt;
        },
        addAmountEntry: async (entry: unknown) => void captured!.amountEntries.push(entry),
    };
    const findSpaceAccess = async () =>
        opts.accessFailure
            ? null
            : { canViewBalances: true, canManageBalances: opts.canManageBalances ?? true };

    const run = makeAdjustInstallmentValues({ findSpaceAccess, runInTransaction: (work) => work(tx) });
    return {
        execute: ({ session, id, data }: { session: { contextId: number; partyId: number }; id: number; data: Omit<Parameters<typeof run>[1], "id"> }) =>
            run(session, { ...data, id } as Parameters<typeof run>[1]),
    };
}

const activeCard: InstallmentCardRecord = {
    id: 99,
    balanceType: "CREDIT",
    isArchived: false,
};

const activeInstallment: InstallmentRecord = {
    id: 5,
    name: "Notebook",
    parentId: 20,
    isArchived: false,
};

const sampleInvoiceParcels: InstallmentParcelStatusRecord[] = [
    {
        accrualEntryId: 10,
        transferEntryId: 11,
        cardId: 99,
        refDate: "2026-01-15",
        amount: 10000,
        isPaid: true,
        isConsolidated: true,
        settledAmount: 0,
    },
    {
        accrualEntryId: 20,
        transferEntryId: 21,
        cardId: 99,
        refDate: "2026-02-15",
        amount: 10000,
        isPaid: false,
        isConsolidated: false,
        settledAmount: 0,
    },
    {
        accrualEntryId: 30,
        transferEntryId: 31,
        cardId: 99,
        refDate: "2026-03-15",
        amount: 10000,
        isPaid: false,
        isConsolidated: false,
        settledAmount: 0,
    },
    {
        accrualEntryId: 40,
        transferEntryId: 41,
        cardId: 99,
        refDate: "2026-04-15",
        amount: 10000,
        isPaid: false,
        isConsolidated: false,
        settledAmount: 0,
    },
];

/** Livro de valores vazio: a cauda aberta inteira vira um lançamento na data da primeira parcela aberta. */
const AMOUNT_ENTRIES_AFTER_RAISE = [
    {
        agreementId: 5,
        delta: 12000,
        effectiveAt: civilToLocalNoon("2026-02-15"),
        reason: "Ajuste de valores e parcelas",
    },
];

describe("AdjustInstallmentValues", () => {
    it("modo TOTAL_AMOUNT com dízima atualiza somente parcelas em aberto e joga resto na última", async () => {
        const captured: Captured[] = [];
        const useCase = makeUseCase({
            existing: activeInstallment,
            card: activeCard,
            parcels: sampleInvoiceParcels,
            onAdjustValues: (dto) => {
                captured.push(dto);
            },
        });

        // 1 consolidada (10000) + 3 abertas; novo total 20000 -> restante 10000 em 3x (3333, 3333, 3334)
        const result = await useCase.execute({
            session,
            id: 5,
            data: {
                totalInstallments: 4,
                editMode: "TOTAL_AMOUNT",
                installmentAmount: 3333,
                totalAmount: 20000,
            },
        });

        assert.equal(result.success, true);
        if (result.success) {
            assert.deepEqual(result.data, {
                id: 5,
                totalInstallments: 4,
                totalAmount: 20000,
                updatedCount: 3,
                addedCount: 0,
                cancelledCount: 0,
            });
        }

        assert.equal(captured.length, 1);
        const dto = captured[0];
        assert.equal(dto.cardId, 99);
        assert.equal(dto.newEndsAt, "2026-04-15");
        assert.deepEqual(dto.updates, [
            {
                accrualEntryId: 20,
                transferEntryId: 21,
                newAmount: 3333,
                description: "Notebook (2/4)",
            },
            {
                accrualEntryId: 30,
                transferEntryId: 31,
                newAmount: 3333,
                description: "Notebook (3/4)",
            },
            {
                accrualEntryId: 40,
                transferEntryId: 41,
                newAmount: 3334,
                description: "Notebook (4/4)",
            },
        ]);
        assert.deepEqual(dto.cancellations, []);
        assert.deepEqual(dto.additions, []);
    });

    it("expansão de parcelas com mesmo valor mantém abertas intactas e adiciona novas mensais", async () => {
        const captured: Captured[] = [];
        const useCase = makeUseCase({
            existing: activeInstallment,
            card: activeCard,
            parcels: sampleInvoiceParcels,
            onAdjustValues: (dto) => {
                captured.push(dto);
            },
        });

        const result = await useCase.execute({
            session,
            id: 5,
            data: {
                totalInstallments: 6,
                editMode: "INSTALLMENT_AMOUNT",
                installmentAmount: 10000,
                totalAmount: 60000,
            },
        });

        assert.equal(result.success, true);
        if (result.success) {
            assert.deepEqual(result.data, {
                id: 5,
                totalInstallments: 6,
                totalAmount: 60000,
                updatedCount: 0,
                addedCount: 2,
                cancelledCount: 0,
            });
        }

        assert.equal(captured.length, 1);
        const dto = captured[0];
        assert.deepEqual(dto.updates, []);
        assert.deepEqual(dto.cancellations, []);
        assert.deepEqual(dto.additions, [
            { date: "2026-05-15", amount: 10000, description: "Notebook (5/6)" },
            { date: "2026-06-15", amount: 10000, description: "Notebook (6/6)" },
        ]);
        assert.equal(dto.newEndsAt, "2026-06-15");
    });

    it("redução até o total consolidado (targetOpenCount = 0) cancela todas as abertas e recua endsAt", async () => {
        const captured: Captured[] = [];
        const useCase = makeUseCase({
            existing: activeInstallment,
            card: activeCard,
            parcels: sampleInvoiceParcels,
            onAdjustValues: (dto) => {
                captured.push(dto);
            },
        });

        const result = await useCase.execute({
            session,
            id: 5,
            data: {
                totalInstallments: 1,
                editMode: "INSTALLMENT_AMOUNT",
                installmentAmount: 10000,
                totalAmount: 10000,
            },
        });

        assert.equal(result.success, true);
        if (result.success) {
            assert.deepEqual(result.data, {
                id: 5,
                totalInstallments: 1,
                totalAmount: 10000,
                updatedCount: 0,
                addedCount: 0,
                cancelledCount: 3,
            });
        }

        assert.equal(captured.length, 1);
        const dto = captured[0];
        assert.deepEqual(dto.updates, []);
        assert.deepEqual(dto.additions, []);
        assert.deepEqual(dto.cancellations, [
            { accrualEntryId: 20, transferEntryId: 21 },
            { accrualEntryId: 30, transferEntryId: 31 },
            { accrualEntryId: 40, transferEntryId: 41 },
        ]);
        assert.equal(dto.newEndsAt, "2026-01-15");
        assert.deepEqual(dto.amountEntries, []);
    });

    it("redução parcial mantém as primeiras abertas, cancela as últimas e recua endsAt", async () => {
        const captured: Captured[] = [];
        const useCase = makeUseCase({
            existing: activeInstallment,
            card: activeCard,
            parcels: sampleInvoiceParcels,
            onAdjustValues: (dto) => captured.push(dto),
        });

        const result = await useCase.execute({
            session,
            id: 5,
            data: { totalInstallments: 3, editMode: "INSTALLMENT_AMOUNT", installmentAmount: 10000, totalAmount: 30000 },
        });

        assert.equal(result.success, true);
        if (result.success) {
            assert.deepEqual(result.data, {
                id: 5,
                totalInstallments: 3,
                totalAmount: 30000,
                updatedCount: 0,
                addedCount: 0,
                cancelledCount: 1,
            });
        }
        const dto = captured[0];
        assert.deepEqual(dto.updates, []);
        assert.deepEqual(dto.additions, []);
        assert.deepEqual(dto.cancellations, [{ accrualEntryId: 40, transferEntryId: 41 }]);
        assert.equal(dto.newEndsAt, "2026-03-15");
        assert.equal(dto.cardId, 99);
    });

    it("aumento de parcelas com valor novo atualiza as abertas, acrescenta mensais e numera em ordem cronológica", async () => {
        const captured: Captured[] = [];
        const useCase = makeUseCase({
            existing: activeInstallment,
            card: activeCard,
            parcels: sampleInvoiceParcels,
            onAdjustValues: (dto) => captured.push(dto),
        });

        const result = await useCase.execute({
            session,
            id: 5,
            data: { totalInstallments: 6, editMode: "INSTALLMENT_AMOUNT", installmentAmount: 12000, totalAmount: 70000 },
        });

        assert.equal(result.success, true);
        if (result.success) {
            assert.deepEqual(result.data, {
                id: 5,
                totalInstallments: 6,
                totalAmount: 70000,
                updatedCount: 3,
                addedCount: 2,
                cancelledCount: 0,
            });
        }
        const dto = captured[0];
        assert.deepEqual(
            dto.updates.map((u) => [u.accrualEntryId, u.newAmount, u.description]),
            [
                [20, 12000, "Notebook (2/6)"],
                [30, 12000, "Notebook (3/6)"],
                [40, 12000, "Notebook (4/6)"],
            ],
        );
        assert.deepEqual(dto.additions, [
            { date: "2026-05-15", amount: 12000, description: "Notebook (5/6)" },
            { date: "2026-06-15", amount: 12000, description: "Notebook (6/6)" },
        ]);
        assert.equal(dto.newEndsAt, "2026-06-15");
        assert.deepEqual(dto.amountEntries, AMOUNT_ENTRIES_AFTER_RAISE);
    });

    it("exige a subcategoria para acrescentar parcelas", async () => {
        const result = await makeUseCase({
            existing: { ...activeInstallment, parentId: null },
            card: activeCard,
            parcels: sampleInvoiceParcels,
        }).execute({
            session,
            id: 5,
            data: { totalInstallments: 6, editMode: "INSTALLMENT_AMOUNT", installmentAmount: 10000, totalAmount: 60000 },
        });
        assert.equal(result.success, false);
        if (!result.success) assert.match(result.error, /subcategoria/i);
    });

    it("exige o cartão quando há TRANSFER a gravar e ele não existe mais", async () => {
        const result = await makeUseCase({
            existing: activeInstallment,
            card: null,
            parcels: sampleInvoiceParcels,
        }).execute({
            session,
            id: 5,
            data: { totalInstallments: 5, editMode: "INSTALLMENT_AMOUNT", installmentAmount: 10000, totalAmount: 50000 },
        });
        assert.equal(result.success, false);
        if (!result.success) assert.match(result.error, /cartão/i);
    });

    it("parcelamento Mês a Mês não exige cartão e envia cardId = null", async () => {
        const captured: Captured[] = [];
        const useCase = makeUseCase({
            existing: activeInstallment,
            card: null,
            parcels: [
                {
                    accrualEntryId: 10,
                    transferEntryId: null,
                    cardId: null,
                    refDate: "2026-01-15",
                    amount: 5000,
                    isPaid: false,
                    isConsolidated: false,
                    settledAmount: 0,
                },
                {
                    accrualEntryId: 20,
                    transferEntryId: null,
                    cardId: null,
                    refDate: "2026-02-15",
                    amount: 5000,
                    isPaid: false,
                    isConsolidated: false,
                    settledAmount: 0,
                },
            ],
            onAdjustValues: (dto) => {
                captured.push(dto);
            },
        });

        const result = await useCase.execute({
            session,
            id: 5,
            data: {
                totalInstallments: 3,
                editMode: "INSTALLMENT_AMOUNT",
                installmentAmount: 6000,
                totalAmount: 18000,
            },
        });

        assert.equal(result.success, true);
        assert.equal(captured.length, 1);
        const dto = captured[0];
        assert.equal(dto.cardId, null);
        assert.equal(dto.updates.length, 2);
        assert.equal(dto.additions.length, 1);
    });

    it("nega acesso ao contexto e registra console.warn com partyId e contextId", async () => {
        const warns: string[] = [];
        const originalWarn = console.warn;
        console.warn = (...args: unknown[]) => {
            warns.push(args.map(String).join(" "));
        };
        try {
            const useCase = makeUseCase({ accessFailure: "Sem acesso" });
            const result = await useCase.execute({
                session,
                id: 5,
                data: {
                    totalInstallments: 4,
                    editMode: "INSTALLMENT_AMOUNT",
                    installmentAmount: 10000,
                    totalAmount: 40000,
                },
            });

            assert.equal(result.success, false);
            if (!result.success) assert.match(result.error, /permissão/i);
            assert.equal(warns.length, 1);
            assert.match(warns[0], /\[AdjustInstallmentValues\]/);
            assert.match(warns[0], /partyId=7/);
            assert.match(warns[0], /contextId=10/);
        } finally {
            console.warn = originalWarn;
        }
    });

    it("nega permissão canManageBalances e registra console.warn padronizado", async () => {
        const warns: string[] = [];
        const originalWarn = console.warn;
        console.warn = (...args: unknown[]) => {
            warns.push(args.map(String).join(" "));
        };
        try {
            const useCase = makeUseCase({ canManageBalances: false });
            const result = await useCase.execute({
                session,
                id: 5,
                data: {
                    totalInstallments: 4,
                    editMode: "INSTALLMENT_AMOUNT",
                    installmentAmount: 10000,
                    totalAmount: 40000,
                },
            });

            assert.equal(result.success, false);
            if (!result.success) assert.match(result.error, /permissão/i);
            assert.equal(warns.length, 1);
            assert.match(warns[0], /\[AdjustInstallmentValues\]/);
            assert.match(warns[0], /partyId=7/);
            assert.match(warns[0], /contextId=10/);
        } finally {
            console.warn = originalWarn;
        }
    });

    it("bloqueia parcelamento inexistente, arquivado ou 100% consolidado", async () => {
        const notFound = await makeUseCase({ existing: null }).execute({
            session,
            id: 5,
            data: {
                totalInstallments: 4,
                editMode: "INSTALLMENT_AMOUNT",
                installmentAmount: 10000,
                totalAmount: 40000,
            },
        });
        assert.equal(notFound.success, false);
        if (!notFound.success) assert.match(notFound.error, /não encontrado/i);

        const archived = await makeUseCase({
            existing: { ...activeInstallment, isArchived: true },
        }).execute({
            session,
            id: 5,
            data: {
                totalInstallments: 4,
                editMode: "INSTALLMENT_AMOUNT",
                installmentAmount: 10000,
                totalAmount: 40000,
            },
        });
        assert.equal(archived.success, false);
        if (!archived.success) assert.match(archived.error, /arquivados/i);

        const fullyConsolidated = await makeUseCase({
            existing: activeInstallment,
            parcels: [sampleInvoiceParcels[0]],
        }).execute({
            session,
            id: 5,
            data: {
                totalInstallments: 2,
                editMode: "INSTALLMENT_AMOUNT",
                installmentAmount: 10000,
                totalAmount: 20000,
            },
        });
        assert.equal(fullyConsolidated.success, false);
        if (!fullyConsolidated.success) {
            assert.match(fullyConsolidated.error, /consolidadas/i);
        }
    });

    it("bloqueia criação de novos TRANSFERs quando o cartão do parcelamento está arquivado", async () => {
        const useCase = makeUseCase({
            existing: activeInstallment,
            card: { ...activeCard, isArchived: true },
            parcels: sampleInvoiceParcels,
        });

        const result = await useCase.execute({
            session,
            id: 5,
            data: {
                totalInstallments: 5,
                editMode: "INSTALLMENT_AMOUNT",
                installmentAmount: 12000,
                totalAmount: 58000,
            },
        });

        assert.equal(result.success, false);
        if (!result.success) assert.match(result.error, /arquivado/i);
    });

    it("retorna mensagem genérica em erro inesperado sem vazar error.message", async () => {
        const originalError = console.error;
        console.error = () => {};
        try {
            const useCase = makeUseCase({
                existing: activeInstallment,
                card: activeCard,
                parcels: sampleInvoiceParcels,
                throwUnexpected: new Error("prisma timeout secret"),
            });

            const result = await useCase.execute({
                session,
                id: 5,
                data: {
                    totalInstallments: 4,
                    editMode: "INSTALLMENT_AMOUNT",
                    installmentAmount: 12000,
                    totalAmount: 46000,
                },
            });

            assert.equal(result.success, false);
            if (!result.success) {
                assert.equal(
                    result.error,
                    "Ocorreu um erro interno. Tente novamente mais tarde."
                );
                assert.doesNotMatch(result.error, /prisma/i);
            }
        } finally {
            console.error = originalError;
        }
    });
});
