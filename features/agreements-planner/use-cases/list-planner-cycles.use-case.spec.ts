import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PlannerFilters } from "../schemas/planner-search-params.schema";
import { makeListPlannerCycles } from "./list-planner-cycles.use-case";
import { loadedCycle, option } from "./planner-fixtures";

const session = { partyId: 5, contextId: 100 };
const now = () => new Date(2026, 11, 29);

const cycles = [
    loadedCycle(1, 100, { status: "OVERDUE" }),
    loadedCycle(2, 100, { direction: "CREDIT" }, { category: option(91, "Salário") }),
    loadedCycle(3, 100, { agreement: { type: "CARD_INVOICE", target: option(3, "Nubank") } }, { category: null }),
];

const setup = (canViewBalances = true) => {
    const loadPlannerCycles = vi.fn(async () => cycles);
    const findSpaceAccess = async () => ({ canViewBalances });
    return { loadPlannerCycles, list: makeListPlannerCycles({ findSpaceAccess, loadPlannerCycles, now }) };
};

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("makeListPlannerCycles", () => {
    it("sem permissão, nega e não busca", async () => {
        const { list, loadPlannerCycles } = setup(false);
        expect(await list(session, { offset: 0 })).toEqual({
            success: false,
            error: "Sem permissão para visualizar o planner deste contexto!",
        });
        expect(loadPlannerCycles).not.toHaveBeenCalled();
    });

    it("busca o mês no espaço da sessão", async () => {
        const { list, loadPlannerCycles } = setup();
        expect(await list(session, { offset: 1 })).toMatchObject({ success: true, data: { horizon: { label: "Janeiro 2027" } } });
        expect(loadPlannerCycles).toHaveBeenCalledWith(100, { period: { from: "2027-01-01", to: "2027-01-31" } }, now());
    });

    it.each<[Partial<PlannerFilters>, number[]]>([
        [{}, [1, 2, 3]],
        [{ q: "SALÁRIO" }, [2]],
        [{ q: "nubank" }, [3]],
        [{ q: "inexistente" }, []],
        [{ type: "CARD_INVOICE" }, [3]],
        [{ direction: "CREDIT" }, [2]],
        [{ group: "ATTENTION" }, [1]],
        [{ group: "UPCOMING", direction: "DEBIT" }, [3]],
    ])("filtra por %o sem mudar o total do período", async (filters, ids) => {
        const result = await setup().list(session, { offset: 0, ...filters });
        if (!result.success) throw new Error(result.error);
        expect(result.data.cycles.map(({ agreement }) => agreement.target.id)).toEqual(ids);
        expect(result.data.unfilteredTotal).toBe(3);
    });

    it("erro inesperado vira falha genérica", async () => {
        const list = makeListPlannerCycles({
            findSpaceAccess: async () => ({ canViewBalances: true }),
            loadPlannerCycles: async () => { throw new Error("segredo do banco"); },
        });
        const result = await list(session, { offset: 0 });
        expect(result.success).toBe(false);
        expect(JSON.stringify(result)).not.toContain("segredo");
    });
});
