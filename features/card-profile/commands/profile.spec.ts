import { describe, expect, it, vi } from "vitest";
import { resolveActions } from "@/components/actions/resolve";
import { CARD_PROFILE_COMMANDS } from "./profile";
import type { CardProfileCommandContext } from "./types";

function resolve(isArchived: boolean) {
  const context = {
    item: { id: 9, name: "Elo", isArchived },
    editHref: (card: { id: number }) => `/cards/${card.id}/edit`,
    adjustLimitHref: (card: { id: number }) => `/cards/${card.id}/adjust-limit`,
    adjustDeadlinesHref: (card: { id: number }) => `/cards/${card.id}/adjust-deadlines`,
    onArchive: vi.fn(),
    onRestore: vi.fn(),
  } as unknown as CardProfileCommandContext;
  return { context, actions: resolveActions(CARD_PROFILE_COMMANDS, context) };
}

const byId = (actions: ReturnType<typeof resolve>["actions"], id: string) =>
  actions.find((action) => action.id === id);

describe("CARD_PROFILE_COMMANDS", () => {
  it("Comprar abre a operação com o cartão escolhido", () => {
    expect(byId(resolve(false).actions, "expense")?.href).toBe(
      "/operations/new?nature=PAY&custodyBalanceId=9&custodyType=CREDIT",
    );
  });

  it("sem pagamento de fatura, não substitui o Pagar geral", () => {
    expect(resolve(false).actions.some((action) => action.globalId === "pay")).toBe(false);
  });

  it("cartão arquivado não recebe compra e oferece desarquivar", () => {
    const { context, actions } = resolve(true);
    expect(actions.map((action) => action.id)).toEqual(["expense", "adjust-limit", "adjust-deadlines", "restore"]);
    expect(byId(actions, "expense")?.disabled).toBe(true);
    expect(byId(actions, "expense")?.href).toBeUndefined();

    void byId(actions, "restore")?.onClick?.();
    expect(context.onRestore).toHaveBeenCalledWith(context.item);
  });
});
