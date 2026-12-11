import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SessionPayload } from "@/modules/auth/models/session.schema";
import { format } from "date-fns";
import { success } from "@/types/result.types";
import { ISpaceAccessProvider } from "@/modules/space/application/interfaces/space-access-provider.interface";
import type {
    AggregateCyclesParams,
    AggregatedCycleRow,
    FindCycleRulesInWindowParams,
    ICycleQueries,
} from "@/modules/cycles/application/interfaces/cycle-queries.interface";
import type { CycleListItem } from "@/modules/cycles/models/cycle-list-item.schema";
import type { IRecurrenceCycleListQueries } from "../interfaces/recurrence-cycle-list-queries.interface";
import type { CycleRuleRecord } from "@/modules/cycles/application/services/cycle-engine.registry";
import type { RecurrenceProfile } from "../../models/schemas/recurrence-profile.schema";
import { GetRecurrenceProfileUseCase } from "./get-recurrence-profile.use-case";
import { GetRecurrenceCyclesUseCase } from "./get-recurrence-cycles.use-case";

describe("GetRecurrenceCyclesUseCase", () => {
    const mockSession: SessionPayload = {
        contextId: 100,
        partyId: 5,
    };

    const mockProfileContinuous: RecurrenceProfile = {
        balanceId: 42,
        name: "Internet Fibra",
        direction: "DEBIT",
        frequency: "MONTHLY",
        interval: 1,
        dueDay: 12,
        dueMonth: null,
        currentAmount: 12990,
        nextDueDate: "2026-12-12",
        startsAt: "2026-01-01",
        endsAt: null,
        isActive: true,
        isOverdue: false,
        isArchived: false,
        status: "ACTIVE",
        category: null,
        icon: "wifi",
        color: "#3b82f6",
    };

    const mockProfileTerm: RecurrenceProfile = {
        ...mockProfileContinuous,
        balanceId: 99,
        name: "Empréstimo Caixa (12 parcelas)",
        startsAt: "2026-01-01",
        endsAt: "2026-12-31",
    };

    const mockRule: CycleRuleRecord = {
        id: 1,
        agreementId: 42,
        dueDay: 12,
        dueMonth: null,
        closingDay: null,
        closingMonth: null,
        effectiveFrom: new Date("2026-01-01"),
    };

    const mockAggregatedRow: AggregatedCycleRow = {
        from: new Date("2026-01-01"),
        to: new Date("2026-01-31"),
        dueDate: new Date("2026-01-12"),
        closingDate: null,
        label: "Janeiro 2026",
        ruleId: 1,
        movementsCount: 1,
        isConsolidated: true,
        recognizedAmount: 12990,
        paidAmount: 12990,
        transferredAmount: 0,
        remainingAmount: 0,
        totalAmount: 12990,
        settlementDate: new Date("2026-01-10"),
        hasReceipt: true,
        isOverdue: false,
        status: "PAID",
    };

    const createMockQueries = (overrides?: Partial<ICycleQueries>): ICycleQueries => ({
        findAgreementContext: async () => null,
        findCycleRulesInWindow: async () => [mockRule],
        aggregateCycles: async () => [mockAggregatedRow],
        aggregateCycleOptions: async () => [],
        ...overrides,
    });

    const mockListItem: CycleListItem = {
        from: "2026-01-01",
        to: "2026-01-31",
        dueDate: "2026-01-12",
        title: "Janeiro 2026",
        status: "PAID",
        amount: 12990,
        paid: 12990,
        transferred: null,
        remaining: 0,
        related: null,
    };

    const createListQueries = (
        onList?: (params: AggregateCyclesParams) => void
    ): IRecurrenceCycleListQueries => ({
        list: async (params) => {
            onList?.(params);
            return [mockListItem];
        },
    });

    const createAccessProvider = (canView = true): ISpaceAccessProvider => ({
        execute: async () =>
            success({
                canViewBalances: canView,
                canManageBalances: false,
                canManageSettings: false,
                isOwner: false,
                isShared: false,
            }),
    });

    const createMockProfileUseCase = (profile: RecurrenceProfile = mockProfileContinuous): GetRecurrenceProfileUseCase => {
        return {
            execute: async () => success(profile),
        } as unknown as GetRecurrenceProfileUseCase;
    };

    it("retorna failure quando permissão canViewBalances for falsa", async () => {
        const useCase = new GetRecurrenceCyclesUseCase(
            createMockProfileUseCase(),
            createMockQueries(),
            createListQueries(),
            createAccessProvider(false)
        );

        const result = await useCase.execute({
            session: mockSession,
            balanceId: 42,
        });

        assert.equal(result.success, false);
        if (!result.success) {
            assert.match(result.error, /permissão/i);
        }
    });

    it("quando endsAt não é nulo: define horizonte [startsAt, endsAt] sem paginação (hasPagination: false)", async () => {
        let capturedWindowParams: FindCycleRulesInWindowParams | null = null;

        const queries = createMockQueries({
            findCycleRulesInWindow: async (p) => {
                capturedWindowParams = p;
                return [mockRule];
            },
        });

        const useCase = new GetRecurrenceCyclesUseCase(
            createMockProfileUseCase(mockProfileTerm),
            queries,
            createListQueries(),
            createAccessProvider(true)
        );

        const result = await useCase.execute({
            session: mockSession,
            balanceId: 99,
            filters: {},
            today: new Date("2026-06-15"),
        });

        assert.equal(result.success, true);
        if (result.success) {
            assert.equal(result.data.horizon.hasPagination, false);
            assert.equal(result.data.horizon.canPrev, false);
            assert.equal(result.data.horizon.canNext, false);
            assert.ok(capturedWindowParams !== null);
        }
    });

    it("quando from e to são fornecidos: define período customizado com isCustom: true", async () => {
        const useCase = new GetRecurrenceCyclesUseCase(
            createMockProfileUseCase(mockProfileContinuous),
            createMockQueries(),
            createListQueries(),
            createAccessProvider(true)
        );

        const result = await useCase.execute({
            session: mockSession,
            balanceId: 42,
            filters: {
                from: "2026-03-01",
                to: "2026-05-31",
            },
            today: new Date("2026-06-15"),
        });

        assert.equal(result.success, true);
        if (result.success) {
            assert.equal(result.data.horizon.isCustom, true);
            assert.equal(result.data.horizon.from, "2026-03-01");
            assert.equal(result.data.horizon.to, "2026-05-31");
            assert.equal(result.data.horizon.hasPagination, true);
        }
    });

    it("caso padrão: calcula ano civil via CycleHorizonCalculator e offset", async () => {
        const useCase = new GetRecurrenceCyclesUseCase(
            createMockProfileUseCase(mockProfileContinuous),
            createMockQueries(),
            createListQueries(),
            createAccessProvider(true)
        );

        const result = await useCase.execute({
            session: mockSession,
            balanceId: 42,
            filters: {
                offset: 0,
            },
            today: new Date("2026-06-15"),
        });

        assert.equal(result.success, true);
        if (result.success) {
            assert.equal(result.data.horizon.label, "2026");
            assert.equal(result.data.horizon.offset, 0);
            assert.equal(result.data.horizon.canPrev, true);
            assert.equal(result.data.horizon.canNext, true);
            assert.equal(result.data.horizon.hasPagination, true);
        }
    });

    const weeklyCases: Array<[string, number, string, string]> = [
        ["2026-02-10", 0, "1º Tri 2026 (jan–mar)", "2026-01-01"],
        ["2026-06-15", 0, "2º Tri 2026 (abr–jun)", "2026-04-01"],
        ["2026-08-15", 0, "3º Tri 2026 (jul–set)", "2026-07-01"],
        ["2026-11-17", 0, "4º Tri 2026 (out–dez)", "2026-10-01"],
        ["2026-11-17", 1, "1º Tri 2027 (jan–mar)", "2027-01-01"],
        ["2026-02-10", -1, "4º Tri 2025 (out–dez)", "2025-10-01"],
    ];

    for (const [today, offset, label, from] of weeklyCases) {
        it(`semanal: ${today} offset ${offset} => ${label}`, async () => {
            let capturedFrom: Date | undefined;
            const useCase = new GetRecurrenceCyclesUseCase(
                createMockProfileUseCase({
                    ...mockProfileContinuous,
                    frequency: "WEEKLY",
                }),
                createMockQueries({
                    findCycleRulesInWindow: async (params) => {
                        capturedFrom = params.from;
                        return [];
                    },
                }),
                createListQueries(),
                createAccessProvider(true)
            );

            const result = await useCase.execute({
                session: mockSession,
                balanceId: 42,
                filters: { offset },
                today: new Date(`${today}T12:00:00`),
            });

            assert.equal(result.success, true);
            if (result.success) {
                assert.equal(result.data.horizon.label, label);
                assert.equal(result.data.horizon.prevOffset, offset - 1);
                assert.equal(result.data.horizon.nextOffset, offset + 1);
            }
            assert.equal(
                capturedFrom && format(capturedFrom, "yyyy-MM-dd"),
                from
            );
        });
    }

    it("quando nenhuma regra for encontrada, retorna lista vazia sem erro", async () => {
        const queries = createMockQueries({
            findCycleRulesInWindow: async () => [],
        });

        const useCase = new GetRecurrenceCyclesUseCase(
            createMockProfileUseCase(mockProfileContinuous),
            queries,
            createListQueries(),
            createAccessProvider(true)
        );

        const result = await useCase.execute({
            session: mockSession,
            balanceId: 42,
            filters: {},
            today: new Date("2026-06-15"),
        });

        assert.equal(result.success, true);
        if (result.success) {
            assert.deepEqual(result.data.cycles, []);
        }
    });

    it("pede à porta da lista as janelas do horizonte, o tipo da conta e o filtro de situação", async () => {
        let captured: AggregateCyclesParams | undefined;
        const useCase = new GetRecurrenceCyclesUseCase(
            createMockProfileUseCase(mockProfileContinuous),
            createMockQueries(),
            createListQueries((params) => {
                captured = params;
            }),
            createAccessProvider(true)
        );

        await useCase.execute({
            session: mockSession,
            balanceId: 42,
            filters: { status: "PAID" },
            today: new Date("2026-06-15"),
        });

        assert.ok(captured);
        assert.equal(captured.balanceId, 42);
        assert.equal(captured.contextId, 100);
        assert.equal(captured.balanceType, "PAYABLE");
        assert.deepEqual(captured.statuses, ["PAID", "SETTLED"]);
        assert.equal(captured.includeUnrecorded, false, "a lista não mostra ciclo vencido sem lançamento");
        assert.ok(captured.windows.length > 0);
    });

    it("devolve os ciclos já projetados pela porta, sem remapear", async () => {
        const useCase = new GetRecurrenceCyclesUseCase(
            createMockProfileUseCase(mockProfileContinuous),
            createMockQueries(),
            createListQueries(),
            createAccessProvider(true)
        );

        const result = await useCase.execute({
            session: mockSession,
            balanceId: 42,
            filters: {},
            today: new Date("2026-06-15"),
        });

        assert.equal(result.success, true);
        if (result.success) {
            assert.deepEqual(result.data.cycles, [mockListItem]);
        }
    });

    it("erro inesperado vira mensagem genérica", async () => {
        const useCase = new GetRecurrenceCyclesUseCase(
            createMockProfileUseCase(mockProfileContinuous),
            createMockQueries(),
            { list: async () => { throw new Error("detalhe interno do banco"); } },
            createAccessProvider(true)
        );
        const originalError = console.error;
        console.error = () => {};
        try {
            const result = await useCase.execute({
                session: mockSession,
                balanceId: 42,
                today: new Date("2026-06-15"),
            });
            assert.equal(result.success, false);
            if (!result.success) {
                assert.doesNotMatch(result.error, /detalhe interno/);
            }
        } finally {
            console.error = originalError;
        }
    });
});
