import { describe, expect, it, vi } from "vitest";
import { resolveActions } from "@/components/actions/resolve";
import { WALLET_PROFILE_COMMANDS } from "./profile";
import type { WalletProfileCommandContext } from "./types";

function resolve(isArchived: boolean) {
  const context: WalletProfileCommandContext = {
    item: { id: 7, name: "Principal", icon: null, color: null, amount: 0, lastActivityAt: null, isArchived, createdAt: new Date() },
    editHref: (wallet) => `/wallets/${wallet.id}/edit`,
    onArchive: vi.fn(),
    onRestore: vi.fn(),
  };
  return { context, actions: resolveActions(WALLET_PROFILE_COMMANDS, context) };
}

describe("WALLET_PROFILE_COMMANDS", () => {
  it("oferece operações, editar e arquivar para carteira ativa", () => {
    const { actions } = resolve(false);
    expect(actions.map((action) => action.id)).toEqual(["income", "expense", "edit", "archive"]);
    expect(actions.find((action) => action.id === "edit")?.href).toBe("/wallets/7/edit");
  });

  it("leva a carteira já escolhida para a nova operação", () => {
    const { actions } = resolve(false);
    expect(actions.find((action) => action.id === "income")?.href).toContain("7");
    expect(actions.find((action) => action.id === "expense")?.href).toContain("7");
  });

  it("para carteira arquivada, oferece desarquivar e desabilita as operações", () => {
    const { context, actions } = resolve(true);
    expect(actions.map((action) => action.id)).toEqual(["income", "expense", "restore"]);
    expect(actions.find((action) => action.id === "income")?.disabled).toBe(true);
    expect(actions.find((action) => action.id === "expense")?.href).toBeUndefined();

    void actions.find((action) => action.id === "restore")?.onClick?.();
    expect(context.onRestore).toHaveBeenCalledWith(context.item);
  });
});
