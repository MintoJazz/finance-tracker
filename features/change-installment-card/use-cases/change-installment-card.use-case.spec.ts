import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type {
    ChangeInstallmentCardRepositoryDTO,
    InstallmentParcelStatusRecord,
    InstallmentRecord,
} from "@/domain/installments/models/installment-records";
import type { InstallmentCardRecord } from "@/domain/installments/models/installment-records";
import { makeChangeInstallmentCard } from "./change-installment-card.use-case";

const session = { contextId: 10, partyId: 7 };

function makeUseCase(opts: {
    accessFailure?: string;
    canManageBalances?: boolean;
    existing?: InstallmentRecord | null;
    card?: InstallmentCardRecord | null;
    parcels?: InstallmentParcelStatusRecord[];
    onChangeCard?: (dto: ChangeInstallmentCardRepositoryDTO) => void;
    onSaveRule?: (rule: unknown) => void;
    throwUnexpected?: Error;
    hasRule?: boolean;
    ruleType?: "WALLET" | "CREDIT";
}) {
    // A regra de baixa existe no parcelamento em fatura, o que tem TRANSFER.
    const hasRule = opts.hasRule ?? (opts.parcels ?? []).some((p) => p.transferEntryId !== null);
    const tx = {
        findByIdAndContextId: async () => opts.existing ?? null,
        findCardById: async () => opts.card ?? null,
        findSettlementRule: async () =>
            hasRule ? { agreementId: 5, destinationBalanceId: 50, destinationType: opts.ruleType ?? "CREDIT", mode: "AUTO" as const, effectiveFrom: "2026-01-15" } : null,
        listParcelsStatus: async () => opts.parcels ?? [],
        changeCard: async (dto: ChangeInstallmentCardRepositoryDTO) => {
            if (opts.throwUnexpected) throw opts.throwUnexpected;
            opts.onChangeCard?.(dto);
            return { id: dto.id, cardId: dto.cardId, updatedEntriesCount: dto.transferEntryIds.length };
        },
        saveSettlementRule: async (rule: unknown) => void opts.onSaveRule?.(rule),
    };
    const findSpaceAccess = async () =>
        opts.accessFailure
            ? null
            : { canViewBalances: true, canManageBalances: opts.canManageBalances ?? true };

    const run = makeChangeInstallmentCard({ findSpaceAccess, runInTransaction: (work) => work(tx) });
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

describe("ChangeInstallmentCard", () => {
    it("envia apenas transferEntryIds das parcelas não consolidadas para o novo cartão", async () => {
        let captured: ChangeInstallmentCardRepositoryDTO | null = null;
        const rules: unknown[] = [];
        const useCase = makeUseCase({
            existing: activeInstallment,
            card: activeCard,
            parcels: [
                {
                    accrualEntryId: 10,
                    transferEntryId: 11,
                    cardId: 50,
                    refDate: "2026-01-15",
                    amount: 1000,
                    isPaid: true,
                    isConsolidated: true,
                    settledAmount: 0,
                },
                {
                    accrualEntryId: 20,
                    transferEntryId: 21,
                    cardId: 50,
                    refDate: "2026-02-15",
                    amount: 1000,
                    isPaid: false,
                    isConsolidated: false,
                    settledAmount: 0,
                },
                {
                    accrualEntryId: 30,
                    transferEntryId: 31,
                    cardId: 50,
                    refDate: "2026-03-15",
                    amount: 1000,
                    isPaid: false,
                    isConsolidated: false,
                    settledAmount: 0,
                },
            ],
            onChangeCard: (dto) => {
                captured = dto;
            },
            onSaveRule: (rule) => rules.push(rule),
        });

        const result = await useCase.execute({
            session,
            id: 5,
            data: { cardId: 99 },
        });

        assert.equal(result.success, true);
        if (result.success) {
            assert.deepEqual(result.data, {
                id: 5,
                cardId: 99,
                updatedEntriesCount: 2,
            });
        }
        assert.deepEqual(captured, {
            id: 5,
            contextId: 10,
            cardId: 99,
            transferEntryIds: [21, 31],
        });
        assert.deepEqual(rules, [
            { agreementId: 5, destinationBalanceId: 99, mode: "AUTO", effectiveFrom: "2026-02-15" },
        ]);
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
                data: { cardId: 99 },
            });

            assert.equal(result.success, false);
            if (!result.success) assert.match(result.error, /permissão/i);
            assert.equal(warns.length, 1);
            assert.match(warns[0], /\[ChangeInstallmentCard\]/);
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
                data: { cardId: 99 },
            });

            assert.equal(result.success, false);
            if (!result.success) assert.match(result.error, /permissão/i);
            assert.equal(warns.length, 1);
            assert.match(warns[0], /\[ChangeInstallmentCard\]/);
            assert.match(warns[0], /partyId=7/);
            assert.match(warns[0], /contextId=10/);
        } finally {
            console.warn = originalWarn;
        }
    });

    it("retorna falha quando parcelamento não existe", async () => {
        const useCase = makeUseCase({ existing: null, card: activeCard });
        const result = await useCase.execute({
            session,
            id: 5,
            data: { cardId: 99 },
        });
        assert.equal(result.success, false);
        if (!result.success) assert.match(result.error, /não encontrado/i);
    });

    it("bloqueia parcelamento arquivado", async () => {
        const useCase = makeUseCase({
            existing: { ...activeInstallment, isArchived: true },
            card: activeCard,
        });
        const result = await useCase.execute({
            session,
            id: 5,
            data: { cardId: 99 },
        });
        assert.equal(result.success, false);
        if (!result.success) assert.match(result.error, /arquivados/i);
    });

    it("bloqueia quando cartão destino não existe, não é CREDIT ou está arquivado", async () => {
        for (const [card, pattern] of [
            [null, /não encontrado/i],
            [{ id: 99, balanceType: "WALLET", isArchived: false }, /cartão de crédito/i],
            [{ id: 99, balanceType: "CREDIT", isArchived: true }, /arquivado/i],
        ] as const) {
            const useCase = makeUseCase({
                existing: activeInstallment,
                card,
            });
            const result = await useCase.execute({
                session,
                id: 5,
                data: { cardId: 99 },
            });
            assert.equal(result.success, false);
            if (!result.success) assert.match(result.error, pattern);
        }
    });

    it("bloqueia parcelamento Mês a Mês (sem transferEntryId)", async () => {
        const useCase = makeUseCase({
            existing: activeInstallment,
            card: activeCard,
            parcels: [
                {
                    accrualEntryId: 10,
                    transferEntryId: null,
                    cardId: null,
                    refDate: "2026-01-15",
                    amount: 1000,
                    isPaid: false,
                    isConsolidated: false,
                    settledAmount: 0,
                },
            ],
        });

        const result = await useCase.execute({
            session,
            id: 5,
            data: { cardId: 99 },
        });
        assert.equal(result.success, false);
        if (!result.success) assert.match(result.error, /fatura/i);
    });

    it("bloqueia parcelamento 100% consolidado", async () => {
        const useCase = makeUseCase({
            existing: activeInstallment,
            card: activeCard,
            parcels: [
                {
                    accrualEntryId: 10,
                    transferEntryId: 11,
                    cardId: 50,
                    refDate: "2026-01-15",
                    amount: 1000,
                    isPaid: true,
                    isConsolidated: true,
                    settledAmount: 0,
                },
            ],
        });

        const result = await useCase.execute({
            session,
            id: 5,
            data: { cardId: 99 },
        });
        assert.equal(result.success, false);
        if (!result.success) assert.match(result.error, /consolidadas/i);
    });

    it("retorna mensagem genérica em erro inesperado sem vazar error.message", async () => {
        const originalError = console.error;
        console.error = () => {};
        try {
            const useCase = makeUseCase({
                existing: activeInstallment,
                card: activeCard,
                parcels: [
                    {
                        accrualEntryId: 20,
                        transferEntryId: 21,
                        cardId: 50,
                        refDate: "2026-02-15",
                        amount: 1000,
                        isPaid: false,
                        isConsolidated: false,
                        settledAmount: 0,
                    },
                ],
                throwUnexpected: new Error("prisma connection reset secret"),
            });

            const result = await useCase.execute({
                session,
                id: 5,
                data: { cardId: 99 },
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

    it("decide \"em fatura\" pela regra de baixa, não pela presença de TRANSFER (DIR-DB-050)", async () => {
        let changed = false;
        const useCase = makeUseCase({
            existing: activeInstallment,
            card: activeCard,
            hasRule: false,
            parcels: [
                {
                    accrualEntryId: 20,
                    transferEntryId: 21,
                    cardId: 50,
                    refDate: "2026-02-15",
                    amount: 1000,
                    isPaid: false,
                    isConsolidated: false,
                    settledAmount: 0,
                },
            ],
            onChangeCard: () => {
                changed = true;
            },
        });

        const result = await useCase.execute({ session, id: 5, data: { cardId: 99 } });

        assert.equal(result.success, false);
        assert.equal(changed, false);
    });
});
