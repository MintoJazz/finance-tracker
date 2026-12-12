import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveActions } from "@/components/actions/resolve";
import { CARD_PROFILE_ACTIONS } from "./profile";

const actionsFor = (isArchived: boolean) =>
    resolveActions(CARD_PROFILE_ACTIONS, {
        onEdit: () => {},
        onArchive: () => {},
        item: { id: 9, name: "Elo", isArchived },
    });

describe("CARD_PROFILE_ACTIONS", () => {
    it("Comprar abre a operação com o cartão escolhido", () => {
        const expense = actionsFor(false).find((action) => action.id === "expense");
        assert.equal(expense?.href, "/operations/new?nature=PAY&custodyBalanceId=9&custodyType=CREDIT");
    });

    it("sem pagamento de fatura, não substitui o Pagar geral", () => {
        assert.ok(!actionsFor(false).some((action) => action.globalId === "pay"));
    });

    it("cartão arquivado não recebe compra", () => {
        const expense = actionsFor(true).find((action) => action.id === "expense");
        assert.equal(expense?.disabled, true);
        assert.equal(expense?.href, undefined);
    });
});
