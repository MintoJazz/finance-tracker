import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveActions } from "@/components/actions/resolve";
import { WALLET_PROFILE_ACTIONS } from "./profile";

const context = { onEdit: () => {}, onArchive: () => {} };
const actionsFor = (isArchived: boolean) =>
    resolveActions(WALLET_PROFILE_ACTIONS, {
        ...context,
        item: { id: 7, name: "Nubank", isArchived },
    });

describe("WALLET_PROFILE_ACTIONS", () => {
    it("ao trocar Receber e Pagar, abre a operação com a carteira escolhida", () => {
        const overrides = actionsFor(false).filter((action) => action.globalId);

        assert.deepEqual(
            overrides.map((action) => [action.globalId, action.href]),
            [
                ["receive", "/operations/new?nature=RECEIVE&custodyBalanceId=7&custodyType=WALLET"],
                ["pay", "/operations/new?nature=PAY&custodyBalanceId=7&custodyType=WALLET"],
            ]
        );
    });

    it("carteira arquivada não lança, e transferência sem operação não aparece", () => {
        const actions = actionsFor(true);

        for (const action of actions.filter((a) => a.globalId)) {
            assert.equal(action.disabled, true);
            assert.equal(action.href, undefined);
        }
        assert.ok(!actions.some((action) => action.id === "transfer"));
    });
});
