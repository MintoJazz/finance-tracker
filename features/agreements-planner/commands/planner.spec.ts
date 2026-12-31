import { describe, expect, it, vi } from "vitest";
import { resolveActions } from "@/components/actions/resolve";
import { INTENT_RULES } from "@/domain/operations/core/intents";
import { PLANNER_COMMANDS, PLANNER_DESKTOP_COMMANDS } from "./planner";

describe("Novo acordo pontual", () => {
    it("abre a operação com a opção ligada e sem escolher entre pagar e receber, nos dois tamanhos de tela", () => {
        for (const actions of [resolveActions(PLANNER_DESKTOP_COMMANDS, undefined), resolveActions(PLANNER_COMMANDS, { onOpenRecurrences: vi.fn() })]) {
            const url = new URL(actions.find(({ id }) => id === "planner-new-one-time")?.href ?? "", "http://x");
            expect(url.pathname).toBe("/operations/new");
            expect([...url.searchParams.keys()]).toEqual(["intent"]);
            const { key, slice } = JSON.parse(url.searchParams.get("intent") ?? "");
            expect(INTENT_RULES.find((rule) => rule.key === key)?.key).toBe("CREATE_ONE_TIME");
            expect(slice).toEqual({});
        }
    });
});
