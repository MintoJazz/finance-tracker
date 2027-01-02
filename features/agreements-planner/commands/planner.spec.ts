import { describe, expect, it, vi } from "vitest";
import { resolveActions } from "@/components/actions/resolve";
import { INTENT_RULES } from "@/domain/operations/core/intents";
import { PLANNER_COMMANDS, PLANNER_DESKTOP_COMMANDS } from "./planner";

describe("Marcar lançamento", () => {
    it("abre a operação com a opção ligada e sem escolher entre pagar e receber, nos dois tamanhos de tela", () => {
        const context = { onOpenRecurrences: vi.fn(), onShowSimulation: vi.fn(), simulatedCount: 0, frontDrawer: null };
        for (const actions of [resolveActions(PLANNER_DESKTOP_COMMANDS, context), resolveActions(PLANNER_COMMANDS, context)]) {
            const url = new URL(actions.find(({ id }) => id === "planner-new-one-time")?.href ?? "", "http://x");
            expect(url.pathname).toBe("/operations/new");
            expect([...url.searchParams.keys()]).toEqual(["intents"]);
            const [{ key, slice }] = JSON.parse(url.searchParams.get("intents") ?? "");
            expect(INTENT_RULES.find((rule) => rule.key === key)?.key).toBe("CREATE_ONE_TIME");
            expect(slice).toEqual({});
        }
    });
});
